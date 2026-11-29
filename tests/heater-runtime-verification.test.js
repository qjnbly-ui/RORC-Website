const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../api/_thermostat-runtime-report.js");
const { syncThermostatRuntime } = require("../api/sync-thermostat-runtime.js");
const { buildPreview, runtimeHold } = require("../api/_monthly-billing.js");

const env = { ECOBEE_HEATER_THERMOSTAT_ID: "heat-1", ECOBEE_AC_THERMOSTAT_ID: "ac-1" };
const COLUMNS = R.REPORT_COLUMNS;

// Ecobee-style rows from `startIso`, one per 5 minutes. `local` writes Pacific wall time.
function ecobeeReport(startIso, rows, { thermostat = "heat-1", local = false } = {}) {
  const rowList = rows.map((row, i) => {
    const at = new Date(Date.parse(startIso) + i * 300000);
    const stamp = local
      ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(at).replace(", ", ",")
      : `${at.toISOString().slice(0, 10)},${at.toISOString().slice(11, 19)}`;
    const cells = COLUMNS.map((name) => {
      if (row === null) return "";
      if (name === "auxHeat1") return String(row.heat ?? 0);
      if (name === "fan") return String(row.fan ?? 300);
      if (name === "zoneAveTemp") return "64.5";
      return name.startsWith("comp") || name.startsWith("aux") ? "0" : "";
    });
    return `${stamp},${cells.join(",")}`;
  });
  return { columns: COLUMNS.join(","), reportList: [{ thermostatIdentifier: thermostat, rowCount: rowList.length, rowList }] };
}

test("requests only documented columns and never bills fan time", () => {
  assert.ok(!COLUMNS.includes("compHeat3"), "compHeat3 is not an Ecobee report column");
  assert.ok(!COLUMNS.includes("date") && !COLUMNS.includes("time"));
  const start = "2026-11-22T19:00:00.000Z";
  const rows = R.parseRuntimeReport(ecobeeReport(start, [{ heat: 0, fan: 300 }, { heat: 120, fan: 300 }]), new Date(start));
  assert.deepEqual(rows.map((r) => r.heat_seconds), [0, 120]);
  assert.deepEqual(rows.map((r) => r.fan_seconds), [300, 300]);
  assert.equal(rows[0].indoor_temp_f, 64.5);
});

test("row times are lined up whether Ecobee sends UTC or thermostat time", () => {
  const start = "2026-11-22T19:00:00.000Z";
  const utc = R.parseRuntimeReport(ecobeeReport(start, [{ heat: 10 }, { heat: 20 }]), new Date(start));
  const local = R.parseRuntimeReport(ecobeeReport(start, [{ heat: 10 }, { heat: 20 }], { local: true }), new Date(start));
  assert.deepEqual(utc.map((r) => r.interval_start), ["2026-11-22T19:00:00.000Z", "2026-11-22T19:05:00.000Z"]);
  assert.deepEqual(local.map((r) => r.interval_start), utc.map((r) => r.interval_start));
  assert.throws(() => R.parseRuntimeReport(ecobeeReport("2026-11-22T21:00:00.000Z", [{ heat: 1 }]), new Date(start)), /do not line up/);
});

test("blank rows are stored as missing readings, not zero heat", () => {
  const start = "2026-11-22T19:00:00.000Z";
  const rows = R.parseRuntimeReport(ecobeeReport(start, [{ heat: 300 }, null]), new Date(start));
  assert.deepEqual(rows.map((r) => r.has_data), [true, false]);
  assert.equal(rows[1].heat_seconds, null);
});

test("sync window is the trailing day, widened to waiting sessions within 30 days", () => {
  const now = new Date("2026-11-28T20:03:00Z");
  const plain = R.planSyncWindow({ now });
  assert.equal(plain.end.toISOString(), "2026-11-28T20:00:00.000Z");
  assert.equal(plain.start.toISOString(), "2026-11-27T18:00:00.000Z");
  assert.equal(R.planSyncWindow({ now, pendingStarts: ["2026-11-22T19:06:57Z"] }).start.toISOString(), "2026-11-22T19:05:00.000Z");
  const old = R.planSyncWindow({ now, pendingStarts: ["2026-09-01T00:00:00Z"] });
  assert.equal(old.end - old.start, 30 * 24 * 3600e3);
  const req = R.buildReportRequest(plain, ["heat-1", "ac-1"]);
  assert.equal(req.thermostatId, "heat-1,ac-1");
  assert.equal(req.startInterval, 216);
});

