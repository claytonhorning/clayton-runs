// Milford Sound, in New Zealand's Fiordland: an A-frame at the edge of the rainforest, looking northwest to Mitre Peak.
// scripts/skyline.ts made milford.json.
import { BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { add, box, cabin, colors, hash, matte, mix, noise, plants, rocks, smooth } from "../kit.js";
import { ground, inlandAt, lakeside, LOT, pane, sloped, stakes } from "./lakeside.js";
import skyline from "./milford.json" with { type: "json" };

const near = colors({ wet: "#4f5a58", sand: "#8d8f86", grass: "#7c9a4c", moss: "#5f8445", floor: "#3f6238" });
const far = colors({ forest: "#3c6149", deep: "#2b4d42", rock: "#6c7780", dark: "#525d68", snow: "#f5f9ff" });

/** A tall A-frame: the roof is the walls. Cedar in front, green iron on the sides, in 20 steps. */
function house() {
  const home = cabin({ ...LOT, lamp: [0, 2.6, 5], chimney: [1.5, 7.4, -1.2], fire: [-5.8, 5.4], tools: [[-7.2, 1.4], [6, 3.6], [-4.8, 4.2]] });
  const { step, glow } = home;
  const cedar = matte("#b8713d"), warm = matte("#a3602f"), pale = matte("#d8ab74"), iron = matte("#2f5f57"), seam = matte("#234a44"), black = matte("#2b2f33");
  const FLOOR = 0.9, HALF = 4.7, RIDGE = 7.6, BACK = -3.2, FRONT = 2.4;
  /** Half the width at a height. */
  const half = (y) => (HALF * (RIDGE - y)) / (RIDGE - FLOOR);

  // 1: stakes and string around the lot.
  step((p) => stakes(p, -HALF - 0.3, HALF + 0.3, BACK - 0.3, FRONT + 1.8));
  // 2: posts.
  step((p) => { for (let x = -HALF + 0.2; x <= HALF; x += 1.5) for (const z of [BACK + 0.2, -0.4, FRONT - 0.1, FRONT + 1.5]) box(p, 0.24, 1, 0.24, warm, x, 0.3, z); });
  // 3: floor and deck.
  step((p) => {
    box(p, HALF * 2, 0.16, FRONT - BACK, pale, 0, FLOOR - 0.08, (FRONT + BACK) / 2);
    for (let i = 0; i < 5; i++) box(p, HALF * 2, 0.12, 0.34, i % 2 ? warm : cedar, 0, FLOOR - 0.06, FRONT + 0.22 + i * 0.37);
  });
  // 4 to 8: a frame a day, from the back to the front. Their feet stay in sight beside the roof.
  for (let i = 0; i < 5; i++) step((p) => {
    const z = mix(BACK, FRONT, i / 4);
    for (const side of [-1, 1]) sloped(p, 0, RIDGE, side * (HALF + 0.05), FLOOR, z - 0.12, z + 0.12, 0.3, pale);
    box(p, half(4.5) * 2, 0.22, 0.2, pale, 0, 4.5, z);
    for (const side of [-1, 1]) box(p, 0.7, 0.36, 0.34, pale, side * (HALF + 0.6), FLOOR - 0.2, z);
  });
  // 9: the ridge, and rails along both sides.
  step((p) => {
    box(p, 0.3, 0.3, FRONT - BACK + 1.6, cedar, 0, RIDGE, (FRONT + BACK) / 2 + 0.3);
    for (const y of [1.6, 3, 4.4, 5.8]) for (const side of [-1, 1]) box(p, 0.16, 0.16, FRONT - BACK + 1.2, pale, side * (half(y) + 0.12), y, (FRONT + BACK) / 2 + 0.3);
  });
  // 10: back wall, and a tank for rainwater beside it.
  step((p) => {
    add(p, new CylinderGeometry(0.75, 0.75, 1.9, 12), iron, HALF + 1.7, 0.9, -1.6);
    add(p, new ConeGeometry(0.85, 0.35, 12), seam, HALF + 1.7, 2.02, -1.6);
    for (let y = FLOOR; y < RIDGE - 0.4; y += 0.42) box(p, half(y + 0.2) * 2, 0.4, 0.14, Math.round(y * 10) % 2 ? cedar : warm, 0, y + 0.2, BACK);
  });
  // 11 to 14: iron on each side, the lower half and then the upper.
  const sheet = (p, side, low, high) => {
    const out = 0.34, z1 = BACK - 0.5, z2 = FRONT + 0.9;
    sloped(p, side * (half(high) + out), high, side * (half(low) + out), low, z1, z2, 0.12, iron);
    for (let z = z1 + 0.2; z < z2; z += 0.55) sloped(p, side * (half(high) + out + 0.08), high + 0.03, side * (half(low) + out + 0.08), low + 0.03, z, z + 0.08, 0.08, seam);
  };
  for (const [low, high] of [[FLOOR - 0.35, 4.2], [4.2, RIDGE + 0.4]]) for (const side of [-1, 1]) step((p) => sheet(p, side, low, high));
  // 15: cedar across the lower front, with a gap for the door.
  step((p) => {
    for (let y = FLOOR; y < 3.3; y += 0.4) {
      const wide = half(y + 0.3) - 0.8, material = Math.round(y * 10) % 8 ? cedar : warm;
      for (const side of [-1, 1]) box(p, wide, 0.38, 0.14, material, side * (0.8 + wide / 2), y + 0.2, FRONT);
    }
    for (const side of [-1, 1]) sloped(p, 0, RIDGE + 0.2, side * (HALF + 0.3), FLOOR - 0.3, FRONT + 0.86, FRONT + 1, 0.42, cedar);
  });
  // 16: glass up to the peak.
  step((p) => {
    pane(p, glow, [[-half(3.4), 3.4], [half(3.4), 3.4], [0, RIDGE - 0.1]], FRONT);
    box(p, half(3.4) * 2, 0.2, 0.24, cedar, 0, 3.4, FRONT + 0.04);
    box(p, half(5) * 2, 0.14, 0.18, cedar, 0, 5, FRONT + 0.04);
    for (const x of [-1.2, 0, 1.2]) box(p, 0.14, RIDGE - 3.5 - Math.abs(x) * 1.43, 0.18, cedar, x, (RIDGE + 3.3 - Math.abs(x) * 1.43) / 2, FRONT + 0.05);
  });
  // 17: a pair of glass doors.
  step((p) => { for (const x of [-0.4, 0.4]) {
    box(p, 0.78, 2.4, 0.12, black, x, FLOOR + 1.22, FRONT + 0.02);
    box(p, 0.58, 2.1, 0.14, glow, x, FLOOR + 1.24, FRONT + 0.03, false);
  } });
  // 18: steps and railings.
  step((p) => {
    for (let i = 0; i < 3; i++) box(p, 2, 0.12, 0.42, cedar, 0, 0.66 - i * 0.24, FRONT + 2.15 + i * 0.4);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(p, 0.12, 0.95, 0.12, warm, side * mix(1.2, HALF - 0.1, i / 3), FLOOR + 0.45, FRONT + 1.8);
      for (const y of [0.5, 0.92]) box(p, HALF - 1.3, 0.09, 0.09, cedar, side * (HALF + 1.1) / 2, FLOOR + y, FRONT + 1.8);
    }
  });
  // 19: stovepipe.
  step((p) => {
    add(p, new CylinderGeometry(0.24, 0.24, 2.4, 8), black, 1.5, 6.1, -1.2);
    add(p, new ConeGeometry(0.42, 0.3, 8), black, 1.5, 7.4, -1.2);
  });
  // 20: move in.
  step((p) => { for (const x of [-1.15, 1.15]) box(p, 0.2, 0.32, 0.2, glow, x, 2.75, FRONT + 0.2, false); });
  return home;
}

