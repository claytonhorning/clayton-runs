// The days of one month and what happened on each.

/**
 * @typedef {{ days: Record<string, [level: number, amount: string]> }} Map
 * @param {string} month like "2027-01"
 * @param {Map} run
 * @param {Map} build
 * @param {string} today days after it are still to come
 */
export function daysOf(month, run, build, today) {
  const [year, number] = month.split("-").map(Number);
  return Array.from({ length: new Date(Date.UTC(year, number, 0)).getUTCDate() }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`;
    const past = date <= today;
    return {
      past,
      run: run.days[date]?.[1] ?? "",
      build: build.days[date]?.[1] ?? "",
      levels: { run: run.days[date]?.[0] ?? 0, build: build.days[date]?.[0] ?? 0 },
      name: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }),
    };
  });
}

/** Every month from one to another, oldest first. */
export function monthsOf(/** @type {string} */ from, /** @type {string} */ to) {
  const months = [];
  for (let [year, number] = from.split("-").map(Number); ; number++) {
    if (number > 12) [year, number] = [year + 1, 1];
    const month = `${year}-${String(number).padStart(2, "0")}`;
    if (month > to) return months;
    months.push(month);
  }
}
