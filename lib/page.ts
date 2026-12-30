import type { Day } from "./activity.ts";

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
const fullDate = (date: string) => format(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export type Map = { name: string; days: Day[] };

export function page({ maps, css, js }: { maps: Map[]; css: string; js: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#edf2f8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c1524" media="(prefers-color-scheme: dark)">
<title>Clayton Horning</title>
<link rel="preload" href="/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
</head>
<body>
<main>
${maps.map(section).join("\n")}
</main>
<div class="tip" aria-hidden="true" hidden><strong></strong><span></span></div>
<script type="module">${js}</script>
</body>
</html>
`;
}

/** Days run down each week's column, so they must start on a Sunday. */
function section({ name, days }: Map) {
  // A month is named above the first week that starts in it. The oldest, partial month is left unnamed.
  const months = days.flatMap(({ date }, i) =>
    i >= 7 && i % 7 === 0 && date.slice(0, 7) !== days[i - 7].date.slice(0, 7)
      ? [`<span style="grid-column:${i / 7 + 1}">${format(date, { month: "short" })}</span>`]
      : [],
  );
  const squares = days.map(
    ({ date, level, amount }) =>
      `<button data-level="${level}"${level ? "" : ' tabindex="-1"'} aria-label="${amount}, ${fullDate(date)}"></button>`,
  );
  return `<section class="${name.toLowerCase()}" aria-labelledby="${name}">
<h2 id="${name}">${name}</h2>
<div class="scroller"><div class="year" style="--weeks:${Math.ceil(days.length / 7)}">
<div class="months" aria-hidden="true">${months.join("")}</div>
<div class="days">
${squares.join("\n")}
</div>
</div></div>
</section>`;
}