/** The crown of a tree fern: fronds that arch out and droop. */
function crown(fronds, long, drop) {
  const parts = [];
  for (let i = 0; i < fronds; i++) {
    const turn = (i / fronds) * Math.PI * 2 + (i % 2) * 0.15, points = [];
    const at = (out, across, up) => [Math.cos(turn) * out - Math.sin(turn) * across, up, Math.sin(turn) * out + Math.cos(turn) * across];
    const spine = [[0, 0.05, 0], [long * 0.4, 0.26, 0.35], [long * 0.75, 0.2, 0.2], [long, 0.02, -drop]];
    for (let j = 0; j < 3; j++) {
      const [a, wa, ya] = spine[j], [b, wb, yb] = spine[j + 1];
      const [l1, r1, l2, r2] = [at(a, wa, ya), at(a, -wa, ya), at(b, wb, yb), at(b, -wb, yb)];
      // Both sides, so it shows from below too.
      points.push(...l1, ...l2, ...r1, ...r1, ...l2, ...r2, ...l1, ...r1, ...l2, ...r1, ...r2, ...l2);
    }
    parts.push(new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(points), 3)));
  }
  const all = mergeGeometries(parts);
  all.computeVertexNormals();
  return all;
}

function rainforest() {
  const beeches = [], ferns = [], flax = [], placed = [];
  for (let i = 0; placed.length < 190 && i < 6000; i++) {
    const x = (hash(i, 21) - 0.5) * 104, z = mix(-16.5, 3, hash(i, 22));
    const inland = inlandAt(x, z), side = Math.abs(x - 1.6);
    if (inland < 1.6 || side < 9.5 || (x < 0 && x > -13 && z < -8) || (z > -4 && side < 14)) continue;
    if (placed.some((spot) => Math.hypot(spot.x - x, spot.z - z) < 1.6)) continue;
    const spot = { x, z, size: 0.9 + hash(i, 23) * 0.8, turn: hash(i, 24) * 6 };
    placed.push(spot);
    (i % 3 ? beeches : ferns).push(spot);
  }
  for (const [x, z, size] of [[-9.6, -4.6, 1.15], [-11.4, -6.4, 1.45], [11.6, -5, 1.3], [13.4, -3.2, 1], [9.8, -11.6, 1.6]]) ferns.push({ x, z, size, turn: x });
  for (let i = 0; flax.length < 60 && i < 1500; i++) {
    const x = (hash(i, 31) - 0.5) * 44, z = mix(-6, 5, hash(i, 32));
    if (inlandAt(x, z) < 1.4 || Math.abs(x - 1.6) < 7.4 || noise(x * 0.3 + 9, z * 0.4) < 0.52) continue;
    flax.push({ x, z, size: 0.6 + hash(i, 33) * 0.6, turn: i });
  }
  const ball = (size) => new IcosahedronGeometry(size, 1).scale(1, 0.8, 1);
  const blades = mergeGeometries(Array.from({ length: 9 }, (_, i) => new ConeGeometry(0.08, 1.5, 3).translate(0, 0.75, 0).rotateZ(0.25 + 0.35 * hash(i, 3)).rotateY(i * 0.7)));
  return [
    plants(beeches, [
      [new CylinderGeometry(0.14, 0.22, 2, 5), "#5d5044", 0.9],
      [ball(1.2), "#2f5a3c", 2.3],
      [ball(1).translate(0.5, 0, 0.2), "#3b6a43", 3.1],
      [ball(0.75).translate(-0.3, 0, 0.1), "#4b7b4a", 3.8],
    ], ground),
    plants(ferns, [
      [new CylinderGeometry(0.13, 0.2, 2.6, 6), "#4e3b2e", 1.2],
      [crown(11, 1.9, 0.55), "#5f9a4b", 2.45],
      [crown(7, 1.2, -0.25), "#7db35c", 2.55],
    ], ground),
    plants(flax, [[blades, "#7f9e52", 0]], ground),
  ];
}

