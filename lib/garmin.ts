import { request } from "node:https";
import { hiddenArea, pathFromZip, type Point } from "./route.ts";

const HOST = "personal.connectapi.garmin.com";

/** What we keep about a run. No names, exact places, times of day or heart rate. */
export type Run = {
  id: number;
  date: string; // YYYY-MM-DD, local to where the run happened
  meters: number;
  seconds: number;
  hasRoute: boolean;
  /** Roughly where it started. Used to hide that area on every route; never sent to the page. */
  startArea: Point | null;
};

/** The parts of Garmin's SummarizedActivityDTO we read. */
export type GarminActivity = {
  activityId?: number;
  startTimeLocal?: string;
  distance?: number | null;
  duration?: number | null;
  hasPolyline?: boolean | null;
  startLatitude?: number | null;
  startLongitude?: number | null;
};

// node:https rather than fetch: Next.js can cache fetch responses, and a cached
// access token would outlive its 24 hours.
function call(method: "GET" | "POST", path: string, authorization: string) {
  return new Promise<Buffer>((resolve, reject) => {
    const req = request(
      { host: HOST, path, method, headers: { Authorization: authorization, "Content-Length": 0 }, timeout: 15_000 },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("error", reject);
        res.on("end", () => {
          if (res.statusCode === 200 || res.statusCode === 201) return resolve(Buffer.concat(chunks));
          // Leave the body out: it could echo credentials into the logs.
          reject(new Error(`Garmin answered ${res.statusCode} for ${method} ${path.split("?")[0]}`));
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("Garmin did not answer within 15 seconds")));
    req.on("error", reject);
    req.end();
  });
}

/** Garmin's docs don't show the token response, so accept the usual shapes. */
export function parseToken(body: string): string {
  let value: unknown = body.trim();
  try {
    value = JSON.parse(body);
  } catch {
    // A bare token is not JSON.
  }
  if (value && typeof value === "object") {
    const fields = value as Record<string, unknown>;
    value = fields.access_token ?? fields.accessToken ?? fields.token;
  }
  if (typeof value !== "string" || !/^[\w.~+/=-]+$/.test(value)) {
    throw new Error("Garmin's token response was not in a format this site understands");
  }
  return value;
}

export async function getToken(apiKey: string) {
  if (/^https?:/i.test(apiKey)) {
    throw new Error("GARMIN_API_KEY is a web address. Paste the key Garmin shows after you select Create.");
  }
  const body = await call(
    "POST",
    "/personalapitoken-service/personal-api/personal-api-key/token",
    `ApiKey ${apiKey}`,
  );
  return parseToken(body.toString("utf8"));
}

export function toRun(activity: GarminActivity): Run | null {
  const { activityId: id, startTimeLocal, distance, duration, startLatitude: lat, startLongitude: lon } = activity;
  if (!id || !startTimeLocal || !distance || !duration) return null;
  return {
    id,
    date: startTimeLocal.slice(0, 10),
    meters: distance,
    seconds: duration,
    hasRoute: activity.hasPolyline !== false,
    startArea: typeof lat === "number" && typeof lon === "number" ? hiddenArea([lon, lat]) : null,
  };
}

/** Newest first. */
export async function fetchRuns(token: string, limit: number): Promise<Run[]> {
  const body = await call(
    "GET",
    `/activitylist-service/activities/search/activities?activityType=running&limit=${limit}`,
    `Bearer ${token}`,
  );
  const activities: GarminActivity[] = JSON.parse(body.toString("utf8"));
  return activities.map(toRun).filter((run) => run !== null);
}

export async function fetchPath(token: string, id: number) {
  return pathFromZip(await call("GET", `/download-service/files/activity/${id}`, `Bearer ${token}`));
}
