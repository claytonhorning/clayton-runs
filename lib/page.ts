import { drawYear } from "../site/year.js";
import type { Activity } from "./activity.ts";

export function page(activity: Activity, css: string) {
  const { years, today, maps } = activity;
  const sections = maps.map(
    (map) => `<section class="${map.name.toLowerCase()}" aria-labelledby="${map.name}">
<h2 id="${map.name}">${map.name}</h2>
<div class="scroller">${drawYear(years[0], map, today)}</div>
</section>`,
  );
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#edf2f8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c1524" media="(prefers-color-scheme: dark)">
<title>Clayton Horning</title>
<link rel="preload" href="/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="/year.js">
<style>${css}</style>
<script type="application/json" id="activity">${JSON.stringify({ today, maps })}</script>
<script type="module" src="/main.js"></script>
</head>
<body>
<main>
<select aria-label="Year" autocomplete="off">${years.map((year) => `<option>${year}</option>`).join("")}</select>
${sections.join("\n")}
</main>
<div class="tip" aria-hidden="true" hidden><strong></strong><span></span></div>
</body>
</html>
`;
}