const DAY = {
  sky: ["#7fa9c9", "#e3ecee"], hemi: ["#dbe8ee", "#8f9f80", 1.95], sun: ["#fff2dc", 2.2], glow: 0, lamp: 0, stars: 0, cloud: ["#aebbc2", 0.8],
};
const NIGHT = {
  sky: ["#050b13", "#142a36"], hemi: ["#5a86a0", "#16241f", 0.75], sun: ["#9dc3e0", 0.75], glow: 1.5, lamp: 42, stars: 0.9, cloud: ["#0a1218", 0.4],
};

export default () =>
  lakeside({
    DAY, NIGHT,
    mountains: {
      skyline, turn: -12, stretch: 1.3,
      paint(face, meters, upright, jitter) {
        if (meters > 1450 && upright > 0.25) face.copy(far.snow);
        else if (meters < 900) face.lerpColors(far.forest, far.deep, jitter);
        else face.lerpColors(far.rock, far.dark, jitter);
      },
    },
    land(face, inland, x, jitter) {
      if (inland < 0.5) face.copy(near.wet);
      else if (inland < 2 + jitter * 0.8) face.lerpColors(near.sand, near.wet, jitter * 0.5);
      else face.lerpColors(near.grass, near.moss, jitter).lerp(near.floor, smooth(9, 20, Math.abs(x)) * 0.8);
    },
    water: ["#5b9a97", "#174a58"],
    house: house(),
    plants: [...rainforest(), rocks([[-9, 5.4, 0.8], [-7.8, 5.9, 0.45], [10, 5.6, 0.9], [-16, -1, 1.1]], ground, "#6f7a76")],
    // The last four are mist, lying low against the mountains.
    clouds: [[-70, 28, 0.8], [10, 29, 0.6], [80, 27, 0.7], [-52, 13, 0.9, -70], [-12, 17, 0.6, -80], [30, 10, 0.8, -70], [70, 14, 1, -70]],
  });
