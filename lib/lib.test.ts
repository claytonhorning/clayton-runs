import assert from "node:assert/strict";
import { test } from "node:test";
import { runDays, toActivity } from "./activity.ts";
import { parseToken, toRun } from "./garmin.ts";
import { fetchBuildDays } from "./github.ts";
import { drawYear } from "../site/year.js";

const MILE = 1609.344;

test("private Garmin fields are dropped", () => {
  const activity = {
    activityId: 9, activityName: "Hometown Running", startLatitude: 1, startLongitude: 2, averageHR: 150,
    startTimeLocal: "2026-08-31 17:01:18", distance: 5000, duration: 1500,
  };
  assert.deepEqual(toRun(activity), { date: "2026-08-31", meters: 5000 });
  assert.equal(toRun({ ...activity, distance: 0 }), null);
});

test("runs on the same day add up", () => {
  const runs = [{ date: "2026-08-31", meters: 2 * MILE }, { date: "2026-08-31", meters: 2.5 * MILE }, { date: "2025-01-01", meters: MILE }];
  assert.deepEqual(runDays(runs), { "2026-08-31": [3, "4.5 mi"], "2025-01-01": [1, "1.0 mi"] });
});

test("longer runs are darker", () => {
  const levels = [0.3, 2, 4, 6, 26.2].map((miles) => runDays([{ date: "d", meters: miles * MILE }]).d[0]);
  assert.deepEqual(levels, [1, 2, 3, 4, 4]);
});

test("reads every year from GitHub, and fails when it can't", async (t) => {
  const year = (date: string, contributionCount: number, contributionLevel: string) => ({
    contributionCalendar: { weeks: [{ contributionDays: [{ date, contributionCount, contributionLevel }, { date: "2020-01-01", contributionCount: 0, contributionLevel: "NONE" }] }] },
  });
  const replies = [
    { data: { user: { contributionsCollection: { contributionYears: [2026, 2025] } } } },
    { data: { user: { y2026: year("2026-08-29", 19, "FOURTH_QUARTILE"), y2025: year("2025-03-01", 1, "FIRST_QUARTILE") } } },
  ];
  t.mock.method(globalThis, "fetch", async () => Response.json(replies.shift()));
  assert.deepEqual(await fetchBuildDays("t", "me"), [
    { date: "2026-08-29", count: 19, level: 4 },
    { date: "2025-03-01", count: 1, level: 1 },
  ]);
  t.mock.method(globalThis, "fetch", async () => Response.json({ data: { user: null }, errors: [{ message: "Not found" }] }));
  await assert.rejects(fetchBuildDays("t", "me"), /Not found/);
  t.mock.method(globalThis, "fetch", async () => Response.json({}, { status: 401 }));
  await assert.rejects(fetchBuildDays("t", "me"), /401/);
});

test("opens on the newest year with activity", () => {
  const { years } = toActivity({ "2026-12-30": [2, "3.0 mi"] }, { "2024-05-01": [1, "1 contribution"] }, "2027-01-01");
  assert.deepEqual(years, [2026, 2024]);
  assert.throws(() => toActivity({}, {}, "2027-01-01"));
});

test("token shapes", () => {
  assert.equal(parseToken('{"access_token":"a.b-c"}'), "a.b-c");
  assert.equal(parseToken('"abc"'), "abc");
  assert.equal(parseToken("abc\n"), "abc");
  assert.throws(() => parseToken("<html>no</html>"));
  assert.throws(() => parseToken("{}"));
});

test("a year has a square for every day up to today, under the right weekday and month", () => {
  const map = { empty: "No run", days: { "2026-08-31": [2, "3.1 mi"] as [number, string] } };
  const full = drawYear(2026, map, "2027-01-01");
  assert.equal(full.match(/<button /g)?.length, 365);
  assert.match(full, /<button data-level="2" aria-label="3.1 mi, Mon, Aug 31, 2026">/);
  assert.match(full, /tabindex="-1" style="grid-row:5" aria-label="No run, Thu, Jan 1, 2026"/);
  assert.match(full, /--weeks:53"/);
  assert.equal(full.match(/<span /g)?.length, 12);
  assert.match(full, /grid-column:36">Sep</); // Sep 1, 2026 is a Tuesday in the 36th week
  assert.equal(drawYear(2028, map, "2030-01-01").match(/<button /g)?.length, 366);
  assert.equal(drawYear(2026, map, "2026-01-10").match(/<button /g)?.length, 10);
});
