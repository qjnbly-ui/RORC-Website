const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { findHeaterAnomalies, findRuntimeDataIssues, findHeatWithoutSession, longRuntimeThresholdHours } = require("../api/check-heater-anomalies.js");
const { facilityInstant } = require("../api/_thermostat-runtime-report.js");

const kinds = (list) => list.map((a) => a.kind).sort();
const history = [1, 1.5, 2, 2, 3].map((h) => ({ system_type: "heat", start_at: "2026-11-01T18:00:00Z", end_at: new Date(Date.parse("2026-11-01T18:00:00Z") + h * 3600e3).toISOString() }));
const open = (over) => ({ id: "e1", turn_heater_on: "On", end_at: null, system_type: "heat", set_a_timer: false, ...over });

test("facility wall time converts across DST", () => {
  assert.equal(facilityInstant("2026-11-22", { hour: 11, minute: 21 }).toISOString(), "2026-11-22T19:21:00.000Z");
  assert.equal(facilityInstant("2026-07-04", { hour: 11, minute: 21 }).toISOString(), "2026-07-04T18:21:00.000Z");
});

test("the Nov 22 incident is flagged as an overdue timer within the hour", () => {
  const entry = open({ start_at: "2026-11-22T19:06:57.414903Z", set_a_timer: true, timer_stop: "11:21:57.414903" });
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [entry], history, now: new Date("2026-11-22T19:25:00Z") })), []);
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [entry], history, now: new Date("2026-11-22T19:40:00Z") })), ["timer_overdue"]);
});

test("unreadable timers are flagged immediately", () => {
  const entry = open({ start_at: "2026-11-22T19:00:00Z", set_a_timer: true, timer_stop: "garbage" });
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [entry], history, now: new Date("2026-11-22T19:05:00Z") })), ["timer_unreadable"]);
});

test("no timer and no event: alert after 3h by day, 30m at night", () => {
  const day = open({ start_at: "2026-11-23T17:00:00Z" }); // 9 AM local
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [day], history, now: new Date("2026-11-23T19:00:00Z") })), []);
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [day], history, now: new Date("2026-11-23T20:30:00Z") })), ["no_event_no_timer"]);
  const night = open({ start_at: "2026-11-24T06:30:00Z" }); // 10:30 PM local
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [night], history, now: new Date("2026-11-24T07:05:00Z") })), ["overnight_no_event"]);
});

test("a confirmed event covering now suppresses the no-event alerts but not runaway cost", () => {
  const rentals = [{ rental_status: "confirmed", event_date: "2026-11-23", event_start_time: "18:00", event_end_time: "02:00", event_name: "Lock-in" }];
  const entry = open({ start_at: "2026-11-24T01:00:00Z" }); // 5 PM local
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [entry], history, rentals, now: new Date("2026-11-24T08:00:00Z") })), ["long_runtime"]);
  assert.deepEqual(kinds(findHeaterAnomalies({ openEntries: [entry], history, rentals, now: new Date("2026-11-24T04:00:00Z") })), []);
});

test("long-runtime threshold is double the median, never below 4h, and ignores runaway sessions", () => {
  assert.equal(longRuntimeThresholdHours(history, "heat"), 4);
  const longer = [...history, ...[5, 5, 6].map((h) => ({ system_type: "heat", start_at: "2026-11-01T18:00:00Z", end_at: new Date(Date.parse("2026-11-01T18:00:00Z") + h * 3600e3).toISOString() })),
    { system_type: "heat", start_at: "2026-11-01T00:00:00Z", end_at: "2026-11-06T00:00:00Z" }];
  assert.equal(longRuntimeThresholdHours(longer, "heat"), 5);
  assert.equal(longRuntimeThresholdHours([], "heat"), 4);
});

