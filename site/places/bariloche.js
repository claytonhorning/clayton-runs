// Bariloche, in Argentina's Lake District: a log cabin by Lake Nahuel Huapi, looking southwest to Cerro López.
// scripts/skyline.ts made bariloche.json.
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from "three";
import { add, box, cabin, colors, hash, matte, mix, noise, plants, smooth } from "../kit.js";
import { ground, inlandAt, lakeside, LOT, pane, sloped, stakes } from "./lakeside.js";
import skyline from "./bariloche.json" with { type: "json" };

const near = colors({ wet: "#8f8f86", pebble: "#bdb8a8", lawn: "#86ad58", grass: "#6d9850", floor: "#54783f" });
const far = colors({ rock: "#8a8f9b", dark: "#6f7686", forest: "#4c7350", deep: "#3a5f49", snow: "#f8fbff" });

/**
 * A low, wide log cabin on a stone base, with a glass gable and a smaller gable in front, in 20 steps.
 * Both roofs share one slope; `under(x)` is the height of the main one.
 */
function house() {
  const home = cabin({ ...LOT, lamp: [-1.4, 3.1, 4.6], chimney: [0.3, 6, -0.6], fire: [-5.6, 6], tools: [[-6.6, 1.6], [7, 3.2], [-4.6, 4.2]] });
  const { step, glow } = home;
  const log = matte("#b9652f"), dark = matte("#9c5226"), timber = matte("#c97a3c"), pale = matte("#dcae78"), roof = matte("#4b525d");
  const stone = matte("#8e8d88"), black = matte("#2a2d33");
  const SLOPE = 0.6, RIDGE = 5, LEFT = -4.3, RIGHT = 5.2, FRONT = 2.3, BACK = -2.6, BAY = 3.6, BAY_LEFT = 0.3, BAY_TOP = 2.3;
  const under = (x) => RIDGE - SLOPE * Math.abs(x);
  const reach = (y) => (RIDGE - 0.12 - y) / SLOPE;

  /** A log along x between two ends, or along z when `z2` is given. */
  const logAlong = (p, from, to, y, z, z2) => {
    const length = z2 === undefined ? to - from : z2 - z;
    if (length < 0.2) return;
    const shape = new CylinderGeometry(0.2, 0.2, length, 6);
    if (z2 === undefined) add(p, shape.rotateZ(Math.PI / 2), Math.round(y * 10) % 2 ? log : dark, (from + to) / 2, y, z);
    else add(p, shape.rotateX(Math.PI / 2), Math.round(y * 10) % 2 ? log : dark, from, y, (z + z2) / 2);
  };
  // 1: stakes and string around the lot.
  step((p) => stakes(p, LEFT - 0.3, RIGHT + 0.3, BACK - 0.3, BAY + 0.3));
  // 2: stone base.
  step((p) => {
    box(p, RIGHT - LEFT + 0.3, 0.9, FRONT - BACK + 0.3, stone, (LEFT + RIGHT) / 2, 0.2, (FRONT + BACK) / 2);
    box(p, RIGHT - BAY_LEFT + 0.3, 0.9, 1.5, stone, (BAY_LEFT + RIGHT) / 2, 0.2, BAY - 0.6);
    for (let i = 0; i < 26; i++) {
      const bay = i % 2, x = bay ? mix(BAY_LEFT, RIGHT, hash(i, 40)) : mix(LEFT, BAY_LEFT, hash(i, 41));
      add(p, new IcosahedronGeometry(0.2 + hash(i, 42) * 0.12, 0), matte(["#a3a19b", "#7d7d7b", "#98938a"][i % 3]), x, 0.1 + hash(i, 43) * 0.45, (bay ? BAY : FRONT) + 0.13);
    }
  });
  // 3: floor and porch.
  step((p) => {
    box(p, RIGHT - LEFT, 0.12, FRONT - BACK, pale, (LEFT + RIGHT) / 2, 0.7, (FRONT + BACK) / 2);
    box(p, RIGHT - BAY_LEFT, 0.12, BAY - FRONT, pale, (BAY_LEFT + RIGHT) / 2, 0.7, (FRONT + BAY) / 2);
    box(p, 3, 0.14, 1.3, dark, -1.4, 0.68, FRONT + 0.8);
    for (const x of [-2.75, -0.05]) box(p, 0.2, 0.8, 0.2, timber, x, 0.3, FRONT + 1.3);
  });
  // 4 to 8: a course of logs a day, with a gap for the door.
  for (let i = 0; i < 5; i++) {
    step((p) => {
      const y = 0.92 + i * 0.36, right = Math.min(RIGHT, reach(y));
      logAlong(p, LEFT, right, y, BACK);
      logAlong(p, LEFT, -1.95, y, FRONT);
      logAlong(p, -0.85, BAY_LEFT, y, FRONT);
      if (y < under(LEFT)) logAlong(p, LEFT, 0, y, BACK, FRONT);
      if (y < under(RIGHT) - 0.1) logAlong(p, RIGHT, 0, y, BACK, BAY);
      if (y < under(RIGHT) - 0.1) {
        logAlong(p, BAY_LEFT, RIGHT, y, BAY);
        logAlong(p, BAY_LEFT, 0, y, FRONT, BAY);
      }
    });
  }
  // 9: posts and beams.
  step((p) => {
    for (const x of [LEFT, -1.95, -0.85, 0]) box(p, 0.26, under(x) - 0.75, 0.3, timber, x, (under(x) + 0.7) / 2, FRONT + 0.06);
    for (const x of [BAY_LEFT, BAY_TOP, 4, RIGHT]) {
      const top = x < BAY_TOP ? under(BAY_TOP) - SLOPE * (BAY_TOP - x) : under(x);
      box(p, 0.26, top - 0.75, 0.3, timber, x, (top + 0.7) / 2, BAY + 0.06);
    }
    box(p, 0.28, 0.3, FRONT - BACK + 1.3, timber, 0, RIDGE - 0.1, (FRONT + BACK) / 2 + 0.1);
    box(p, 0.24, 0.26, BAY - FRONT + 0.6, timber, BAY_TOP, under(BAY_TOP) - 0.12, (FRONT + BAY) / 2 + 0.3);
  });
  // 10: logs up to the peak, at the front left and all along the back.
  step((p) => {
    for (let y = 2.72; y < RIDGE - 0.3; y += 0.36) {
      logAlong(p, -reach(y), 0, y, FRONT);
      logAlong(p, -reach(y), reach(y), y, BACK);
    }
  });
  // 11: rafters, with ends that show past the roof.
  step((p) => {
    for (let z = BACK - 0.4; z < FRONT + 0.7; z += 0.95) {
      sloped(p, 0, RIDGE + 0.05, -5.5, under(5.5) + 0.05, z, z + 0.2, 0.2, pale);
      sloped(p, 0, RIDGE + 0.05, 6.55, under(6.55) + 0.05, z, z + 0.2, 0.2, pale);
    }
  });
  // 12 and 13: one side of the roof a day. Raised seams stand in for the corrugated metal.
  const seams = (p, x1, x2, z1, z2) => {
    sloped(p, x1, under(x1) + 0.2, x2, under(x2) + 0.2, z1, z2, 0.14, roof);
    for (let z = z1 + 0.3; z < z2; z += 0.6) sloped(p, x1, under(x1) + 0.29, x2, under(x2) + 0.29, z, z + 0.08, 0.06, black);
  };
  step((p) => seams(p, 0, -5, BACK - 0.6, FRONT + 0.9));
  step((p) => {
    seams(p, 0, 6, BACK - 0.6, FRONT + 0.9);
    seams(p, BAY_TOP, 6, FRONT + 0.9, BAY + 0.8);
  });
  // 14: the small front roof, and the boards along every edge.
  step((p) => {
    const top = under(BAY_TOP), low = top - SLOPE * (BAY_TOP + 0.4);
    sloped(p, BAY_TOP, top + 0.2, -0.4, low + 0.2, FRONT, BAY + 0.8, 0.14, roof);
    const edge = (x1, y1, x2, y2, z) => sloped(p, x1, y1 + 0.1, x2, y2 + 0.1, z, z + 0.14, 0.36, timber);
    edge(0, RIDGE, -5.05, under(5.05), FRONT + 0.88);
    edge(0, RIDGE, BAY_TOP, top, FRONT + 0.88);
    edge(BAY_TOP, top, -0.45, low - 0.03, BAY + 0.78);
    edge(BAY_TOP, top, 6.05, under(6.05), BAY + 0.78);
  });
  // 15: glass in both gables.
  step((p) => {
    const top = under(BAY_TOP);
    pane(p, glow, [[BAY_LEFT, 1.8], [RIGHT, 1.8], [RIGHT, under(RIGHT)], [BAY_TOP, top], [BAY_LEFT, top - SLOPE * (BAY_TOP - BAY_LEFT)]], BAY);
    box(p, RIGHT - BAY_LEFT, 0.16, 0.24, timber, (BAY_LEFT + RIGHT) / 2, 1.8, BAY + 0.04);
    pane(p, glow, [[0.1, 2.4], [0.1, RIDGE - 0.1], [BAY_TOP, top]], FRONT);
    box(p, 0.14, 1.4, 0.14, timber, 1.1, 3.7, FRONT + 0.06);
    pane(p, glow, [[-1.75, 3.55], [-0.2, 3.55], [-0.2, 4.5]], FRONT + 0.2);
  });
  // 16: door.
  step((p) => {
    box(p, 0.9, 1.95, 0.12, matte("#8a4520"), -1.4, 1.72, FRONT + 0.05);
    box(p, 0.55, 0.75, 0.14, glow, -1.4, 2.15, FRONT + 0.06, false);
  });
  // 17: porch steps.
  step((p) => {
    for (let i = 0; i < 3; i++) box(p, 1.5, 0.12, 0.42, timber, -1.4, 0.5 - i * 0.2, FRONT + 1.65 + i * 0.4);
  });
  // 18: railings.
  step((p) => {
    for (const x of [-2.3, -0.5]) {
      box(p, 0.16, 1.3, 0.16, timber, x, 1.2, FRONT + 1.4);
      box(p, 0.16, 1.1, 0.16, timber, x, 0.5, FRONT + 2.6);
      box(p, 0.13, 0.13, 1.5, timber, x, 1.4, FRONT + 2).rotation.x = 0.62;
    }
    box(p, 0.13, 0.13, 1.3, timber, -2.75, 1.5, FRONT + 0.8);
  });
  // 19: chimney.
  step((p) => {
    box(p, 0.95, 1.5, 0.95, black, 0.3, 5.2, -0.6);
    box(p, 1.1, 0.12, 1.1, roof, 0.3, 5.98, -0.6);
  });
  // 20: move in.
  step((p) => box(p, 0.22, 0.32, 0.22, glow, -0.55, 3, FRONT + 0.4, false));
  return home;
}

