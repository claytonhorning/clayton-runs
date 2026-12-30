// A made-up coast, for every month without a place of its own.
import {
  BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Shape,
} from "three";
import { add, box, cabin, colors, fleet, hash, layered, matte, mix, noise, plants, plot, rocks, smooth, terrain, water } from "../kit.js";

// Each run raises the mountains, a mile at a time. The beach, meadow and pines are always there.
const WIDTH = 170;
const CABIN = { x: 3, y: 1.5, z: -7, turn: -0.3, scale: 1.3 };

/** Where the water meets the sand. Smaller z is further away. */
const shore = (x) => 1.6 + 1.1 * Math.sin(x * 0.13 + 1) + 0.5 * Math.sin(x * 0.31);

/** How far the finished mountains rise above the meadow. */
function rise(x, z) {
  const inland = shore(x) - z;
  const ridge = (scale, seed) => 1 - Math.abs(2 * noise(x * scale + seed, z * scale + seed) - 1);
  return smooth(17, 38, inland) * (1.5 + 12 * ridge(0.075, 4) ** 1.6 + 3.4 * ridge(0.19, 9) + 1.2 * noise(x * 0.5, z * 0.5));
}
/** The same as seen from the front: a share of the highest peak in the view. */
const angle = (x, z) => rise(x, z) / (20 - z);
let top = 0;
for (let x = -45; x <= 45; x++) for (let z = -50; z < -15; z++) top = Math.max(top, angle(x, z));
const shareAt = (x, z) => Math.min(1, angle(x, z) / top);

function ground(x, z, level) {
  const inland = shore(x) - z;
  if (inland < 0) return Math.max(-2, inland * 0.2);
  const share = shareAt(x, z);
  const height = 0.8 * smooth(0, 5, inland) + 0.8 * smooth(4, 12, inland) + 0.5 * smooth(5, 9, inland) * noise(x * 0.25, z * 0.25)
    + (share && (rise(x, z) * layered(share, level)) / share);
  // Level ground for the cabin.
  const near = 1 - smooth(5.5, 8, Math.hypot(x - CABIN.x, z - CABIN.z));
  return mix(height, 1.5, near);
}

const palette = colors({ wet: "#c9b48c", sand: "#ecdcb4", grass: "#7fa86b", moss: "#5d8a5a", rock: "#8290a6", dark: "#6b7990", snow: "#f7faff" });

const land = () =>
  terrain(plot(WIDTH, 62, 130, 50, 12), ground, (face, { x, y, z, upright, jitter }) => {
    const inland = shore(x) - z, share = shareAt(x, z);
    if (inland < 0.9) face.copy(palette.wet);
    else if (inland < 4 + jitter * 1.2) face.copy(palette.sand);
    else if (y > 9.5 + jitter * 1.6 && upright > 0.35) face.copy(palette.snow);
    else if (y > 4.2 + jitter * 1.5 || upright < 0.62) face.lerpColors(palette.rock, palette.dark, jitter);
    else face.lerpColors(palette.grass, palette.moss, Math.min(1, jitter * 0.5 + smooth(12, 24, inland) * 0.6));
    return share > 0.04 ? share : 0;
  });

const sea = () =>
  water(
    new PlaneGeometry(WIDTH, 96, 120, 64).rotateX(-Math.PI / 2).translate(0, 0, -23), "#8fd3d6", "#2f7fb5",
    (x, z) => {
      const out = z - shore(x);
      return out > 0 ? smooth(0, 9, out) : smooth(12, 22, -out);
    },
    wave,
  );

const wave = (x, z, time) =>
  0.13 * Math.sin(x * 0.5 + time * 0.9) + 0.11 * Math.sin(z * 0.9 - x * 0.2 + time * 1.2) + 0.05 * Math.sin(x * 1.3 + z * 1.1 + time * 1.7);

/** A white edge that washes up the sand and back. */
function foam() {
  const steps = 260;
  const geometry = new PlaneGeometry(WIDTH, 1, steps, 1);
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false }));
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  mesh.userData.move = (time) => {
    const points = geometry.attributes.position;
    for (let i = 0; i <= steps; i++) {
      const x = -WIDTH / 2 + (i / steps) * WIDTH;
      const wash = 0.45 * Math.sin(time * 0.7 + x * 0.12) + 0.12 * Math.sin(x * 1.7 + time * 0.4);
      const edge = shore(x) - 0.35 + wash;
      const width = 0.22 + 0.16 * noise(x * 0.9, time * 0.15);
      const height = (z) => Math.max(wave(x, z, time) + 0.07, ground(x, z, 1) + 0.07);
      points.setXYZ(i, x, height(edge), edge);
      points.setXYZ(i + steps + 1, x, height(edge + width), edge + width);
    }
    points.needsUpdate = true;
  };
  mesh.frustumCulled = false;
  return mesh;
}