test("a session waits until Ecobee has reported past its end, then settles", () => {
  const s = { startAt: "2026-11-22T19:00:00Z", endAt: "2026-11-22T20:00:00Z" };
  const full = { runtimeSeconds: 1800, presentIntervals: 12 };
  assert.equal(R.decideVerification({ ...s, measurement: { ...full, lastDataAt: "2026-11-22T19:40:00Z" }, now: new Date("2026-11-22T20:30:00Z") }), null);
  const done = R.decideVerification({ ...s, measurement: { ...full, lastDataAt: "2026-11-22T20:10:00Z" }, now: new Date("2026-11-22T20:30:00Z") });
  assert.equal(done.status, "verified");
  assert.equal(done.measuredMinutes, 30);
});

test("gaps wait a day for late uploads, then are estimated from the session's own readings", () => {
  const s = { startAt: "2026-11-22T19:00:00Z", endAt: "2026-11-22T20:00:00Z" }; // 12 readings
  const gappy = { runtimeSeconds: 900, presentIntervals: 8, lastDataAt: "2026-11-23T10:00:00Z" };
  assert.equal(R.decideVerification({ ...s, measurement: gappy, now: new Date("2026-11-23T10:00:00Z") }), null);
  const est = R.decideVerification({ ...s, measurement: gappy, now: new Date("2026-11-23T20:30:00Z") });
  assert.equal(est.status, "estimated");
  assert.equal(est.missing, 4);
  assert.equal(est.readMinutes, 15);
  // 900s over 8 readings = 112.5s each; 4 missing add 450s -> 1350s = 22.5 min.
  assert.equal(est.measuredMinutes, 22.5);
  const offline = R.decideVerification({ ...s, measurement: { runtimeSeconds: 0, presentIntervals: 0, lastDataAt: null }, now: new Date("2026-11-23T20:30:00Z") });
  assert.equal(offline.status, "failed");
  assert.equal(R.decideVerification({ startAt: s.startAt, endAt: s.startAt, measurement: {}, now: new Date() }).status, "verified");
});

test("estimates never exceed the time the session was open", () => {
  assert.equal(R.estimateRuntimeSeconds({ runtimeSeconds: 600, presentIntervals: 2, expected: 12, sessionSeconds: 3600 }), 3600);
  assert.equal(R.estimateRuntimeSeconds({ runtimeSeconds: 600, presentIntervals: 12, expected: 12, sessionSeconds: 3600 }), 600);
  assert.equal(R.estimateRuntimeSeconds({ runtimeSeconds: 0, presentIntervals: 0, expected: 12, sessionSeconds: 3600 }), 0);
});

// In-memory stand-in for the Supabase REST + RPC calls the sync makes.
function fakeDb({ claim = true, pending = [], measurement }) {
  const calls = [];
  const rest = async (p, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({ p, method: options.method || "GET", body });
    if (p.startsWith("heater_use_entries?select")) return pending;
    if (p === "rpc/claim_ecobee_report_slot") return claim;
    if (p === "rpc/save_thermostat_runtime_intervals") return body.intervals.length;
    if (p === "rpc/measure_thermostat_runtime") return measurement(calls);
    return [];
  };
  return { rest, calls };
}

test("one Ecobee request per run covers every thermostat; sessions are measured from stored data", async () => {
  const pending = [
    { id: "a", system_type: "heat", start_at: "2026-11-28T15:00:00Z", end_at: "2026-11-28T16:00:00Z" },
    { id: "b", system_type: "ac", start_at: "2026-11-28T17:00:00Z", end_at: "2026-11-28T18:00:00Z" }
  ];
  let fetches = 0;
  const db = fakeDb({ pending, measurement: (calls) => (calls.some((c) => c.p.startsWith("rpc/save")) ? { runtimeSeconds: 1200, presentIntervals: 12, lastDataAt: "2026-11-28T19:50:00Z" } : { presentIntervals: 0 }) });
  const out = await syncThermostatRuntime({ rest: db.rest, env, now: new Date("2026-11-28T20:00:00Z"),
    fetchReport: async (req) => { fetches += 1; assert.equal(req.thermostatId, "heat-1,ac-1"); return ecobeeReport(new Date(Date.parse("2026-11-27T18:00:00Z")).toISOString(), [{ heat: 60 }]); } });
  assert.equal(fetches, 1);
  assert.deepEqual(out.sessions.map((s) => s.status), ["verified", "verified"]);
  const patches = db.calls.filter((c) => c.method === "PATCH" && c.p.startsWith("heater_use_entries"));
  assert.equal(patches.length, 2);
  assert.match(patches[0].p, /runtime_verification_status=eq\.pending/);
  assert.equal(patches[0].body.measured_runtime_minutes, 20);
});