/** Trees, shrubs and flowers, clear of the cabin, the lawn and the view down the lake. */
function greenery() {
  const conifers = [], beeches = [], shrubs = [], lupins = [];
  const placed = [];
  for (let i = 0; placed.length < 150 && i < 5000; i++) {
    const x = (hash(i, 21) - 0.5) * 104, z = mix(-16.5, 4, hash(i, 22));
    const inland = inlandAt(x, z), side = Math.abs(x - 1);
    if (inland < 1.8 || side < 9 || (x < 0 && x > -13 - (z < -8 ? 5 : 0)) || (z > -3 && side < 15)) continue;
    if (placed.some((spot) => Math.hypot(spot.x - x, spot.z - z) < 1.7)) continue;
    const spot = { x, z, size: 0.95 + hash(i, 23) * 0.7, turn: hash(i, 24) * 6 };
    placed.push(spot);
    (i % 5 < 3 ? beeches : conifers).push(spot);
  }
  // Two big ones that frame the view, and a few behind the cabin.
  conifers.push({ x: -16.5, z: 0.5, size: 2.4, turn: 1 }, { x: -20, z: -4, size: 2.2, turn: 2 });
  beeches.push({ x: 16.5, z: -3, size: 2.2, turn: 3 }, { x: 20, z: 0.5, size: 2, turn: 4 });
  conifers.push({ x: 8.6, z: -12.6, size: 1.4, turn: 5 }, { x: 10.6, z: -11, size: 1.7, turn: 6 });

  // Rhododendrons beside and behind the cabin.
  for (const [x, z, size] of [[9.6, -9.5, 1.3], [10.9, -8.4, 1], [-8.8, -9.5, 0.9], [-10.4, -11, 1], [12.6, 0.6, 0.9]])
    shrubs.push({ x, z, size, turn: x });
  for (let i = 0; lupins.length < 230 && i < 3000; i++) {
    const x = (hash(i, 31) - 0.5) * 40, z = mix(-4, 6, hash(i, 32));
    const inland = inlandAt(x, z);
    if (inland < 1.6 || noise(x * 0.35 + 3, z * 0.5) < 0.5 || (Math.abs(x) < 6.4 && z > -3.5) || Math.abs(x - 1.5) < 6) continue;
    lupins.push({ x, z, size: 0.75 + hash(i, 33) * 0.5, turn: i, color: ["#7b5cc4", "#9a6fd6", "#d877b0", "#5f6fd0", "#efe3f4"][i % 5] });
  }

  const ball = (size, squash = 0.85) => new IcosahedronGeometry(size, 1).scale(1, squash, 1);
  return [
    plants(conifers, [
      [new CylinderGeometry(0.12, 0.2, 1.2, 5), "#6b4a34", 0.5],
      [new ConeGeometry(1.05, 1.9, 7), "#35614a", 1.7],
      [new ConeGeometry(0.85, 1.7, 7), "#3e6d53", 2.65],
      [new ConeGeometry(0.6, 1.5, 7), "#4a7a5c", 3.6],
    ], ground),
    plants(beeches, [
      [new CylinderGeometry(0.12, 0.2, 1.6, 5), "#7a6350", 0.7],
      [ball(1.1), "#3f6e3e", 1.9],
      [ball(0.95).translate(0.45, 0, 0.2), "#4c7f47", 2.6],
      [ball(0.75).translate(-0.3, 0, 0.1), "#5a8d50", 3.3],
    ], ground),
    plants(shrubs, [
      [ball(1, 0.8), "#3c6a3a", 0.5],
      [ball(0.8, 0.8).translate(0.8, 0, 0.3), "#467844", 0.45],
      [ball(0.75, 0.8).translate(-0.75, 0, 0.35), "#507f49", 0.4],
    ], ground),
    plants(lupins, [[new ConeGeometry(0.12, 0.7, 5), undefined, 0.55], [new ConeGeometry(0.2, 0.3, 5), "#5f9150", 0.2]], ground),
  ];
}

