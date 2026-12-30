import { Decoder, Stream } from "@garmin/fitsdk";
import { unzipSync } from "fflate";

export type Point = [longitude: number, latitude: number];
/** A run's path, split wherever part of it is hidden. */
export type Route = Point[][];

const HIDE_METERS = 700;
const GRID_DEGREES = 0.005;
const MIN_GAP_METERS = 12;
const SEMICIRCLES = 180 / 2 ** 31;

function meters([lon1, lat1]: Point, [lon2, lat2]: Point) {
  const x = (lon2 - lon1) * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
  return Math.hypot(x, lat2 - lat1) * 111_195;
}

const snap = (degrees: number) => Math.round(degrees / GRID_DEGREES) * GRID_DEGREES;

/**
 * The middle of the area to hide around a place. It sits on a coarse grid
 * rather than the doorstep, so the gap's middle doesn't give the address away.
 */
export const hiddenArea = ([lon, lat]: Point): Point => [snap(lon), snap(lat)];

/** Cuts out every part of a path that falls inside any hidden area. */
export function hide(paths: Point[][], areas: Point[]): Route {
  const route: Route = [];
  for (const path of paths) {
    let part: Point[] = [];
    for (const point of path) {
      if (areas.some((area) => meters(area, point) < HIDE_METERS)) {
        if (part.length > 1) route.push(part);
        part = [];
      } else {
        part.push(point);
      }
    }
    if (part.length > 1) route.push(part);
  }
  return route;
}

/** A path without its own start and end, plus the areas other runs must hide too. */
export type TrimmedPath = { route: Route; areas: Point[] };

export function trim(points: Point[]): TrimmedPath {
  if (!points.length) return { route: [], areas: [] };
  const areas = [points[0], points[points.length - 1]].map(hiddenArea);
  const route = hide([points], areas).map((part) => {
    const thinned: Point[] = [];
    for (const point of part) {
      if (!thinned.length || meters(thinned[thinned.length - 1], point) >= MIN_GAP_METERS) {
        thinned.push([Number(point[0].toFixed(5)), Number(point[1].toFixed(5))]);
      }
    }
    return thinned;
  });
  return { route: route.filter((part) => part.length > 1), areas };
}

/** Reads the FIT file inside Garmin's zip download. */
export function pathFromZip(zip: Uint8Array): TrimmedPath {
  const files = unzipSync(zip, { filter: (file) => file.name.toLowerCase().endsWith(".fit") });
  const fit = Object.values(files)[0];
  if (!fit) return trim([]); // Typed in by hand or imported, so no GPS file.
  const { messages } = new Decoder(Stream.fromByteArray(Array.from(fit))).read();
  const points: Point[] = [];
  for (const { positionLat, positionLong } of messages.recordMesgs ?? []) {
    if (typeof positionLat === "number" && typeof positionLong === "number") {
      points.push([positionLong * SEMICIRCLES, positionLat * SEMICIRCLES]);
    }
  }
  return trim(points);
}