test("no Ecobee request when the 15-minute slot is taken; stored data still settles sessions", async () => {
  const pending = [{ id: "a", system_type: "heat", start_at: "2026-11-28T15:00:00Z", end_at: "2026-11-28T16:00:00Z" }];
  const db = fakeDb({ claim: false, pending, measurement: () => ({ runtimeSeconds: 600, presentIntervals: 12, lastDataAt: "2026-11-28T19:00:00Z" }) });
  const out = await syncThermostatRuntime({ rest: db.rest, env, now: new Date("2026-11-28T20:00:00Z"), fetchReport: async () => { throw new Error("must not call Ecobee"); } });
  assert.match(out.sync.skipped, /15 minutes/);
  assert.equal(out.sessions[0].status, "verified");
});

test("an Ecobee outage never marks sessions partial or failed", async () => {
  const pending = [{ id: "a", system_type: "heat", start_at: "2026-11-25T15:00:00Z", end_at: "2026-11-25T16:00:00Z" }];
  const db = fakeDb({ pending, measurement: () => ({ runtimeSeconds: 0, presentIntervals: 0, lastDataAt: null }) });
  const out = await syncThermostatRuntime({ rest: db.rest, env, now: new Date("2026-11-28T20:00:00Z"), fetchReport: async () => { throw new Error("Ecobee runtime report request failed: 500 upstream"); } });
  assert.match(out.sync.error, /500/);
  assert.equal(out.sessions[0].status, "waiting");
  assert.ok(db.calls.some((c) => c.p.startsWith("thermostat_runtime_sync") && c.body.last_error));
});

test("Ecobee saying a window has no data lets long-overdue sessions fail instead of blocking the sync", async () => {
  const pending = [{ id: "a", system_type: "heat", start_at: "2026-08-01T15:00:00Z", end_at: "2026-08-01T16:00:00Z" }];
  const db = fakeDb({ pending, measurement: () => ({ runtimeSeconds: 0, presentIntervals: 0, lastDataAt: null }) });
  const out = await syncThermostatRuntime({ rest: db.rest, env, now: new Date("2026-11-28T20:00:00Z"), fetchReport: async () => { throw new Error('Ecobee runtime report request failed: 500 {"status":{"code":3,"message":"Processing error"}}'); } });
  assert.equal(out.sync.noDataForWindow, true);
  assert.equal(out.sessions[0].status, "failed");
});

test("sessions that already have readings do not widen the request window", async () => {
  const pending = [{ id: "a", system_type: "heat", start_at: "2026-11-20T15:00:00Z", end_at: "2026-11-20T16:00:00Z" }];
  let requested;
  const db = fakeDb({ pending, measurement: () => ({ runtimeSeconds: 600, presentIntervals: 12, lastDataAt: "2026-11-28T19:00:00Z" }) });
  await syncThermostatRuntime({ rest: db.rest, env, now: new Date("2026-11-28T20:00:00Z"), fetchReport: async (req) => { requested = req; return ecobeeReport("2026-11-27T18:00:00.000Z", [{ heat: 0 }]); } });
  assert.equal(requested.startDate, "2026-11-27");
});

test("monthly billing holds unverified heater charges", () => {
  assert.equal(runtimeHold({ runtime_verification_status: "verified" }), "");
  assert.equal(runtimeHold({ runtime_verification_status: "legacy" }), "");
  assert.match(runtimeHold({ runtime_verification_status: "pending", used_on: "2026-11-02" }), /waiting for Ecobee/);
  assert.equal(runtimeHold({ runtime_verification_status: "estimated" }), "");
  assert.match(runtimeHold({ runtime_verification_status: "failed", used_on: "2026-11-02" }), /no readings/);
  const data = {
    members: [{ id: "m1", account_id: "a1", member_name: "Pat", email_address: "p@example.com", is_billing_owner: true }],
    billing: [{ id: "b1", account_member_id: "m1", heater_use_entry_id: "h1", amount_cents: 1300, reason: "Heater use" }],
    rentals: [], attendance: [], changes: [],
    heaters: [{ id: "h1", used_on: "2026-11-02", start_at: "2026-11-02T18:00:00Z", end_at: "2026-11-02T19:00:00Z", responsible_member_id: "m1", system_type: "heat", runtime_verification_status: "pending" }]
  };
  assert.match(buildPreview("2026-11", data).accounts[0].issues.join(" "), /waiting for Ecobee/);
  assert.deepEqual(buildPreview("2026-11", data).runtimeHeldIds, ["h1"]);
  data.heaters[0].runtime_verification_status = "verified";
  assert.deepEqual(buildPreview("2026-11", data).accounts[0].issues, []);
});