const DAY = {
  sky: ["#6fb0ea", "#dcecf8"], hemi: ["#dcebff", "#a9b08a", 2], sun: ["#fff0d2", 2.7], glow: 0, lamp: 0, stars: 0, cloud: ["#9fb2c6", 0.95],
};
const NIGHT = {
  sky: ["#060b16", "#16243f"], hemi: ["#5a7bb8", "#1a2436", 0.75], sun: ["#9db9f0", 0.8], glow: 1.5, lamp: 42, stars: 0.9, cloud: ["#000000", 0.35],
};

export default () =>
  lakeside({
    DAY, NIGHT,
    mountains: {
      skyline, turn: 4,
      paint(face, meters, upright, jitter) {
        if (meters > 980 && upright > 0.3) face.copy(far.snow);
        else if (meters < 850) face.lerpColors(far.forest, far.deep, jitter);
        else face.lerpColors(far.rock, far.dark, jitter * 0.8);
      },
    },
    land(face, inland, x, jitter) {
      if (inland < 0.35) face.copy(near.wet);
      else if (inland < 1.5 + jitter * 0.7) face.lerpColors(near.pebble, near.wet, jitter * 0.45);
      else face.lerpColors(near.lawn, near.grass, jitter * 0.7).lerp(near.floor, smooth(13, 24, Math.abs(x)) * 0.8);
    },
    water: ["#79bcc6", "#2766a0"],
    house: house(),
    plants: greenery(),
    clouds: [[-70, 27, 0.8], [-6, 29, 0.6], [44, 26, 0.7], [92, 28, 0.8]],
  });
