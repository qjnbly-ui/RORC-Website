// Independent watchdog for thermostat sessions. It does not trust the timer
// dispatcher: it looks at every open session and alerts managers when one is
// past its timer, running overnight or for hours with no event, or accruing
// far more than a normal session.
const { timerSchedule } = require("./dispatch-thermostat-timers");
const { facilityInstant, thermostatIds } = require("./_thermostat-runtime-report");

const SUPABASE_URL = String(process.env.SUPABASE_URL || "https://aedvuofiodtsgijcxyqx.supabase.co").replace(/\/+$/, "");
const SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const ALERT_PHONE = process.env.HEATER_ALERT_PHONE || process.env.ADMIN_REVIEW_PHONE || "5418916772";
const FACILITY_TIME_ZONE = "America/Los_Angeles";

const RATE_CENTS_PER_HOUR = { heat: 1300, ac: 200 };
const TIMER_GRACE_MINUTES = 10;
const NO_EVENT_DAY_HOURS = 3;
const NO_EVENT_NIGHT_MINUTES = 30;
const NIGHT_START_HOUR = 22;
const NIGHT_END_HOUR = 6;
const MIN_LONG_RUNTIME_HOURS = 4;
const EVENT_LEAD_MINUTES = 120;
const EVENT_TAIL_MINUTES = 60;
const HOUR = 3600 * 1000;

function authorized(req) {
  const secret = String(process.env.CRON_SECRET || "").trim();
  const authorization = String(req.headers?.authorization || req.headers?.Authorization || "");
  return Boolean(secret && authorization === `Bearer ${secret}`);
}

function localHour(date, timeZone = FACILITY_TIME_ZONE) {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(date);
  return Number(hour);
}

