import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { build } from "esbuild";
import { getActivity } from "./lib/activity.ts";
import { addSample } from "./lib/sample.ts";
import { robots, sitemap } from "./lib/about.ts";
import { how } from "./lib/how.ts";
import { page } from "./lib/page.ts";
import { monthsOf } from "./site/month.js";
import { START } from "./site/places.js";

// `npm run sample` fills January 2027 with made-up days, to see that place finished.
const activity = process.env.SAMPLE ? addSample(await getActivity(), process.env.SAMPLE) : await getActivity();
const hasPhoto = existsSync("site/watch.jpg");
const css = await readFile("site/style.css", "utf8") + await readFile("site/how.css", "utf8");
const use = how(activity, await readFile("site/prompt.md", "utf8"), hasPhoto);
await mkdir("out", { recursive: true });
// Empty the folder rather than replace it, or the local server stops seeing it.
for (const old of await readdir("out")) await rm(`out/${old}`, { recursive: true });
await writeFile("out/index.html", page(activity, css, use));
// Every month so far has its own address, like /2026-12, with its own share picture.
const months = monthsOf(START, activity.today.slice(0, 7));
for (const month of months) await writeFile(`out/${month}.html`, page(activity, css, use, month));
await writeFile("out/robots.txt", robots);
await writeFile("out/sitemap.xml", sitemap(months, activity.today));
if (hasPhoto) await copyFile("site/watch.jpg", "out/watch.jpg");
for (const file of ["schibsted-grotesk.woff2", "icon.svg", "icon.png"]) await copyFile(`site/${file}`, `out/${file}`);
await build({
  entryPoints: ["site/main.js", "site/scene.js"], outdir: "out", bundle: true, minify: true, format: "esm", external: ["./scene.js"],
});
console.log("Built:", activity.maps.map(({ name, days }) => `${name} ${Object.keys(days).length} days`).join(", "));
await import("./scripts/share.ts");
