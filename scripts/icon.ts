// Draws the site's icon from the face in clouds. Run it again after changing `site/face.js`:
//   node scripts/icon.ts
// It saves `site/icon.svg` for browser tabs and `site/icon.png` for phone home screens. The PNG needs Chrome.
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import puppeteer from "puppeteer-core";
import { FACE, LOW } from "../site/face.js";
import { hash } from "../site/kit.js";

const SIDE = 47; // how much of the sky shows: the face is 45 tall, so its cloud runs off the top and bottom
const SKY = "#6fb0ea";
const DARK = [0x24, 0x4a, 0x86]; // darker than in the scene, or the face disappears in a small tab

const wide = Math.max(...FACE.map((row) => row.length)), tall = FACE.length * LOW;
const short = (value: number) => String(Math.round(value * 10) / 10);
const filled = (column: number, row: number) => (FACE[row]?.[column] ?? " ") !== " ";
const tones: string[] = Array(10).fill("");
let fluff = "";
FACE.forEach((row, j) => [...row].forEach((tone, i) => {
  if (tone === " ") return;
  const x = i + (j % 2) / 2 - wide / 2 + 0.25, y = (j + 0.5) * LOW - tall / 2;
  tones[Number(tone)] += `M${short(x)} ${short(y)}h0`; // a dot, from the round ends of a line with no length
  const edge = !filled(i - 1, j) || !filled(i + 1, j) || !filled(i, j - 1) || !filled(i, j + 1);
  if (edge && hash(i, j) < 0.62) fluff += `<circle cx="${short(x * 1.06)}" cy="${short(y * 1.05)}" r="${short(1.7 + 1.1 * hash(j, i))}"/>`;
}));
const color = (tone: number) => `#${DARK.map((dark) => Math.round(dark + ((255 - dark) * tone) / 9).toString(16).padStart(2, "0")).join("")}`;
const dots = tones.map((path, tone) => path && `<path stroke="${color(tone)}" d="${path}"/>`).join("");

/** The icon. Phones round the corners themselves, so theirs is square. */
const icon = (corner: number) => {
  const box = `x="${-SIDE / 2}" y="${-SIDE / 2}" width="${SIDE}" height="${SIDE}" rx="${corner}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-SIDE / 2} ${-SIDE / 2} ${SIDE} ${SIDE}"><clipPath id="c"><rect ${box}/></clipPath><g clip-path="url(#c)"><rect ${box} fill="${SKY}"/><g fill="#fff">${fluff}</g><g fill="none" stroke-width="1.6" stroke-linecap="round">${dots}</g></g></svg>\n`;
};
await writeFile("site/icon.svg", icon(10));

const executablePath = [
  process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((path) => path && existsSync(path));
if (!executablePath) throw new Error("Chrome was not found. Set CHROME_PATH to make site/icon.png.");
const browser = await puppeteer.launch({ executablePath });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 180, height: 180 });
  await page.setContent(`<style>body { margin: 0 } svg { display: block }</style>${icon(0)}`);
  await page.screenshot({ path: "site/icon.png" });
} finally {
  await browser.close();
}
