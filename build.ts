import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { getActivity } from "./lib/activity.ts";
import { page } from "./lib/page.ts";

const { run, build } = await getActivity();
const html = page({
  maps: [{ name: "Run", days: run }, { name: "Build", days: build }],
  css: await readFile("site/style.css", "utf8"),
  js: await readFile("site/tooltip.js", "utf8"),
});
await rm("out", { recursive: true, force: true });
await mkdir("out");
await writeFile("out/index.html", html);
await copyFile("site/schibsted-grotesk.woff2", "out/schibsted-grotesk.woff2");
const active = (days: typeof run) => days.filter((day) => day.level).length;
console.log(`Built out/index.html: ${active(run)} days run, ${active(build)} days built.`);
