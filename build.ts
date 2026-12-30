import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { getActivity } from "./lib/activity.ts";
import { page } from "./lib/page.ts";

const activity = await getActivity();
const html = page(activity, await readFile("site/style.css", "utf8"));
await mkdir("out", { recursive: true });
// Empty the folder rather than replace it, or the local server stops seeing it.
for (const old of await readdir("out")) await rm(`out/${old}`, { recursive: true });
await writeFile("out/index.html", html);
for (const file of ["main.js", "year.js", "schibsted-grotesk.woff2"]) await copyFile(`site/${file}`, `out/${file}`);
console.log(`Built ${activity.years.join(", ")}:`, activity.maps.map(({ name, days }) => `${name} ${Object.keys(days).length} days`).join(", "));
