// Saves the real mountains seen from a spot, for a place in site/places:
//   node scripts/skyline.ts <latitude> <longitude> <bearing> <file> [nearest km] [farthest km]
// The heights come from the public Terrain Tiles on AWS (https://registry.opendata.aws/terrain-tiles/).
import { writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const ZOOM = 11; // about 60 m to a pixel
const SIDE = 256;
const COLUMNS = 116, ROWS = 64;
const SPREAD = 100; // degrees from the left edge to the right edge
const NEAR = Number(process.argv[6] ?? 2), FAR = Number(process.argv[7] ?? 24); // kilometers

const [latitude, longitude, bearing] = process.argv.slice(2, 5).map(Number);
const file = process.argv[5];
if (!file || [latitude, longitude, bearing].some(Number.isNaN)) throw new Error("Usage: skyline.ts <latitude> <longitude> <bearing> <file> [nearest km] [farthest km]");

/** Reads the pixels of an 8-bit RGB PNG. */
function pixels(png: Buffer) {
  const parts: Buffer[] = [];
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12)
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(parts));
  const line = SIDE * 3;
  if (raw.length !== (line + 1) * SIDE) throw new Error("Unexpected tile format");
  const out = new Uint8Array(line * SIDE);
  for (let y = 0; y < SIDE; y++) {
    const filter = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const left = x < 3 ? 0 : out[y * line + x - 3], up = y ? out[(y - 1) * line + x] : 0, corner = y && x >= 3 ? out[(y - 1) * line + x - 3] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [left, up, corner].map((value) => Math.abs(guess - value));
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      out[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter];
    }
  }
  return out;
}

const tiles = new Map<string, Promise<Uint8Array>>();
function tile(x: number, y: number) {
  const name = `${ZOOM}/${x}/${y}`;
  if (!tiles.has(name))
    tiles.set(name, fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${name}.png`).then(async (reply) => {
      if (!reply.ok) throw new Error(`Tile ${name}: ${reply.status}`);
      return pixels(Buffer.from(await reply.arrayBuffer()));
    }));
  return tiles.get(name)!;
}

async function height(lat: number, lon: number) {
  const scale = SIDE * 2 ** ZOOM, angle = (lat * Math.PI) / 180;
  const x = Math.floor(((lon + 180) / 360) * scale), y = Math.floor(((1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2) * scale);
  const data = await tile(Math.floor(x / SIDE), Math.floor(y / SIDE));
  const at = ((y % SIDE) * SIDE + (x % SIDE)) * 3;
  return data[at] * 256 + data[at + 1] + data[at + 2] / 256 - 32768;
}

const heights: number[] = [];
for (let row = 0; row < ROWS; row++) {
  const distance = NEAR * (FAR / NEAR) ** (row / (ROWS - 1));
  for (let column = 0; column < COLUMNS; column++) {
    const turn = ((bearing + SPREAD * (column / (COLUMNS - 1) - 0.5)) * Math.PI) / 180;
    const lat = latitude + (distance * Math.cos(turn)) / 111.2;
    const lon = longitude + (distance * Math.sin(turn)) / (111.2 * Math.cos((latitude * Math.PI) / 180));
    heights.push(Math.round(await height(lat, lon)));
  }
}
// Water is flat, so its height is the most common one. Heights are saved in meters above it, row by row, nearest first.
const seen = new Map<number, number>();
for (const value of heights) seen.set(value, (seen.get(value) ?? 0) + 1);
const water = [...seen].sort((a, b) => b[1] - a[1])[0][0];
const above = heights.map((value) => Math.max(0, value - water));
await writeFile(file, `${JSON.stringify({ columns: COLUMNS, rows: ROWS, spread: SPREAD, near: NEAR, far: FAR, heights: above })}\n`);
console.log(`Water at ${water} m, highest point ${Math.max(...above)} m above it`);
