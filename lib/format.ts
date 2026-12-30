const METERS_PER_MILE = 1609.344;

export const miles = (meters: number) => (meters / METERS_PER_MILE).toFixed(1);

export function duration(seconds: number) {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export const pace = (seconds: number, meters: number) => duration(seconds / (meters / METERS_PER_MILE));

export const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