/** A log cabin in 20 steps, from staking out the lot to lighting the lamps. */
function house() {
  const home = cabin({ ...CABIN, lamp: [0, 2.1, 4.2], chimney: [-1.5, 5.6, -0.8], fire: [-4.6, 5.4], tools: [[-4.9, 2], [4.2, 3.9], [-3.3, 3.9]] });
  const log = matte("#a8683f"), dark = matte("#7d4a2d"), pale = matte("#d3a672"), roof = matte("#45566e");
  const stone = matte("#98a0ac"), trim = matte("#f3ead9"), hollow = matte("#2b2320");
  const window = (parent, x, y, z, turn, size = 0.9) => {
    const frame = new Group();
    frame.position.set(x, y, z);
    frame.rotation.y = turn;
    box(frame, size + 0.2, size + 0.2, 0.08, trim, 0, 0, 0);
    box(frame, size, size, 0.1, home.glow, 0, 0, 0.02, false);
    box(frame, 0.07, size, 0.12, trim, 0, 0, 0.03, false);
    box(frame, size, 0.07, 0.12, trim, 0, 0, 0.03, false);
    parent.add(frame);
  };
  const slope = Math.atan2(2, 2.5);

  // 1: stakes and string around the lot.
  home.step((p) => {
    for (const x of [-2.9, 2.9]) for (const z of [-2.4, 3.7]) box(p, 0.14, 0.9, 0.14, pale, x, 0.4, z);
    for (const z of [-2.4, 3.7]) box(p, 5.8, 0.05, 0.05, trim, 0, 0.7, z, false);
    for (const x of [-2.9, 2.9]) box(p, 0.05, 0.05, 6.1, trim, x, 0.7, 0.65, false);
  });
  // 2: foundation.
  home.step((p) => box(p, 5.6, 0.35, 5.9, stone, 0, 0.1, 0.65));
  // 3 to 8: a course of logs a day.
  for (let i = 0; i < 6; i++) {
    home.step((p) => {
      const y = 0.47 + i * 0.4, long = (i % 2) * 0.24, material = i % 2 ? log : dark;
      for (const z of [-1.85, 1.85]) box(p, 5 + long, 0.4, 0.32, material, 0, y, z);
      for (const x of [-2.35, 2.35]) box(p, 0.32, 0.4, 4.24 - long, material, x, y, 0);
      // Openings for the door and windows.
      if (i === 5) {
        box(p, 0.95, 1.75, 0.06, hollow, 0, 1.15, 2, false);
        for (const x of [-1.55, 1.55]) box(p, 0.9, 0.9, 0.06, hollow, x, 1.5, 2, false);
        for (const x of [-2.5, 2.5]) box(p, 0.06, 0.9, 0.9, hollow, x, 1.5, 0, false);
      }
    });
  }
  // 9: gables, facing the sea and the mountains.
  home.step((p) => {
    const gable = new Shape().moveTo(-2.5, 0).lineTo(2.5, 0).lineTo(0, 2);
    for (const z of [-2, 1.7]) add(p, new ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false }), log, 0, 2.67, z);
    box(p, 0.6, 0.6, 0.06, hollow, 0, 3.4, 2, false);
  });
  // 10: ridge beam and rafters.
  home.step((p) => {
    box(p, 0.24, 0.24, 6.6, pale, 0, 4.56, 0.55);
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) box(p, 3.6, 0.14, 0.14, pale, side * 1.36, 3.6, -2.2 + i * 1.1).rotation.z = -side * slope;
  });
  // 11 and 12: one side of the roof a day.
  for (const side of [-1, 1]) home.step((p) => { box(p, 3.85, 0.2, 6, roof, side * 1.42, 3.68, 0.55).rotation.z = -side * slope; });
  // 13: door.
  home.step((p) => box(p, 0.95, 1.75, 0.1, matte("#2f5f6d"), 0, 1.15, 2.08));
  // 14 and 15: windows.
  home.step((p) => { for (const x of [-1.55, 1.55]) window(p, x, 1.5, 2.08, 0); });
  home.step((p) => {
    window(p, 0, 3.4, 2.06, 0, 0.6);
    window(p, 2.58, 1.5, 0, Math.PI / 2);
    window(p, -2.58, 1.5, 0, -Math.PI / 2);
  });
  // 16: porch posts.
  home.step((p) => {
    for (const x of [-2.35, 2.35]) box(p, 0.2, 2.5, 0.2, trim, x, 1.5, 3.3);
    box(p, 5, 0.2, 0.2, trim, 0, 2.7, 3.3);
  });
  // 17: porch rail.
  home.step((p) => { for (const x of [-1.55, 1.55]) box(p, 1.5, 0.12, 0.12, trim, x, 1.05, 3.3); });
  // 18: front step.
  home.step((p) => box(p, 1.4, 0.18, 0.7, stone, 0, 0.02, 3.9));
  // 19: chimney.
  home.step((p) => {
    box(p, 0.8, 2.6, 0.8, stone, -1.5, 4.1, -0.8);
    box(p, 1, 0.2, 1, dark, -1.5, 5.45, -0.8);
  });
  // 20: move in.
  home.step((p) => box(p, 0.2, 0.3, 0.2, home.glow, 0.75, 2.1, 2.2, false));
  return home;
}

