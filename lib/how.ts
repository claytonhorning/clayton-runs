import { goalOf } from "../site/goals.js";
import type { Activity } from "./activity.ts";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** Stands in until there is a photo at site/watch.jpg. */
const drawnWatch = `<svg viewBox="0 0 200 200" role="img" aria-label="Drawing of a running watch">
<path d="M70 58 76 4h48l6 54M70 142l6 54h48l6-54" fill="#2b3444"/>
<path d="M44 78h-7m7 44h-7m119-22h7" stroke="#76849a" stroke-width="9" stroke-linecap="round"/>
<circle cx="100" cy="100" r="58" fill="#76849a"/><circle cx="100" cy="100" r="50" fill="#0c1524"/>
<path d="m62 122 24-40 14 24 9-13 29 29" fill="none" stroke="#6da2ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/** The latest month of contributions, drawn like the calendar on GitHub. */
function calendar({ today, maps }: Activity) {
  const { days } = maps[1];
  const month = today.slice(0, 7);
  const [year, number] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const name = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const cells = Array.from({ length }, (_, i) => `<i data-level="${days[`${month}-${String(i + 1).padStart(2, "0")}`]?.[0] ?? 0}"></i>`);
  return `<div class="calendar" role="img" aria-label="My GitHub contributions in ${name}">${"<b></b>".repeat(first)}${cells.join("")}</div>`;
}

/** The pop-up that tells how the site works and gives away the prompt to make another. Opens at `/#use`. */
export function how(activity: Activity, prompt: string, hasPhoto: boolean) {
  const goal = goalOf("");
  return `<dialog id="use" aria-labelledby="use-title">
<div class="sheet">
<div class="bar-top">
<h2 id="use-title">Use this for your site</h2>
<button type="button" class="close" aria-label="Close"><svg viewBox="0 0 24 24" width="1.375rem" height="1.375rem" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
</div>
<p>Paste this prompt into Claude Code or another coding agent. It starts from <a href="https://github.com/claytonhorning/clayton-runs">my code</a> and makes it yours.</p>
<pre tabindex="0" aria-label="The prompt">${escape(prompt.trim())}</pre>
<button type="button" class="take">Copy the prompt</button>
<div class="sources">
<div class="build">
<div class="picture">${calendar(activity)}</div>
<h3>GitHub builds the cabin</h3>
<p>${goal.days} days with a contribution finish it.</p>
</div>
<div class="run">
<div class="picture">${hasPhoto ? '<img src="/watch.jpg" alt="My Garmin watch" loading="lazy">' : drawnWatch}</div>
<h3>Garmin raises the mountains</h3>
<p>${goal.miles} miles of running bring them to full height.</p>
</div>
</div>
</div>
</dialog>`;
}
