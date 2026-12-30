import { unstable_cache } from "next/cache";
import { fetchPath, fetchRuns, getToken, type Run } from "./garmin.ts";
import { hide, type Route, type TrimmedPath } from "./route.ts";
import { sampleRuns } from "./sample.ts";

const LOOKED_AT = 99; // to learn which places to hide
const SHOWN = 30; // each run's route is a separate download the first time

export type MappedRun = Omit<Run, "hasRoute" | "startArea"> & { route: Route };
export type RunLog = { sample: boolean; runs: MappedRun[] };

export async function getRunLog(): Promise<RunLog> {
  try {
    const key = process.env.GARMIN_API_KEY?.trim();
    if (!key) throw new Error("GARMIN_API_KEY is empty");
    const token = await getToken(key);
    return { sample: false, runs: await addRoutes(token, await fetchRuns(token, LOOKED_AT)) };
  } catch (error) {
    // Stop the build, so the published site keeps its last good version and
    // never shows invented runs.
    if (process.env.NODE_ENV !== "development") throw error;
    console.error("Could not load runs from Garmin:", error);
    return { sample: true, runs: sampleRuns() };
  }
}

/** One at a time to stay gentle on Garmin. A route that fails is retried on the next build. */
async function addRoutes(token: string, recent: Run[]): Promise<MappedRun[]> {
  const runs = recent.slice(0, SHOWN);
  const paths = new Map<number, TrimmedPath>();
  for (const run of runs) {
    if (!run.hasRoute) continue;
    // A finished run never changes, so its path is kept for good. Only the
    // trimmed version is stored. Change the "v2" if the trimming changes.
    const load = unstable_cache(() => fetchPath(token, run.id), ["path", "v2", String(run.id)], { revalidate: false });
    try {
      paths.set(run.id, await load());
    } catch (error) {
      console.error(`No route for run ${run.id}:`, error);
    }
  }
  // A run can pass a place where another one started, so hide them all everywhere.
  const areas = [
    ...recent.flatMap((run) => (run.startArea ? [run.startArea] : [])),
    ...[...paths.values()].flatMap((path) => path.areas),
  ];
  return runs.map(({ id, date, meters, seconds }) => ({
    id,
    date,
    meters,
    seconds,
    route: hide(paths.get(id)?.route ?? [], areas),
  }));
}