test("sync is scheduled every 15 minutes and the migration bills measured time", () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "vercel.json"), "utf8"));
  assert.ok(config.crons.some((c) => c.path === "/api/sync-thermostat-runtime" && c.schedule === "7,22,37,52 * * * *"));
  const sql = fs.readFileSync(path.join(__dirname, "..", "supabase/migrations/20261128230000_measured_thermostat_runtime.sql"), "utf8");
  assert.match(sql, /measured_runtime_minutes \/ 60\.0/);
  assert.match(sql, /interval '14 minutes'/);
  assert.match(sql, /where excluded\.has_data or not t\.has_data/);
});

test("the repeated 1 AM hour at the end of DST keeps every interval in thermostat-time reports", () => {
  // 2026-11-01 08:00Z is 1:00 AM PDT; an hour later it is 1:00 AM PST again.
  const start = "2026-11-01T07:55:00.000Z";
  const rows = Array.from({ length: 26 }, (_, i) => ({ heat: i }));
  const parsed = R.parseRuntimeReport(ecobeeReport(start, rows, { local: true }), new Date(start));
  assert.equal(parsed.length, 26);
  assert.equal(new Set(parsed.map((r) => r.interval_start)).size, 26);
  assert.equal(parsed[25].interval_start, "2026-11-01T10:00:00.000Z");
  assert.equal(parsed[25].heat_seconds, 25);
});

test("duplicate rows in a report collapse to one, keeping the reading", () => {
  const start = "2026-11-22T19:00:00.000Z";
  const report = ecobeeReport(start, [{ heat: 50 }]);
  report.reportList[0].rowList.push(report.reportList[0].rowList[0].replace(/,50,/, ",,").replace(/(,[^,]*)+$/, (m) => m.replace(/[^,]/g, "")));
  const parsed = R.parseRuntimeReport(report, new Date(start));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].heat_seconds, 50);
});

test("only this month and last month are measured; older months stay as billed", () => {
  const now = new Date("2026-11-28T20:00:00Z");
  assert.equal(R.measurableSince(now), "2026-10-01");
  assert.equal(R.measurableSince(new Date("2027-01-01T09:00:00Z")), "2026-12-01");
  // 2026-12-01 05:00Z is still Nov 30 at the facility.
  assert.equal(R.measurableSince(new Date("2026-12-01T05:00:00Z")), "2026-10-01");
  const sql = fs.readFileSync(path.join(__dirname, "..", "supabase/migrations/20261128235500_limit_runtime_measurement_window.sql"), "utf8");
  assert.match(sql, /interval '1 month'/);
  assert.match(sql, /then 'pending' else 'legacy'/);
});

test("Accept Ecobee runtime settles every held charge in one step", async () => {
  const { acceptHeldRuntimes } = require("../api/verify-heater-runtime.js");
  const entries = {
    gappy: { id: "gappy", used_on: "2026-11-19", system_type: "heat", start_at: "2026-11-19T19:00:00Z", end_at: "2026-11-19T20:00:00Z" },
    offline: { id: "offline", used_on: "2026-11-20", system_type: "heat", start_at: "2026-11-20T19:00:00Z", end_at: "2026-11-20T20:00:00Z" },
    frozen: { id: "frozen", used_on: "2026-10-31", system_type: "heat", start_at: "2026-10-31T19:00:00Z", end_at: "2026-10-31T20:00:00Z", measured_runtime_minutes: 42, runtime_verification_detail: { missingRows: 4 } }
  };
  const patches = {};
  let measuring = null;
  const rest = async (p, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : null;
    if (p.startsWith("heater_use_entries?select")) { measuring = entries[decodeURIComponent(p.match(/id=eq\.([^&]+)/)[1])]; return [measuring]; }
    if (p === "rpc/runtime_measurable") return body.p_used_on >= "2026-11-01";
    if (p === "rpc/measure_thermostat_runtime") return measuring.id === "gappy" ? { runtimeSeconds: 900, presentIntervals: 8, lastDataAt: "2026-11-28T00:00:00Z" } : { runtimeSeconds: 0, presentIntervals: 0, lastDataAt: "2026-11-28T00:00:00Z" };
    if (options.method === "PATCH") patches[decodeURIComponent(p.match(/id=eq\.([^&]+)/)[1])] = body;
    return [];
  };
  process.env.ECOBEE_HEATER_THERMOSTAT_ID = "heat-1";
  const accepted = await acceptHeldRuntimes({ ids: ["gappy", "offline", "frozen"], managerId: "m1", rest, now: new Date("2026-11-29T00:00:00Z") });
  assert.equal(accepted, 3);
  assert.equal(patches.gappy.runtime_verification_status, "manual");
  assert.equal(patches.gappy.measured_runtime_minutes, 22.5);
  assert.equal(patches.offline.measured_runtime_minutes, null, "no readings bills on session time");
  assert.equal(patches.frozen.measured_runtime_minutes, undefined, "a frozen month keeps its charge");
  assert.equal(patches.frozen.runtime_verification_status, "manual");
});
