import { fetchPath, fetchRuns, getToken } from "../lib/garmin.ts";

const key = process.env.GARMIN_API_KEY?.trim();
if (!key) {
  console.error("GARMIN_API_KEY is empty in .env.local");
  process.exit(1);
}
const token = await getToken(key);
const runs = await fetchRuns(token, 30);
console.log(`Connected. Found ${runs.length} recent runs.`);
const run = runs.find((run) => run.hasRoute);
if (run) {
  const { route } = await fetchPath(token, run.id);
  console.log(`Read the route from ${run.date}: ${route.flat().length} points left after hiding the start and end.`);
}
