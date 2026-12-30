// Draws one year. The build uses it for the first year shown, the browser for the others.

const DAY = 86_400_000;
const format = (/** @type {number} */ time, /** @type {Intl.DateTimeFormatOptions} */ options) =>
  new Date(time).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

/**
 * @param {number} year
 * @param {{ empty: string, days: Record<string, [level: number, amount: string]> }} map
 * @param {string} today days after it are left out
 */
export function drawYear(year, { empty, days }, today) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const offset = new Date(start).getUTCDay(); // weeks start on Sunday
  const column = (/** @type {number} */ time) => Math.floor((offset + (time - start) / DAY) / 7) + 1;

  let months = "";
  for (let month = 0; month < 12; month++) {
    const first = Date.UTC(year, month, 1);
    months += `<span style="grid-column:${column(first)}">${format(first, { month: "short" })}</span>`;
  }

  let squares = "";
  for (let time = start; time < end; time += DAY) {
    const date = new Date(time).toISOString().slice(0, 10);
    if (date > today) break;
    const [level, amount] = days[date] ?? [0, empty];
    const label = `${amount}, ${format(time, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`;
    const place = time === start ? ` style="grid-row:${offset + 1}"` : "";
    squares += `<button data-level="${level}"${level ? "" : ' tabindex="-1"'}${place} aria-label="${label}"></button>\n`;
  }

  return `<div class="year" style="--weeks:${column(end - DAY)}">
<div class="months" aria-hidden="true">${months}</div>
<div class="days">
${squares}</div>
</div>`;
}
