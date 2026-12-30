import { fetchRuns, getToken } from "../lib/garmin.ts";

const key = process.env.GARMIN_API_KEY?.trim();
if (!key) {
  console.error("GARMIN_API_KEY is empty in .env.local");
  process.exit(1);
}
const runs = await fetchRuns(await getToken(key));
console.log(`Connected. Found ${runs.length} runs, the latest on ${runs[0]?.date ?? "no date"}.`);
