import assert from "node:assert/strict";
import { test } from "node:test";
import { sitemap } from "./about.ts";
import { runDays, toActivity } from "./activity.ts";
import { parseToken, toRun } from "./garmin.ts";
import { fetchBuildDays } from "./github.ts";
import { page, progress } from "./page.ts";
import { goalOf, levelsOf } from "../site/goals.js";
import { daysOf, monthsOf } from "../site/month.js";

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

test("nothing before the site starts reaches the page", () => {
  const { maps } = toActivity({ "2026-12-30": [2, "3.0 mi"], "2026-11-30": [2, "3.0 mi"] }, { "2024-05-01": [1, "1 contribution"] }, "2027-01-01");
  assert.deepEqual(maps.map(({ days }) => Object.keys(days)), [["2026-12-30"], []]);
  assert.throws(() => toActivity({}, {}, "2027-01-01"));
});

test("token shapes", () => {
  assert.equal(parseToken('{"access_token":"a.b-c"}'), "a.b-c");
  assert.equal(parseToken('"abc"'), "abc");
  assert.equal(parseToken("abc\n"), "abc");
  assert.throws(() => parseToken("<html>no</html>"));
  assert.throws(() => parseToken("{}"));
});

test("a month has every day, what happened on it and what is still to come", () => {
  const run = { days: { "2027-01-05": [2, "3.1 mi"] as [number, string] } };
  const build = { days: { "2027-01-05": [1, "2 contributions"] as [number, string], "2027-01-06": [1, "1 contribution"] as [number, string] } };
  const days = daysOf("2027-01", run, build, "2027-01-07");
  assert.equal(days.length, 31);
  assert.deepEqual(days[4], { past: true, run: "3.1 mi", build: "2 contributions", levels: { run: 2, build: 1 }, name: "Tue, Jan 5" });
  assert.deepEqual(days[5], { past: true, run: "", build: "1 contribution", levels: { run: 0, build: 1 }, name: "Wed, Jan 6" });
  assert.deepEqual(days[7], { past: false, run: "", build: "", levels: { run: 0, build: 0 }, name: "Fri, Jan 8" });
  assert.equal(daysOf("2028-02", run, build, "2030-01-01").length, 29);
});

test("months run across the new year", () => {
  assert.deepEqual(monthsOf("2026-12", "2027-02"), ["2026-12", "2027-01", "2027-02"]);
  assert.equal(monthsOf("2026-12", "2028-01").length, 14);
});

test("miles raise the mountains until the goal, and extra runs are left over", () => {
  assert.deepEqual(levelsOf([], 20), [0]);
  const half = levelsOf([5, 5], 20);
  assert.equal(half.length, 3);
  assert.ok(0 < half[1] && half[1] < half[2] && half[2] < 1);
  assert.deepEqual(levelsOf([12, 8, 3, 3], 20).slice(2), [1]);
  assert.ok(goalOf("2031-05").days > 0 && goalOf("2031-05").miles > 0);
});

test("a shared month has its own address, picture and progress", () => {
  const activity = toActivity({ "2027-01-05": [2, "3.1 mi"], "2027-01-06": [2, "2.0 mi"] }, { "2027-01-05": [1, "2 contributions"] }, "2027-02-03");
  assert.match(progress(activity, "2027-01"), /^January 2027: 1\/\d+ days built, 5\.1\/\d+ miles run$/);
  const month = page(activity, "", "", "2027-01"), home = page(activity, "", "");
  assert.ok(month.includes('og:url" content="https://claytonhorning.com/2027-01"') && month.includes("/share/2027-01.jpg"));
  assert.ok(home.includes('og:url" content="https://claytonhorning.com/"') && home.includes("/share/2027-02.jpg"));
});

test("search engines get who the site is about, and every page", () => {
  const activity = toActivity({ "2027-01-05": [2, "3.1 mi"] }, { "2027-01-05": [1, "2 contributions"] }, "2027-02-03");
  const month = page(activity, "", "", "2027-01"), home = page(activity, "", "");
  const { mainEntity } = JSON.parse(home.match(/ld\+json">(.*?)<\/script>/)![1]);
  assert.equal(mainEntity.jobTitle, "Product Manager");
  assert.ok(!month.includes("ld+json") && month.includes("<title>January 2027 | Clayton Horning</title>"));
  const list = sitemap(["2027-01", "2027-02"], "2027-02-03");
  assert.equal(list.match(/<loc>/g)!.length, 3);
  assert.equal(list.match(/<lastmod>/g)!.length, 2); // a month that is over stays as it was
});
