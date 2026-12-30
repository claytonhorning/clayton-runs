import type { Activity } from "./activity.ts";
import { ABOUT, about, NAME, profile, SITE } from "./about.ts";
import { EMAIL, icons } from "./links.ts";
import { goalOf } from "../site/goals.js";
import { daysOf } from "../site/month.js";

/** How far a part of the scene has come, with a heatmap of the days behind it. */
const meter = (kind: string, name: string, how: string, icon: string) => `<section class="meter" data-kind="${kind}">
<div class="total">
<svg viewBox="0 0 24 24" width="1.625rem" height="1.625rem" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>
<h3>${name}</h3>
<span class="count"></span>
<span class="bar"><i></i></span>
</div>
<p>${how}</p>
<div class="days" role="group" aria-label="${name}, day by day"></div>
</section>`;

/** What X and other apps show when someone shares the link. */
const SHARED = "My GitHub days build the cabin. My runs raise the mountains. It starts over every month.";

/** How a month is going, in words: "December 2026: 16/20 days built, 8/20 miles run". */
export function progress({ today, maps: [run, build] }: Activity, month: string) {
  const days = daysOf(month, run, build, today), goal = goalOf(month);
  const miles = days.reduce((sum, day) => sum + (parseFloat(day.run) || 0), 0);
  const name = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return `${name}: ${days.filter((day) => day.build).length}/${goal.days} days built, ${Number(miles.toFixed(1))}/${goal.miles} miles run`;
}

/** The page. With a `month`, it opens there and has its own address, so each month can be shared. */
export function page(activity: Activity, css: string, how: string, month?: string) {
  const shown = month ?? activity.today.slice(0, 7), url = `${SITE}/${month ?? ""}`, words = progress(activity, shown);
  const title = month ? `${words.split(":")[0]} | ${NAME}` : `${NAME} | Product Manager in AI, Chicago`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#6fb0ea" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#060b16" media="(prefers-color-scheme: dark)">
<title>${title}</title>
<meta name="description" content="${month ? `${words} by ${NAME}, a product manager in Chicago. ${SHARED}` : ABOUT}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="Clayton Horning, ${words}">
<meta property="og:description" content="${SHARED}">
<meta property="og:image" content="${SITE}/share/${shown}.jpg?${activity.today}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A log cabin and mountains, with Clayton Horning written in clouds. ${words}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:creator" content="@claytonhorning">
<link rel="preload" href="/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
${month ? "" : `<script type="application/ld+json">${profile}</script>\n`}<script type="application/json" id="activity">${JSON.stringify(activity)}</script>
<script>try { document.documentElement.style.colorScheme = localStorage.getItem("theme") ?? "" } catch {}</script>
<script type="module" src="/main.js"></script>
<link rel="modulepreload" href="/scene.js">
</head>
<body>
<header>
<div class="month">
<nav aria-label="Month">
<button type="button" aria-label="Earlier month">‹</button>
<button type="button" aria-label="Later month">›</button>
</nav>
<div>
<h2></h2>
<p class="when"></p>
<p class="place"></p>
</div>
</div>
<div class="links">
${icons}
<a class="me" href="#about" aria-haspopup="dialog">About me</a>
<a class="use" href="#use" aria-haspopup="dialog">Use this for your site</a>
</div>
</header>
<main>
<h1>Clayton Horning</h1>
<canvas aria-hidden="true"></canvas>
<button type="button" class="orb"></button>
</main>
<footer>
${meter("build", "Cabin", "Each day on GitHub adds a piece.", '<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5.5h4V20"/>')}
<form class="message">
<div class="top">
<h3>Say hi <span class="wave" aria-hidden="true">👋</span></h3>
<button type="button" class="copy" aria-label="Copy my email address" title="Copy">
<span>${EMAIL}</span>
<svg viewBox="0 0 24 24" width="1.125rem" height="1.125rem" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="off"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V4h11v1"/></g><path class="on" d="m5 12.5 5 5L20 7"/></svg>
</button>
</div>
<p role="status">I’m a product manager in Chicago, working with AI<span> products</span>.<span> If you’re building something nearby or running around, let’s connect.</span></p>
<div class="who">
<input name="name" autocomplete="name" maxlength="80" required placeholder="Name" aria-label="Your name">
<input name="email" type="email" autocomplete="email" maxlength="254" required placeholder="Email" aria-label="Your email">
<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
</div>
<div class="write">
<textarea name="message" rows="1" maxlength="1500" required placeholder="Write me a message" aria-label="Write me a message" enterkeyhint="send"></textarea>
<button aria-label="Send"><svg viewBox="0 0 24 24" width="1.25rem" height="1.25rem" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
</div>
</form>
${meter("run", "Mountains", "Every mile run raises the mountains.", '<path d="m2 20 7.5-14 4.5 8 2.5-4L22 20zM7 10.8l2.4 1.7 2.3-2"/>')}
</footer>
${about}
${how}
<div class="tip" aria-hidden="true" hidden><strong></strong><span></span></div>
</body>
</html>
`;
}
