// Ecobee runtime report helpers. Ecobee rules this follows (runtimeReport docs):
// - at most one report request per 15 minutes and one open at a time,
// - at most 31 days and 25 thermostats per request,
// - request intervals are UTC, and recent data can lag "up to an hour",
// - only documented columns (an unknown one, e.g. compHeat3, risks a rejected request).
// Fan time is stored but never billed: the app holds the fan on for whole sessions.
const INTERVAL_MS = 5 * 60 * 1000;
const HOUR_MS = 3600 * 1000;
const FACILITY_TIME_ZONE = "America/Los_Angeles";
const HEAT_COLUMNS = ["auxHeat1", "auxHeat2", "auxHeat3", "compHeat1", "compHeat2"];
const COOL_COLUMNS = ["compCool1", "compCool2"];
const REPORT_COLUMNS = [
  ...HEAT_COLUMNS, ...COOL_COLUMNS, "fan",
  "zoneAveTemp", "zoneHeatTemp", "zoneCoolTemp", "outdoorTemp",
  "zoneHumidity", "outdoorHumidity", "hvacMode", "zoneCalendarEvent"
];
// Re-read this much recent history every sync so late or reconnect uploads land.
const TRAILING_SYNC_MS = 26 * HOUR_MS;
const MAX_WINDOW_MS = 30 * 24 * HOUR_MS;
// After this long with no data past a session's end (thermostat offline), stop waiting.
const SETTLE_LIMIT_MS = 24 * HOUR_MS;
// A couple of dropped readings is normal; more makes the total untrustworthy.
const MISSING_TOLERANCE = 0.02;

function normalizeSystemType(value) {
  return String(value || "").trim().toLowerCase() === "ac" ? "ac" : "heat";
}

function thermostatIds(env = process.env) {
  const heat = String(env.ECOBEE_HEATER_THERMOSTAT_ID || env.ECOBEE_THERMOSTAT_ID || "").trim();
  const ac = String(env.ECOBEE_AC_THERMOSTAT_ID || "").trim();
  return { heat, ac, all: [...new Set([heat, ac].filter(Boolean))] };
}

function thermostatIdForSystem(systemType, env = process.env) {
  const ids = thermostatIds(env);
  const id = normalizeSystemType(systemType) === "ac" ? ids.ac : ids.heat;
  if (!id) throw new Error(`${normalizeSystemType(systemType) === "ac" ? "AC" : "Heat"} thermostat ID is not configured.`);
  return id;
}

function floorInterval(date) {
  return new Date(Math.floor(new Date(date).getTime() / INTERVAL_MS) * INTERVAL_MS);
}

function utcDate(value) {
  return value.toISOString().slice(0, 10);
}

function utcInterval(value) {
  return Math.floor(((value.getUTCHours() * 60) + value.getUTCMinutes()) / 5);
}

// Facility wall-clock date + "HH:MM[:SS]" to an instant, DST-aware.
function facilityInstant(dateString, clock, timeZone = FACILITY_TIME_ZONE) {
  const [year, month, day] = String(dateString || "").split("-").map(Number);
  if (!year || !month || !day || !clock) return null;
  const wall = Date.UTC(year, month - 1, day, clock.hour, clock.minute, clock.second || 0);
  let guess = wall;
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
    const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    guess += wall - shown;
  }
  return new Date(guess);
}

function parseClock(value) {
  const match = String(value || "").trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
  if (!match) return null;
  const clock = { hour: Number(match[1]), minute: Number(match[2]), second: Number(match[3] || 0) };
  return clock.hour <= 23 && clock.minute <= 59 ? clock : null;
}

// One request window: the trailing day (catches late uploads) widened back to
// the oldest session still waiting, within Ecobee's 31-day limit. A session
// older than that is backfilled in its own 30-day chunk first.
function planSyncWindow({ now = new Date(), pendingStarts = [] } = {}) {
  const end = floorInterval(now);
  const trailingStart = new Date(end.getTime() - TRAILING_SYNC_MS);
  const starts = pendingStarts.map((s) => floorInterval(s)).filter((d) => Number.isFinite(d.getTime()));
  const oldest = starts.length ? new Date(Math.min(...starts.map(Number))) : null;
  if (oldest && end - oldest > MAX_WINDOW_MS) {
    return { start: oldest, end: new Date(oldest.getTime() + MAX_WINDOW_MS) };
  }
  return { start: oldest && oldest < trailingStart ? oldest : trailingStart, end };
}

