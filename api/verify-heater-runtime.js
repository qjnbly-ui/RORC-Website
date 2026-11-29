// Manager "Verify Runtime": measure a saved session from stored Ecobee readings
// and record it as reviewed. It never calls Ecobee itself (Ecobee allows one
// report per 15 minutes); a window with no stored readings is queued for the
// next sync instead. The session's start/end are never changed.
const { defaultRest, measureSession, verificationPatch } = require("./sync-thermostat-runtime");
const { decideVerification, SETTLE_LIMIT_MS } = require("./_thermostat-runtime-report");

const SUPABASE_URL = (process.env.SUPABASE_URL || "https://aedvuofiodtsgijcxyqx.supabase.co").replace(/\/+$/, "");
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }
  if (!SERVICE_ROLE_KEY) {
    return res.status(500).json({ success: false, error: "Service role key is not configured" });
  }

  try {
    const token = bearerToken(req);
    if (!token) return res.status(401).json({ success: false, error: "Missing session token" });

    const user = await getSupabaseUser(token);
    const managers = await defaultRest(`account_members?select=id,account_type&auth_user_id=eq.${encodeURIComponent(user.id)}&limit=1`);
    const manager = managers[0];
    if (!manager || manager.account_type !== "Account Manager") {
      return res.status(403).json({ success: false, error: "Only Account Managers can verify runtime." });
    }

    const entryId = String(req.body?.heaterUseEntryId || "").trim();
    if (!/^[0-9a-f-]{36}$/i.test(entryId)) {
      return res.status(400).json({ success: false, error: "Save the record first, then verify its runtime." });
    }
    const rows = await defaultRest(`heater_use_entries?select=id,used_on,system_type,start_at,end_at,runtime_verification_status&id=eq.${encodeURIComponent(entryId)}&limit=1`);
    const entry = rows[0];
    if (!entry) return res.status(404).json({ success: false, error: "Thermostat record not found." });
    if (!entry.start_at || !entry.end_at) {
      return res.status(400).json({ success: false, error: "This session is still running. Verify it after it ends." });
    }

    const now = new Date();
    if (!(await isMeasurable(entry))) {
      return res.status(409).json({ success: false,
        error: "This session's month has already been invoiced, so it keeps the charge it was billed." });
    }
    const measurement = await measureSession(defaultRest, entry, process.env);
    if (!Number(measurement?.presentIntervals || 0)) {
      // Nothing stored for this window yet: let the next sync fetch it.
      if (entry.runtime_verification_status !== "pending") {
        await defaultRest(`heater_use_entries?id=eq.${encodeURIComponent(entry.id)}`, {
          method: "PATCH", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ runtime_verification_status: "pending", measured_runtime_minutes: null })
        });
      }
      return res.status(202).json({ success: true, queued: true,
        message: "No Ecobee readings are stored for this session yet. It is queued and will be measured within about 15 minutes." });
    }

    // Judged as if fully settled: the manager is accepting what Ecobee has now.
    const decision = decideVerification({ startAt: entry.start_at, endAt: entry.end_at, measurement,
      now: new Date(new Date(entry.end_at).getTime() + SETTLE_LIMIT_MS) });
    await defaultRest(`heater_use_entries?id=eq.${encodeURIComponent(entry.id)}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ ...verificationPatch({ ...decision, status: "manual" }, now, { reviewedByMemberId: manager.id }) })
    });

    return res.status(200).json({
      success: true,
      runtime: {
        systemType: entry.system_type === "ac" ? "ac" : "heat",
        verifiedRuntimeMinutes: decision.measuredMinutes,
        expectedRows: decision.expected,
        missingRows: decision.missing,
        fetchedAt: now.toISOString()
      }
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, error: error.message || "Could not verify thermostat runtime." });
  }
};

async function isMeasurable(entry, rest = defaultRest) {
  const result = await rest("rpc/runtime_measurable", {
    method: "POST", body: JSON.stringify({ p_used_on: entry.used_on || null, p_start_at: entry.start_at })
  });
  return result === true;
}

// Monthly billing "Accept Ecobee runtime": settle every held session at once
// with whatever Ecobee has (gaps estimated). A session with no readings at all
// is billed on its session time; a frozen month only has its hold cleared.
async function acceptHeldRuntimes({ ids = [], managerId, rest = defaultRest, now = new Date() }) {
  let accepted = 0;
  for (const id of ids) {
    const rows = await rest(`heater_use_entries?select=id,used_on,system_type,start_at,end_at,measured_runtime_minutes,runtime_verification_detail&id=eq.${encodeURIComponent(id)}&limit=1`);
    const entry = rows[0];
    if (!entry?.start_at || !entry?.end_at) continue;
    let patch;
    if (await isMeasurable(entry, rest)) {
      const measurement = await measureSession(rest, entry, process.env);
      const hasReadings = Number(measurement?.presentIntervals || 0) > 0;
      const decision = decideVerification({ startAt: entry.start_at, endAt: entry.end_at, measurement,
        now: new Date(new Date(entry.end_at).getTime() + SETTLE_LIMIT_MS) });
      patch = hasReadings
        ? verificationPatch({ ...decision, status: "manual" }, now, { reviewedByMemberId: managerId, acceptedFromBilling: true })
        : { runtime_verification_status: "manual", measured_runtime_minutes: null, runtime_verified_at: now.toISOString(),
            runtime_verification_detail: { source: "session_time", reason: "No Ecobee readings; accepted from monthly billing", reviewedByMemberId: managerId } };
    } else {
      patch = { runtime_verification_status: "manual", runtime_verified_at: now.toISOString(),
        runtime_verification_detail: { ...(entry.runtime_verification_detail || {}), frozenMonth: true, reviewedByMemberId: managerId } };
    }
    await rest(`heater_use_entries?id=eq.${encodeURIComponent(entry.id)}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(patch)
    });
    accepted += 1;
  }
  return accepted;
}

module.exports.acceptHeldRuntimes = acceptHeldRuntimes;

function bearerToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || "";
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function getSupabaseUser(token) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw Object.assign(new Error("Invalid session"), { statusCode: 401 });
  return response.json();
}