function localDate(date, timeZone = FACILITY_TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function parseClock(value) {
  const match = String(value || "").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*([AaPp][Mm])?$/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = (match[3] || "").toLowerCase();
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}

function eventWindow(rental) {
  const start = facilityInstant(rental.event_date, parseClock(rental.event_start_time));
  let end = facilityInstant(rental.event_date, parseClock(rental.event_end_time));
  if (!start || !end) return null;
  if (end <= start) end = new Date(end.getTime() + 24 * HOUR);
  return {
    start: new Date(start.getTime() - EVENT_LEAD_MINUTES * 60 * 1000),
    end: new Date(end.getTime() + EVENT_TAIL_MINUTES * 60 * 1000),
    name: rental.event_name || rental.event_type || "Rental"
  };
}

function coveringEvent(rentals, now) {
  for (const rental of rentals || []) {
    if (rental.rental_status !== "confirmed") continue;
    const window = eventWindow(rental);
    if (window && now >= window.start && now <= window.end) return window;
  }
  return null;
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Median resists one runaway session skewing the baseline the way an average would.
function typicalRuntimeHours(history, systemType) {
  return median((history || [])
    .filter((row) => (row.system_type || "heat") === systemType && row.start_at && row.end_at)
    .map((row) => (Date.parse(row.end_at) - Date.parse(row.start_at)) / HOUR)
    .filter((hours) => hours > 0 && hours < 24));
}

function longRuntimeThresholdHours(history, systemType) {
  const typical = typicalRuntimeHours(history, systemType);
  return Math.max(MIN_LONG_RUNTIME_HOURS, typical ? typical * 2 : 0);
}

function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatHours(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

function findHeaterAnomalies({ openEntries = [], history = [], rentals = [], now = new Date() } = {}) {
  const anomalies = [];
  const night = (() => { const h = localHour(now); return h >= NIGHT_START_HOUR || h < NIGHT_END_HOUR; })();
  const event = coveringEvent(rentals, now);

  for (const entry of openEntries) {
    if (entry.turn_heater_on !== "On" || entry.end_at || !entry.start_at) continue;
    const systemType = entry.system_type === "ac" ? "ac" : "heat";
    const started = new Date(entry.start_at);
    const runtimeHours = Math.max(0, (now - started) / HOUR);
    const accruedCents = Math.ceil(runtimeHours * RATE_CENTS_PER_HOUR[systemType]);
    const base = { entryId: entry.id, memberId: entry.responsible_member_id || null, memberName: entry.member_name || "", systemType, startAt: entry.start_at, runtimeHours, accruedCents };
    const label = systemType === "ac" ? "AC" : "Heater";
    const summary = `${label} on ${formatHours(runtimeHours)} (≈${money(accruedCents)})${base.memberName ? ` for ${base.memberName}` : ""}`;

    if (entry.set_a_timer) {
      const schedule = timerSchedule(entry);
      if (!schedule) {
        anomalies.push({ ...base, kind: "timer_unreadable", dedupeKey: `${entry.id}:timer_unreadable`,
          message: `${summary}. Its shutoff timer (${entry.timer_stop}) could not be read, so it will not shut off on its own.` });
      } else {
        const stopAt = started.getTime() + schedule.durationMinutes * 60 * 1000;
        const overdueMinutes = (now - stopAt) / 60000;
        if (overdueMinutes > TIMER_GRACE_MINUTES) {
          anomalies.push({ ...base, kind: "timer_overdue", dedupeKey: `${entry.id}:timer_overdue`,
            message: `${summary}. Its timer should have shut it off ${formatHours(overdueMinutes / 60)} ago.` });
        }
      }
    }

    if (!entry.set_a_timer && !event) {
      const nightLimit = NO_EVENT_NIGHT_MINUTES / 60;
      if (night && runtimeHours >= nightLimit) {
        anomalies.push({ ...base, kind: "overnight_no_event", dedupeKey: `${entry.id}:overnight:${localDate(now)}`,
          message: `${summary}. It is running overnight with no timer and no event scheduled.` });
      } else if (runtimeHours >= NO_EVENT_DAY_HOURS) {
        anomalies.push({ ...base, kind: "no_event_no_timer", dedupeKey: `${entry.id}:no_event`,
          message: `${summary}. No timer is set and no event is scheduled right now.` });
      }
    }

    const threshold = longRuntimeThresholdHours(history, systemType);
    if (runtimeHours >= threshold) {
      // Re-alert once per additional threshold period so a runaway session keeps surfacing.
      const tier = Math.floor(runtimeHours / threshold);
      anomalies.push({ ...base, kind: "long_runtime", dedupeKey: `${entry.id}:long:${tier}`,
        message: `${summary}. That is more than ${formatHours(threshold)}, about double a typical session${event ? ` (event: ${event.name})` : ""}.` });
    }
  }
  return anomalies;
}

const SYNC_STALE_MS = 2 * HOUR;

// Problems with the Ecobee measurement itself: the sync has stopped, or a
// session could not be measured, so its charge is being held.
function findRuntimeDataIssues({ sync = null, sessions = [], now = new Date() } = {}) {
  const issues = [];
  const lastSuccess = sync?.last_success_at ? new Date(sync.last_success_at) : null;
  // Never synced: only a recorded error is a problem (avoids a false alarm before the first run).
  const stale = lastSuccess ? now - lastSuccess > SYNC_STALE_MS : Boolean(sync?.last_error);
  if (sync && stale) {
    const since = lastSuccess ? `since ${lastSuccess.toLocaleString("en-US", { timeZone: FACILITY_TIME_ZONE })}` : "yet";
    issues.push({ kind: "ecobee_sync_stale", entryId: null, memberId: null, runtimeHours: 0, accruedCents: 0,
      dedupeKey: `ecobee_sync_stale:${localDate(now)}`,
      message: `Ecobee runtime data has not synced ${since}${sync.last_error ? ` (${String(sync.last_error).slice(0, 120)})` : ""}. Heater charges will be held until it does.` });
  }
  for (const session of sessions) {
    const status = session.runtime_verification_status;
    const when = session.used_on || String(session.start_at || "").slice(0, 10);
    const base = { entryId: session.id, memberId: session.responsible_member_id || null, runtimeHours: 0, accruedCents: 0 };
    if (status === "partial") {
      issues.push({ ...base, kind: "runtime_partial", dedupeKey: `${session.id}:runtime_partial`,
        message: `Ecobee is missing ${Number(session.runtime_verification_detail?.missingRows || 0)} readings for the ${when} thermostat session. Review it with Verify Runtime before billing.` });
    } else if (status === "failed") {
      issues.push({ ...base, kind: "runtime_failed", dedupeKey: `${session.id}:runtime_failed`,
        message: `Ecobee has no readings for the ${when} thermostat session, so its charge is held. Check the times or use Verify Runtime.` });
    }
    // A session still pending is not alerted on its own: sync settles it within a
    // day of Ecobee data arriving, and a sync that cannot run is the stale alert above.
  }
  return issues;
}

const UNEXPLAINED_WINDOW_MS = 3 * HOUR;
const SESSION_EDGE_MS = 10 * 60 * 1000;
const UNEXPLAINED_MIN_SECONDS = 10 * 60;

// The heater should only run inside a thermostat session (low-temperature
// protection must never fire it). Readings within 10 minutes of a session's
// start or end are ignored: the 5-minute blocks straddle the session edges.
function findHeatWithoutSession({ intervals = [], sessions = [], now = new Date() } = {}) {
  const windows = sessions
    .filter((s) => (s.system_type || "heat") !== "ac" && s.start_at)
    .map((s) => ({ start: Date.parse(s.start_at) - SESSION_EDGE_MS, end: (s.end_at ? Date.parse(s.end_at) : now.getTime()) + SESSION_EDGE_MS }));
  const orphans = intervals.filter((i) => Number(i.heat_seconds) > 0).filter((i) => {
    const start = Date.parse(i.interval_start);
    return !windows.some((w) => start + 300000 > w.start && start < w.end);
  });
  const seconds = orphans.reduce((total, i) => total + Number(i.heat_seconds), 0);
  if (seconds < UNEXPLAINED_MIN_SECONDS) return [];
  const fmt = (ms) => new Date(ms).toLocaleTimeString("en-US", { timeZone: FACILITY_TIME_ZONE, hour: "numeric", minute: "2-digit" });
  const first = Math.min(...orphans.map((i) => Date.parse(i.interval_start)));
  const last = Math.max(...orphans.map((i) => Date.parse(i.interval_start))) + 300000;
  const minutes = Math.round(seconds / 60);
  return [{ kind: "heat_without_session", entryId: null, memberId: null, runtimeHours: seconds / 3600,
    accruedCents: Math.ceil((seconds / 3600) * RATE_CENTS_PER_HOUR.heat),
    dedupeKey: `heat_without_session:${localDate(new Date(first))}`,
    message: `The gym heater ran about ${minutes} min between ${fmt(first)} and ${fmt(last)} with no thermostat session open. Check the Ecobee schedule, holds and low-temperature settings.` }];
}

async function rest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(options.headers || {}) }
  });
  if (!response.ok) throw new Error(`Supabase ${path.split("?")[0]} ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response.status === 204 ? [] : response.json().catch(() => []);
}

async function loadInputs(now) {
  const since = new Date(now.getTime() - 90 * 24 * HOUR).toISOString();
  const today = localDate(now);
  const yesterday = localDate(new Date(now.getTime() - 24 * HOUR));
  const recent = new Date(now.getTime() - 14 * 24 * HOUR).toISOString();
  const unexplainedSince = new Date(now.getTime() - UNEXPLAINED_WINDOW_MS).toISOString();
  const heatThermostat = thermostatIds().heat;
  const [openEntries, history, rentals, managers, syncRows, runtimeSessions, heatIntervals, recentSessions] = await Promise.all([
    rest("heater_use_entries?select=id,system_type,start_at,end_at,turn_heater_on,set_a_timer,timer_stop,responsible_member_id,responsible:account_members!responsible_member_id(member_name)&turn_heater_on=eq.On&end_at=is.null&start_at=not.is.null&limit=50"),
    rest(`heater_use_entries?select=system_type,start_at,end_at&end_at=not.is.null&start_at=gte.${encodeURIComponent(since)}&limit=1000`),
    rest(`rental_requests?select=event_name,event_type,event_date,event_start_time,event_end_time,rental_status&rental_status=eq.confirmed&event_date=in.(${yesterday},${today})`),
    rest("account_members?select=id&account_type=eq.Account%20Manager"),
    rest("thermostat_runtime_sync?select=last_success_at,last_error&id=eq.ecobee&limit=1").catch(() => []),
    rest(`heater_use_entries?select=id,used_on,start_at,end_at,responsible_member_id,runtime_verification_status,runtime_verification_detail&runtime_verification_status=in.(partial,failed)&end_at=gte.${encodeURIComponent(recent)}&limit=200`).catch(() => []),
    heatThermostat
      ? rest(`thermostat_runtime_intervals?select=interval_start,heat_seconds&thermostat_id=eq.${encodeURIComponent(heatThermostat)}&has_data=is.true&heat_seconds=gt.0&interval_start=gte.${encodeURIComponent(unexplainedSince)}&limit=100`).catch(() => [])
      : Promise.resolve([]),
    rest(`heater_use_entries?select=system_type,start_at,end_at&start_at=not.is.null&or=(end_at.is.null,end_at.gte.${encodeURIComponent(new Date(now.getTime() - UNEXPLAINED_WINDOW_MS - HOUR).toISOString())})&limit=100`).catch(() => null)
  ]);
  return {
    openEntries: openEntries.map((row) => ({ ...row, member_name: row.responsible?.member_name || "" })),
    history, rentals, managers, sync: syncRows[0] || null, runtimeSessions, heatIntervals, recentSessions
  };
}

async function alreadyAlerted(dedupeKey) {
  const rows = await rest(`admin_alerts?select=id&alert_kind=eq.heater_anomaly&context->>dedupe_key=eq.${encodeURIComponent(dedupeKey)}&limit=1`);
  return rows.length > 0;
}

async function notify(anomaly, managers, { sendSms } = {}) {
  await rest("admin_alerts", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ alert_kind: "heater_anomaly", account_member_id: anomaly.memberId,
      context: { dedupe_key: anomaly.dedupeKey, kind: anomaly.kind, heater_use_entry_id: anomaly.entryId,
        runtime_hours: Number(anomaly.runtimeHours.toFixed(2)), accrued_cents: anomaly.accruedCents, message: anomaly.message } })
  });
  if (managers.length) {
    await rest("member_notifications", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(managers.map((m) => ({ recipient_member_id: m.id, title: "Thermostat check", message: anomaly.message, channels: { inApp: true, text: false, email: false, source: "heater_anomaly_check" } })))
    }).catch((error) => console.error("Heater anomaly in-app notice failed", error.message));
  }
  const send = sendSms || require("./_rorc-sms").sendSms;
  await send(ALERT_PHONE, `RORC thermostat check: ${anomaly.message}`)
    .catch((error) => console.error("Heater anomaly SMS failed", error.message));
}

async function checkHeaterAnomalies({ now = new Date(), sendSms } = {}) {
  const inputs = await loadInputs(now);
  const anomalies = [
    ...findHeaterAnomalies({ ...inputs, now }),
    ...findRuntimeDataIssues({ sync: inputs.sync, sessions: inputs.runtimeSessions, now }),
    // If sessions could not be loaded, unexplained heat cannot be judged; skip rather than false-alarm.
    ...(inputs.recentSessions ? findHeatWithoutSession({ intervals: inputs.heatIntervals, sessions: inputs.recentSessions, now }) : [])
  ];
  const sent = [];
  for (const anomaly of anomalies) {
    if (await alreadyAlerted(anomaly.dedupeKey)) continue;
    await notify(anomaly, inputs.managers, { sendSms });
    sent.push({ kind: anomaly.kind, entryId: anomaly.entryId });
  }
  return { openCount: inputs.openEntries.length, anomalyCount: anomalies.length, alertedCount: sent.length, alerts: sent };
}

async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ success: false, error: "Method not allowed" });
  if (!authorized(req)) return res.status(401).json({ success: false, error: "Unauthorized" });
  if (!SERVICE_ROLE_KEY) return res.status(500).json({ success: false, error: "Supabase service access is not configured" });
  try {
    const result = await checkHeaterAnomalies();
    return res.status(200).json({ success: true, ...result, checkedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Heater anomaly check failed", error);
    return res.status(500).json({ success: false, error: error.message || "Heater anomaly check failed" });
  }
}

module.exports = handler;
module.exports.findHeaterAnomalies = findHeaterAnomalies;
module.exports.findRuntimeDataIssues = findRuntimeDataIssues;
module.exports.findHeatWithoutSession = findHeatWithoutSession;
module.exports.longRuntimeThresholdHours = longRuntimeThresholdHours;
module.exports.checkHeaterAnomalies = checkHeaterAnomalies;