function buildReportRequest(window, ids) {
  return {
    thermostatId: ids.join(","),
    startDate: utcDate(window.start),
    startInterval: utcInterval(window.start),
    endDate: utcDate(window.end),
    endInterval: utcInterval(window.end),
    columns: REPORT_COLUMNS.join(",")
  };
}

function numberOrNull(value) {
  const text = String(value ?? "").trim();
  if (text === "") return null;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : null;
}

function stageSeconds(cells, names) {
  const values = names.map((name) => numberOrNull(cells[name])).filter((v) => v !== null);
  if (!values.length) return null;
  return Math.max(0, Math.min(300, Math.max(...values)));
}

// Ecobee's docs disagree on whether row times are UTC or thermostat time, so
// the first row of each thermostat is matched to the requested UTC start.
function rowClockMode(firstRow, requestStart) {
  const [date, time] = String(firstRow || "").split(",");
  const clock = parseClock(time);
  if (!clock) throw new Error("Ecobee report rows have no readable time.");
  const asUtc = Date.parse(`${date}T${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}:00Z`);
  if (asUtc === requestStart.getTime()) return "utc";
  if (facilityInstant(date, clock)?.getTime() === requestStart.getTime()) return "local";
  throw new Error(`Ecobee report times do not line up with the request (first row ${date} ${time}).`);
}

function rowInstant(date, time, mode) {
  const clock = parseClock(time);
  if (!clock) return null;
  if (mode === "local") return facilityInstant(date, clock);
  return new Date(`${date}T${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}:00Z`);
}

function parseRuntimeReport(report, requestStart) {
  const columns = String(report?.columns || "").split(",").map((c) => c.trim()).filter(Boolean);
  const intervals = [];
  for (const thermostatReport of Array.isArray(report?.reportList) ? report.reportList : []) {
    const thermostatId = String(thermostatReport?.thermostatIdentifier || "").trim();
    const rows = Array.isArray(thermostatReport?.rowList) ? thermostatReport.rowList : [];
    if (!thermostatId || !rows.length) continue;
    const mode = rowClockMode(rows[0], requestStart);
    let previous = null;
    for (const row of rows) {
      const values = String(row || "").split(",");
      const [date, time] = values;
      const offset = Math.max(0, values.length - columns.length);
      const cells = Object.fromEntries(columns.map((name, i) => [name, values[i + offset]]));
      let at = rowInstant(date, time, mode);
      if (!at) continue;
      // Local-time rows repeat the 1 AM hour when DST ends; rows arrive in
      // order, so a time that does not move forward is the next interval.
      if (mode === "local" && previous && at <= previous) at = new Date(previous.getTime() + INTERVAL_MS);
      previous = at;
      const heat = stageSeconds(cells, HEAT_COLUMNS);
      const cool = stageSeconds(cells, COOL_COLUMNS);
      const fan = stageSeconds(cells, ["fan"]);
      const indoor = numberOrNull(cells.zoneAveTemp);
      intervals.push({
        thermostat_id: thermostatId,
        interval_start: floorInterval(at).toISOString(),
        has_data: heat !== null || cool !== null || fan !== null || indoor !== null,
        heat_seconds: heat,
        cool_seconds: cool,
        fan_seconds: fan,
        indoor_temp_f: indoor,
        outdoor_temp_f: numberOrNull(cells.outdoorTemp),
        heat_setpoint_f: numberOrNull(cells.zoneHeatTemp),
        cool_setpoint_f: numberOrNull(cells.zoneCoolTemp),
        indoor_humidity: numberOrNull(cells.zoneHumidity),
        outdoor_humidity: numberOrNull(cells.outdoorHumidity),
        hvac_mode: String(cells.hvacMode ?? "").trim() || null,
        calendar_event: String(cells.zoneCalendarEvent ?? "").trim() || null
      });
    }
  }
  // One row per thermostat interval (a duplicate would abort the whole save);
  // a reading always wins over a blank.
  const unique = new Map();
  for (const interval of intervals) {
    const key = `${interval.thermostat_id}|${interval.interval_start}`;
    const existing = unique.get(key);
    if (!existing || (interval.has_data && !existing.has_data)) unique.set(key, interval);
  }
  return [...unique.values()];
}

