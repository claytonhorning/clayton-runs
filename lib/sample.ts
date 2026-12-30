import type { MappedRun } from "./runs.ts";
import type { Point } from "./route.ts";

/** Invented runs in Central Park, used only by `npm run dev` when there is no Garmin key. */
export function sampleRuns(): MappedRun[] {
  const now = Date.now();
  // Corners of the park, walked clockwise; each run cuts the loop at a different height.
  const at = (along: number, across: number): Point => [
    -73.9793 + along * 0.0262 + across * 0.0068,
    40.7693 + along * 0.0278 - across * 0.0031,
  ];
  return Array.from({ length: 14 }, (_, i) => {
    const south = 0.02 + ((i * 3) % 5) * 0.035;
    const north = 0.95 - ((i * 7) % 6) * 0.11;
    const loop = Array.from({ length: 121 }, (_, s): Point => {
      const angle = (s / 120) * Math.PI * 2;
      const wobble = Math.sin(angle * 5 + i) * 0.035;
      const middle = (north + south) / 2;
      return at(middle + ((north - south) / 2) * Math.cos(angle), 0.5 + (0.4 + wobble) * Math.sin(angle));
    });
    const miles = 2.2 + (north - south) * 4.2;
    return {
      id: i + 1,
      date: new Date(now - (i * 2.3 + 1) * 86_400_000).toISOString().slice(0, 10),
      meters: miles * 1609.344,
      seconds: miles * (490 + ((i * 17) % 50)),
      route: i === 4 ? [] : [loop],
    };
  });
}
