// Takes the picture X and others show for a shared link: one for every month so far, from the pages in `out`.
// GitHub's runners and most computers have Chrome. CHROME_PATH points to it anywhere else.
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, stat } from "node:fs/promises";
import { extname } from "node:path";
import puppeteer from "puppeteer-core";

const SITE = "http://localhost"; // never reached: every request is answered from `out`
const TYPES: Record<string, string> = {
  ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".woff2": "font/woff2",
};
const css = await readFile("site/card.css", "utf8");
const months = (await readdir("out")).filter((file) => /^\d{4}-\d{2}\.html$/.test(file)).map((file) => file.slice(0, 7));
const executablePath = [
  process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((path) => path && existsSync(path));
if (!executablePath) throw new Error("Chrome was not found. Set CHROME_PATH to take the share pictures.");

await mkdir("out/share", { recursive: true });
// Runners have no graphics card, so Chrome draws the scene in software. That also keeps the pictures the same everywhere.
const browser = await puppeteer.launch({ executablePath, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const month of months) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 630 });
    // Without motion, the scene is finished as soon as it shows.
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: "light" }]);
    await page.setRequestInterception(true);
    page.on("request", async (request) => {
      const path = new URL(request.url()).pathname, file = `out${path}${extname(path) ? "" : ".html"}`;
      const body = await readFile(file).catch(() => null);
      await request.respond(body ? { body, contentType: TYPES[extname(file)] } : { status: 404 });
    });
    // The look goes in with the page, so the scene leaves room for the bigger words.
    await page.evaluateOnNewDocument((css) => {
      addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: css })));
    }, css);
    await page.goto(`${SITE}/${month}`);
    await page.waitForSelector("body.ready", { timeout: 60_000 }); // never comes when the scene can't start, which stops the deploy
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    // A post keeps its picture, so it says the day it was taken, or that the month is over.
    await page.evaluate((month) => {
      const { today } = JSON.parse(document.querySelector("#activity")!.textContent!);
      const [year, number] = month.split("-").map(Number), when = document.querySelector<HTMLElement>(".when")!;
      when.hidden = false;
      when.textContent = today.startsWith(month) ? `Day ${Number(today.slice(8))} of ${new Date(year, number, 0).getDate()}` : "Recap";
    }, month);
    const path = `out/share/${month}.jpg` as const;
    await page.screenshot({ path, type: "jpeg", quality: 88 });
    console.log(`Share picture: ${path}, ${Math.round((await stat(path)).size / 1024)} KB`);
    await page.close();
  }
} finally {
  await browser.close();
}
