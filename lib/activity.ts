import { START } from "../site/places.js";
import { fetchRuns, getToken, type Run } from "./garmin.ts";
import { fetchBuildDays, type BuildDay } from "./github.ts";

const GITHUB_LOGIN = "claytonhorning";
const METERS_PER_MILE = 1609.344;

/** Days with activity: how dark (1 to 4) and how much, already worded. */
export type Days = Record<string, [level: number, amount: string]>;
export type Activity = {
  today: string;
  maps: { name: string; empty: string; days: Days }[];
};

// Any failure stops the build, so the published page keeps its last good version.
export async function getActivity(): Promise<Activity> {
  const garminKey = process.env.GARMIN_API_KEY?.trim();
  if (!garminKey) throw new Error("GARMIN_API_KEY is empty");
  const githubToken = process.env.GITHUB_TOKEN?.trim();
  if (!githubToken) throw new Error("GITHUB_TOKEN is empty");
  const [runs, builds] = await Promise.all([
    getToken(garminKey).then(fetchRuns),
    fetchBuildDays(githubToken, GITHUB_LOGIN),
  ]);
  return toActivity(runDays(runs), buildDays(builds), new Date().toISOString().slice(0, 10));
}

export function toActivity(run: Days, build: Days, today: string): Activity {
  // Nothing at all means something is broken, even when the site has only just started.
  if (![...Object.keys(run), ...Object.keys(build)].length) throw new Error("Garmin and GitHub returned no activity");
  return {
    today,
    maps: [
      { name: "Run", empty: "No run", days: since(run) },
      { name: "Build", empty: "No contributions", days: since(build) },
    ],
  };
}

/** Only the days from the start of the site on; earlier ones never reach the page. */
const since = (days: Days): Days => Object.fromEntries(Object.entries(days).filter(([date]) => date >= START));

/** Adds up each day's runs. Darker from 2, 4 and 6 miles. */
export function runDays(runs: Run[]): Days {
  const meters: Record<string, number> = {};
  for (const run of runs) meters[run.date] = (meters[run.date] ?? 0) + run.meters;
  return Object.fromEntries(
    Object.entries(meters).map(([date, total]) => {
      const miles = total / METERS_PER_MILE;
      return [date, [1 + [2, 4, 6].filter((from) => miles >= from).length, `${miles.toFixed(1)} mi`]];
    }),
  );
}

const buildDays = (days: BuildDay[]): Days =>
  Object.fromEntries(days.map(({ date, count, level }) => [date, [level, `${count} ${count === 1 ? "contribution" : "contributions"}`]]));
