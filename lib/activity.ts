import { fetchRuns, getToken, type Run } from "./garmin.ts";
import { fetchBuildDays } from "./github.ts";

const GITHUB_LOGIN = "claytonhorning";
const METERS_PER_MILE = 1609.344;

/** One square: how much, already worded, and how dark (0 to 4). */
export type Day = { date: string; level: number; amount: string };

// Any failure stops the build, so the published page keeps its last good version.
export async function getActivity() {
  const garminKey = process.env.GARMIN_API_KEY?.trim();
  if (!garminKey) throw new Error("GARMIN_API_KEY is empty");
  const githubToken = process.env.GITHUB_TOKEN?.trim();
  if (!githubToken) throw new Error("GITHUB_TOKEN is empty");
  const [runs, days] = await Promise.all([
    getToken(garminKey).then(fetchRuns),
    fetchBuildDays(githubToken, GITHUB_LOGIN),
  ]);
  return {
    run: runDays(runs, days.map((day) => day.date)),
    build: days.map(({ date, count, level }): Day => ({
      date,
      level,
      amount: `${count || "No"} ${count === 1 ? "contribution" : "contributions"}`,
    })),
  };
}

/** Adds up each day's runs. Darker from 2, 4 and 6 miles. */
export function runDays(runs: Run[], dates: string[]): Day[] {
  const meters = new Map<string, number>();
  for (const run of runs) meters.set(run.date, (meters.get(run.date) ?? 0) + run.meters);
  return dates.map((date) => {
    const miles = (meters.get(date) ?? 0) / METERS_PER_MILE;
    if (!miles) return { date, level: 0, amount: "No run" };
    return { date, level: 1 + [2, 4, 6].filter((from) => miles >= from).length, amount: `${miles.toFixed(1)} mi` };
  });
}