function expectedIntervalCount(startAt, endAt) {
  const start = floorInterval(startAt).getTime();
  const end = new Date(endAt).getTime();
  return Math.max(1, Math.ceil((end - start) / INTERVAL_MS));
}

// Missing 5-minute readings are filled with the session's own average heating
// rate per reading, so a few gaps never hold billing. Capped at the session length.
function estimateRuntimeSeconds({ runtimeSeconds, presentIntervals, expected, sessionSeconds }) {
  const measured = Math.max(0, Number(runtimeSeconds || 0));
  const present = Number(presentIntervals || 0);
  const missing = Math.max(0, expected - present);
  if (!present || !missing) return measured;
  return Math.min(sessionSeconds, measured + missing * (measured / present));
}

// Decides a session's result from stored readings. Returns null to keep waiting.
//   verified:  Ecobee reported through the session with at most a couple of gaps
//   estimated: gaps remained after a day, filled from the session's own readings
//   failed:    no readings at all after a day (thermostat offline) — the only hold
function decideVerification({ startAt, endAt, measurement, now = new Date() }) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  if (!(end > start)) return { status: "verified", measuredMinutes: 0, readMinutes: 0, expected: 0, missing: 0 };
  const expected = expectedIntervalCount(start, end);
  const present = Number(measurement?.presentIntervals || 0);
  const missing = Math.max(0, expected - present);
  const lastDataAt = measurement?.lastDataAt ? new Date(measurement.lastDataAt) : null;
  // Ecobee has reported past the session only once a reading exists in its last interval or later.
  const reportedPastEnd = Boolean(lastDataAt && lastDataAt >= floorInterval(new Date(end.getTime() - 1)));
  const settled = now - end >= SETTLE_LIMIT_MS;
  const tolerance = Math.max(1, Math.floor(expected * MISSING_TOLERANCE));
  const readSeconds = Number(measurement?.runtimeSeconds || 0);
  const totalSeconds = estimateRuntimeSeconds({ runtimeSeconds: readSeconds, presentIntervals: present, expected, sessionSeconds: (end - start) / 1000 });
  const round = (seconds) => Math.round((seconds / 60) * 100) / 100;
  const result = { measuredMinutes: round(totalSeconds), readMinutes: round(readSeconds), expected, missing, lastDataAt: lastDataAt?.toISOString() || null };

  if (!reportedPastEnd || missing > tolerance) {
    if (!settled) return null;
    return { ...result, status: present === 0 ? "failed" : "estimated" };
  }
  return { ...result, status: "verified" };
}

// First facility date whose sessions may still be measured: the 1st of last
// month (month-end sessions settle after midnight and are billed next month).
function measurableSince(now = new Date(), timeZone = FACILITY_TIME_ZONE) {
  const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" })
    .format(now).split("-").map(Number);
  const prior = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  return `${prior.year}-${String(prior.month).padStart(2, "0")}-01`;
}

function isEcobeeProcessingError(error) {
  const message = String(error?.message || "");
  return message.includes('"code":3') || message.includes('"code": 3') || message.includes("Processing error");
}

module.exports = {
  INTERVAL_MS,
  HEAT_COLUMNS,
  COOL_COLUMNS,
  REPORT_COLUMNS,
  SETTLE_LIMIT_MS,
  normalizeSystemType,
  thermostatIds,
  thermostatIdForSystem,
  floorInterval,
  facilityInstant,
  planSyncWindow,
  buildReportRequest,
  parseRuntimeReport,
  expectedIntervalCount,
  decideVerification,
  measurableSince,
  estimateRuntimeSeconds,
  isEcobeeProcessingError
};
