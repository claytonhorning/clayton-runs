import type { Activity } from "./activity.ts";

/** Fills January 2027 with made-up days, given as "days built,days run". */
export function addSample(activity: Activity, counts: string): Activity {
  const [builds, runs] = counts.split(",").map(Number);
  const [run, build] = activity.maps;
  const spread = (count: number, shift: number, amount: (i: number) => string) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => {
      const day = 1 + ((Math.floor((i * 31) / count) + shift) % 31);
      return [`2027-01-${String(day).padStart(2, "0")}`, [2, amount(i)] as [number, string]];
    }));
  return {
    ...activity,
    today: "2027-01-31",
    maps: [
      { ...run, days: { ...run.days, ...spread(runs, 1, (i) => `${(4 + i * 0.4).toFixed(1)} mi`) } },
      { ...build, days: { ...build.days, ...spread(builds, 0, (i) => `${2 + ((i * 5) % 11)} contributions`) } },
    ],
  };
}
