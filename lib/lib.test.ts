import assert from "node:assert/strict";
import { test } from "node:test";
import { runDays } from "./activity.ts";
import { parseToken, toRun } from "./garmin.ts";
import { fetchBuildDays } from "./github.ts";
import { page } from "./page.ts";

const MILE = 1609.344;

test("private Garmin fields are dropped", () => {
  const activity = {
    activityId: 9, activityName: "Hometown Running", startLatitude: 1, startLongitude: 2, averageHR: 150,
    startTimeLocal: "2026-08-31 17:01:18", distance: 5000, duration: 1500,
  };
  assert.deepEqual(toRun(activity), { date: "2026-08-31", meters: 5000 });
  assert.equal(toRun({ ...activity, distance: 0 }), null);
});

test("runs on the same day add up, and other days stay empty", () => {
  const runs = [{ date: "2026-08-31", meters: 2 * MILE }, { date: "2026-08-31", meters: 2.5 * MILE }, { date: "2020-01-01", meters: MILE }];
  assert.deepEqual(runDays(runs, ["2026-08-30", "2026-08-31"]), [
    { date: "2026-08-30", level: 0, amount: "No run" },
    { date: "2026-08-31", level: 3, amount: "4.5 mi" },
  ]);
});

test("longer runs are darker", () => {
  const levels = [0.3, 2, 4, 6, 26.2].map((miles) => runDays([{ date: "d", meters: miles * MILE }], ["d"])[0].level);
  assert.deepEqual(levels, [1, 2, 3, 4, 4]);
});

test("reads GitHub's calendar, and fails when there is none", async (t) => {
  const reply = (body: unknown, status = 200) => t.mock.method(globalThis, "fetch", async () => Response.json(body, { status }));
  const contributionDays = [
    { date: "2026-08-29", contributionCount: 19, contributionLevel: "FOURTH_QUARTILE" },
    { date: "2026-08-30", contributionCount: 0, contributionLevel: "NONE" },
  ];
  reply({ data: { user: { contributionsCollection: { contributionCalendar: { weeks: [{ contributionDays }] } } } } });
  assert.deepEqual(await fetchBuildDays("t", "me"), [
    { date: "2026-08-29", count: 19, level: 4 },
    { date: "2026-08-30", count: 0, level: 0 },
  ]);
  reply({ data: { user: null }, errors: [{ message: "Not found" }] });
  await assert.rejects(fetchBuildDays("t", "me"), /Not found/);
  reply({}, 401);
  await assert.rejects(fetchBuildDays("t", "me"), /401/);
});

test("token shapes", () => {
  assert.equal(parseToken('{"access_token":"a.b-c"}'), "a.b-c");
  assert.equal(parseToken('"abc"'), "abc");
  assert.equal(parseToken("abc\n"), "abc");
  assert.throws(() => parseToken("<html>no</html>"));
  assert.throws(() => parseToken("{}"));
});

test("the page has a square for every day and names full months", () => {
  const days = Array.from({ length: 38 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 7, 23 + i)).toISOString().slice(0, 10), // a Sunday
    level: i === 8 ? 2 : 0,
    amount: i === 8 ? "3.1 mi" : "No run",
  }));
  const html = page({ maps: [{ name: "Run", days }], css: "", js: "" });
  assert.equal(html.match(/<button /g)?.length, 38);
  assert.match(html, /<button data-level="2" aria-label="3.1 mi, Mon, Aug 31, 2026">/);
  assert.match(html, /--weeks:6"/);
  assert.deepEqual([...html.matchAll(/grid-column:(\d+)">(\w+)/g)].map((m) => [m[1], m[2]]), [["3", "Sep"]]);
});
