// Cron (every 15 min): pull Ecobee's runtime report once for every thermostat,
// store it, then settle any closed sessions whose window is now covered.
// Sessions are measured from stored readings, so a waiting session costs no
// Ecobee calls, and Ecobee's one-report-per-15-minutes rule is enforced by an
// atomic database claim.
const { getEcobeeRuntimeReport } = require("./_ecobee-client");
const report = require("./_thermostat-runtime-report");

const SUPABASE_URL = String(process.env.SUPABASE_URL || "https://aedvuofiodtsgijcxyqx.supabase.co").replace(/\/+$/, "");
const SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const SAVE_CHUNK = 1000;

function authorized(req) {
  const secret = String(process.env.CRON_SECRET || "").trim();
  const authorization = String(req.headers?.authorization || req.headers?.Authorization || "");
  return Boolean(secret && authorization === `Bearer ${secret}`);
}

async function defaultRest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(options.headers || {}) }
  });
  if (!response.ok) throw new Error(`Supabase ${path.split("?")[0]} ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response.status === 204 ? [] : response.json().catch(() => []);
}

function rpc(rest, name, args) {
  return rest(`rpc/${name}`, { method: "POST", body: JSON.stringify(args) });
}

async function loadPendingSessions(rest, now) {
  const since = report.measurableSince(now);
  return rest(`heater_use_entries?select=id,used_on,system_type,start_at,end_at&runtime_verification_status=eq.pending&end_at=not.is.null&used_on=gte.${since}&order=start_at.asc&limit=200`);
}

// Pull and store one report. Returns a summary; never throws, so stored data
// can still settle sessions when Ecobee is down.
async function syncReport({ rest, fetchReport, now, pending, env }) {
  const ids = report.thermostatIds(env).all;
  if (!ids.length) return { skipped: "no thermostat configured" };
  const claimed = await rpc(rest, "claim_ecobee_report_slot", {});
  if (claimed !== true) return { skipped: "report requested in the last 15 minutes" };

  const window = report.planSyncWindow({ now, pendingStarts: pending.map((s) => s.start_at) });
  const syncRow = (fields) => rest("thermostat_runtime_sync?id=eq.ecobee", {
    method: "PATCH", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ last_window_start: window.start.toISOString(), last_window_end: window.end.toISOString(), ...fields })
  });
  try {
    const body = await fetchReport(report.buildReportRequest(window, ids));
    const intervals = report.parseRuntimeReport(body, window.start);
    let saved = 0;
    for (let i = 0; i < intervals.length; i += SAVE_CHUNK) {
      saved += Number(await rpc(rest, "save_thermostat_runtime_intervals", { intervals: intervals.slice(i, i + SAVE_CHUNK) }) || 0);
    }
    await syncRow({ last_success_at: now.toISOString(), last_error: null, last_rows_saved: saved });
    return { window, received: intervals.length, saved };
  } catch (error) {
    const message = report.isEcobeeProcessingError(error)
      ? "Ecobee could not produce a runtime report for this window."
      : String(error?.message || "Ecobee runtime report failed").slice(0, 500);
    console.error("Ecobee runtime sync failed", message);
    await syncRow({ last_error: message }).catch(() => {});
    // A processing error means Ecobee has no data for the window (too old);
    // anything else (network, auth, outage) says nothing about the sessions.
    return { window, error: message, noDataForWindow: report.isEcobeeProcessingError(error) };
  }
}

async function measureSession(rest, session, env) {
  const systemType = report.normalizeSystemType(session.system_type);
  return rpc(rest, "measure_thermostat_runtime", {
    p_thermostat_id: report.thermostatIdForSystem(systemType, env),
    p_system_type: systemType,
    p_start: session.start_at,
    p_end: session.end_at
  });
}

function verificationPatch(decision, now, extra = {}) {
  return {
    measured_runtime_minutes: decision.measuredMinutes,
    runtime_verification_status: decision.status,
    runtime_verified_at: now.toISOString(),
    runtime_verification_detail: {
      source: "ecobee_runtime_report",
      expectedIntervals: decision.expected,
      missingRows: decision.missing,
      readMinutes: decision.readMinutes,
      lastDataAt: decision.lastDataAt,
      ...extra
    }
  };
}

// Sessions whose window still lacks readings; only these widen the next request.
async function sessionsNeedingData(rest, pending, env) {
  const needing = [];
  for (const session of pending) {
    try {
      const measurement = await measureSession(rest, session, env);
      if (Number(measurement?.presentIntervals || 0) < report.expectedIntervalCount(session.start_at, session.end_at)) needing.push(session);
    } catch {
      needing.push(session);
    }
  }
  return needing;
}

async function settleSessions({ rest, now, pending, env, allowFinalGaps }) {
  const results = [];
  for (const session of pending) {
    try {
      const measurement = await measureSession(rest, session, env);
      const decision = report.decideVerification({ startAt: session.start_at, endAt: session.end_at, measurement, now });
      // Never mark a session partial/failed because this run's Ecobee request broke.
      if (!decision || (decision.status !== "verified" && !allowFinalGaps)) { results.push({ id: session.id, status: "waiting" }); continue; }
      await rest(`heater_use_entries?id=eq.${encodeURIComponent(session.id)}&runtime_verification_status=eq.pending`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify(verificationPatch(decision, now))
      });
      results.push({ id: session.id, status: decision.status, measuredMinutes: decision.measuredMinutes });
    } catch (error) {
      results.push({ id: session.id, status: "error", error: error.message });
    }
  }
  return results;
}

async function syncThermostatRuntime({ rest = defaultRest, fetchReport = getEcobeeRuntimeReport, now = new Date(), env = process.env } = {}) {
  const pending = await loadPendingSessions(rest, now);
  const needingData = await sessionsNeedingData(rest, pending, env);
  const sync = await syncReport({ rest, fetchReport, now, pending: needingData, env });
  const allowFinalGaps = !sync.error || sync.noDataForWindow;
  const sessions = await settleSessions({ rest, now, pending, env, allowFinalGaps });
  return { sync, pendingCount: pending.length, sessions };
}

async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ success: false, error: "Method not allowed" });
  if (!authorized(req)) return res.status(401).json({ success: false, error: "Unauthorized" });
  if (!SERVICE_ROLE_KEY) return res.status(500).json({ success: false, error: "Supabase service access is not configured" });
  try {
    const result = await syncThermostatRuntime();
    return res.status(200).json({ success: true, ...result, completedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Thermostat runtime sync failed", error);
    return res.status(500).json({ success: false, error: error.message || "Thermostat runtime sync failed" });
  }
}

module.exports = handler;
module.exports.authorized = authorized;
module.exports.defaultRest = defaultRest;
module.exports.measureSession = measureSession;
module.exports.verificationPatch = verificationPatch;
module.exports.syncThermostatRuntime = syncThermostatRuntime;
