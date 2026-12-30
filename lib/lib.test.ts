import assert from "node:assert/strict";
import { test } from "node:test";
import { Encoder, Profile } from "@garmin/fitsdk";
import { zipSync } from "fflate";
import { duration, pace } from "./format.ts";
import { parseToken, toRun } from "./garmin.ts";
import { hiddenArea, hide, pathFromZip, trim, type Point } from "./route.ts";

const HOME: Point = [-100.0012, 40.0017];
const meters = (a: Point, b: Point) =>
  Math.hypot((a[0] - b[0]) * Math.cos((40 * Math.PI) / 180), a[1] - b[1]) * 111_195;
// 4 km east, back past home, 4 km west, and home again.
const east = Array.from({ length: 401 }, (_, i): Point => [HOME[0] + i * 0.000117, HOME[1]]);
const west = east.map(([lon, lat]): Point => [2 * HOME[0] - lon, lat]);
const outAndBack = [...east, ...east.toReversed(), ...west, ...west.toReversed()];

test("nothing near home survives, even when passing it midway", () => {
  const { route } = trim(outAndBack);
  assert.equal(route.length, 2);
  for (const point of route.flat()) assert.ok(meters(point, HOME) > 300);
});

test("a run that starts elsewhere is still hidden near another run's start", () => {
  const passing = [...west.toReversed(), ...east]; // starts and ends far away, passes home
  const { route } = trim(passing);
  assert.ok(Math.min(...route.flat().map((point) => meters(point, HOME))) < 20);
  const hidden = hide(route, [hiddenArea(HOME)]);
  assert.equal(hidden.length, 2);
  for (const point of hidden.flat()) assert.ok(meters(point, HOME) > 300);
});

test("short runs around the block show nothing", () => {
  assert.deepEqual(trim(east.slice(0, 20)).route, []);
  assert.deepEqual(trim([]).route, []);
});

test("reads a route out of a zipped FIT file", () => {
  const encoder = new Encoder();
  encoder.onMesg(Profile.MesgNum.FILE_ID, { manufacturer: "development", product: 1, timeCreated: new Date(), type: "activity" } as object);
  outAndBack.forEach(([lon, lat], i) =>
    encoder.onMesg(Profile.MesgNum.RECORD, {
      timestamp: new Date(1.79e12 + i * 1000),
      positionLat: Math.round((lat * 2 ** 31) / 180),
      positionLong: Math.round((lon * 2 ** 31) / 180),
    } as object),
  );
  const path = pathFromZip(zipSync({ "1_ACTIVITY.fit": encoder.close() }));
  assert.deepEqual(path, trim(outAndBack));
  assert.deepEqual(pathFromZip(zipSync({ "1.txt": new Uint8Array([1]) })).route, []);
});

test("private Garmin fields are dropped", () => {
  const activity = {
    activityId: 9, activityName: "Hometown Running", startLatitude: 1, startLongitude: 2, averageHR: 150,
    startTimeLocal: "2026-08-31 17:01:18", distance: 5000, duration: 1500, hasPolyline: true,
  };
  assert.deepEqual(toRun(activity), { id: 9, date: "2026-08-31", meters: 5000, seconds: 1500, hasRoute: true, startArea: [2, 1] });
  assert.equal(toRun({ ...activity, distance: 0 }), null);
});

test("token shapes", () => {
  assert.equal(parseToken('{"access_token":"a.b-c"}'), "a.b-c");
  assert.equal(parseToken('"abc"'), "abc");
  assert.equal(parseToken("abc\n"), "abc");
  assert.throws(() => parseToken("<html>no</html>"));
  assert.throws(() => parseToken("{}"));
});

test("times never show 60 seconds", () => {
  assert.equal(duration(3599.7), "1:00:00");
  assert.equal(pace(479.8, 1609.344), "8:00");
});