test("long-runtime alerts repeat once per threshold period", () => {
  const entry = open({ start_at: "2026-11-23T17:00:00Z", set_a_timer: true, timer_stop: "23:59" });
  const a = findHeaterAnomalies({ openEntries: [entry], history, now: new Date("2026-11-23T21:30:00Z") }).find((x) => x.kind === "long_runtime");
  const b = findHeaterAnomalies({ openEntries: [entry], history, now: new Date("2026-11-24T01:30:00Z") }).find((x) => x.kind === "long_runtime");
  assert.notEqual(a.dedupeKey, b.dedupeKey);
  assert.match(a.message, /\$58\.50/);
});

test("anomaly check is scheduled every 15 minutes", () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "vercel.json"), "utf8"));
  assert.ok(config.crons.some((c) => c.path === "/api/check-heater-anomalies" && c.schedule === "*/15 * * * *"));
});

test("stalled Ecobee sync and unmeasurable sessions raise alerts", () => {
  const now = new Date("2026-11-28T20:00:00Z");
  assert.deepEqual(findRuntimeDataIssues({ sync: { last_success_at: "2026-11-28T19:30:00Z" }, now }), []);
  const stale = findRuntimeDataIssues({ sync: { last_success_at: "2026-11-28T16:00:00Z", last_error: "Ecobee auth expired" }, now });
  assert.equal(stale[0].kind, "ecobee_sync_stale");
  assert.match(stale[0].message, /auth expired/);
  assert.deepEqual(findRuntimeDataIssues({ sync: { last_success_at: null }, now }), []);
  assert.equal(findRuntimeDataIssues({ sync: { last_success_at: null, last_error: "Ecobee login failed" }, now })[0].kind, "ecobee_sync_stale");
  const sessions = [
    { id: "p", runtime_verification_status: "partial", used_on: "2026-11-25", runtime_verification_detail: { missingRows: 9 } },
    { id: "f", runtime_verification_status: "failed", used_on: "2026-11-25" },
    { id: "w", runtime_verification_status: "pending", used_on: "2026-11-27", end_at: "2026-11-27T20:00:00Z" },
    { id: "s", runtime_verification_status: "pending", used_on: "2026-11-25", end_at: "2026-11-25T20:00:00Z" }
  ];
  // Pending sessions (even ones queued days after they ended) never alert by themselves.
  assert.deepEqual(findRuntimeDataIssues({ sessions, now }).map((i) => i.kind), ["runtime_partial", "runtime_failed"]);
});

test("heat with no session open alerts once a day; session-edge blocks are ignored", () => {
  const now = new Date("2026-11-28T20:00:00Z");
  const at = (iso, heat) => ({ interval_start: iso, heat_seconds: heat });
  const session = { system_type: "heat", start_at: "2026-11-28T18:06:00Z", end_at: "2026-11-28T18:40:00Z" };
  // Blocks touching the session edges (18:00, 18:40) are not unexplained.
  assert.deepEqual(findHeatWithoutSession({ intervals: [at("2026-11-28T18:00:00Z", 200), at("2026-11-28T18:40:00Z", 250)], sessions: [session], now }), []);
  // A few stray seconds are not worth a text.
  assert.deepEqual(findHeatWithoutSession({ intervals: [at("2026-11-28T19:30:00Z", 120)], sessions: [session], now }), []);
  const alert = findHeatWithoutSession({ intervals: [at("2026-11-28T19:20:00Z", 300), at("2026-11-28T19:25:00Z", 300), at("2026-11-28T19:30:00Z", 150)], sessions: [session], now });
  assert.equal(alert.length, 1);
  assert.equal(alert[0].kind, "heat_without_session");
  assert.match(alert[0].message, /about 13 min between 11:20 AM and 11:35 AM/);
  assert.equal(alert[0].dedupeKey, "heat_without_session:2026-11-28");
  // An open session covers everything after it started.
  assert.deepEqual(findHeatWithoutSession({ intervals: [at("2026-11-28T19:20:00Z", 300), at("2026-11-28T19:25:00Z", 300)], sessions: [{ start_at: "2026-11-28T19:00:00Z", end_at: null }], now }), []);
});