function pines() {
  const spots = [];
  for (let i = 0; spots.length < 70 && i < 4000; i++) {
    const x = (hash(i, 11) - 0.5) * 110, z = -6 - hash(i, 12) * 14;
    if (shore(x) - z < 8 || shore(x) - z > 18 || noise(x * 0.11 + 7, z * 0.11) < 0.42) continue;
    // Keep the cabin and the mountains behind it clear.
    if (Math.abs(x - CABIN.x) < 9) continue;
    if (spots.some((spot) => Math.hypot(spot.x - x, spot.z - z) < 1.5)) continue;
    spots.push({ x, z, size: 0.75 + hash(i, 13) * 0.65, turn: hash(i, 14) * 6 });
  }
  for (const [x, z, size] of [[-4.6, -11.5, 1.4], [-6.4, -9, 1], [10.6, -11.5, 1.5], [12.2, -9, 1.1]]) spots.push({ x, z, size, turn: x });

  return plants(spots, [
    [new CylinderGeometry(0.13, 0.18, 0.9, 5), "#6e4a33", 0.4],
    [new ConeGeometry(1.05, 1.7, 7), "#3f7257", 1.5],
    [new ConeGeometry(0.82, 1.5, 7), "#4a8062", 2.35],
    [new ConeGeometry(0.55, 1.3, 7), "#568d6c", 3.15],
  ], ground);
}

const DAY = {
  sky: ["#7fb6ea", "#edf2f8"], hemi: ["#dcebff", "#b9a98a", 2.1], sun: ["#fff1d6", 2.5], glow: 0, lamp: 0, foam: 0.9, stars: 0, cloud: ["#a9bacb"],
};
const NIGHT = {
  sky: ["#070d18", "#14213a"], hemi: ["#5a7bb8", "#1a2436", 0.75], sun: ["#9db9f0", 0.75], glow: 1.5, lamp: 42, foam: 0.32, stars: 0.8,
};

export default function coast() {
  const group = new Group();
  const terrain = land(), ocean = sea(), edge = foam(), home = house(), trees = pines();
  const boats = fleet(
    Array.from({ length: 23 }, (_, i) => [[-2.6, 5.8, 1.6, 9.4, -6.6][i % 5] + (i > 9 ? 16 * Math.sign(hash(i, 84) - 0.5) : 0), 3.9 + 1.3 * Math.floor((i % 10) / 5) + hash(i, 85)]),
    wave,
  );
  const stones = rocks(
    [[13, 0.6, 0.9], [14.3, 0.1, 0.55], [12.2, 1.3, 0.4], [-16, 0.8, 1], [-17.4, 0.2, 0.6], [25, 1, 1.1], [-29, 0.7, 1.2]]
      .map(([x, out, size]) => [x, shore(x) + out, size]),
    (x, z) => ground(x, z, 1),
  );
  group.add(terrain.mesh, terrain.plan, ocean.mesh, edge, home.group, trees, stones, boats.group);
  let needed = 0, finished = false;
  return {
    group, DAY, NIGHT,
    camera: { wide: { y: 7.2, z: 11.5, look: [2.4, 5] }, tall: { y: 9.5, z: 24, look: [2.4, 4.6] }, fog: [38, 96] },
    build: home.build,
    /** Starts a month: days for the cabin, and how much of the mountains stands after each run. */
    start(days, levels) {
      home.start(days);
      terrain.start(levels);
      needed = levels.length - 1;
      finished = levels.at(-1) === 1;
    },
    grow(runs, mood, planned) {
      boats.grow(runs, needed);
      terrain.grow(Math.min(runs, needed));
      terrain.plan.visible = planned && !(finished && runs >= needed);
      edge.material.opacity = mood.foam;
    },
    move(time) {
      ocean.move(time);
      edge.userData.move(time);
      home.move(time);
      boats.move(time);
    },
  };
}
