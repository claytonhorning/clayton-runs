// Reine, in Norway's Lofoten islands: a red fishing cabin (a rorbu) in the February snow, looking west to Olstinden.
// scripts/skyline.ts made lofoten.json.
import {
  BufferAttribute, BufferGeometry, ConeGeometry, CustomBlending, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, OneFactor, PlaneGeometry, Points,
  PointsMaterial, ZeroFactor,
} from "three";
import { add, box, cabin, colors, hash, matte, mix, rocks } from "../kit.js";
import { ground, lakeside, LOT, stakes } from "./lakeside.js";
import skyline from "./lofoten.json" with { type: "json" };

const near = colors({ wet: "#59626f", stone: "#7b8492", snow: "#f1f5fb", shade: "#d7e2f0" });
const far = colors({ snow: "#f6f9ff", shade: "#d3deee", rock: "#6d778a", dark: "#4b5569" });

/** Red boards on stilts, with its long side to the front and snow on the roof, in 20 steps. */
function house() {
  const home = cabin({ ...LOT, lamp: [-1.2, 2.9, 4.4], chimney: [2.2, 8.1, -0.9], fire: [-6.4, 5.2], tools: [[-7, 1.2], [6.6, 3.4], [-5, 4]] });
  const { step, glow } = home;
  const red = matte("#b4372c"), deep = matte("#9c2d25"), white = matte("#f4f1ea"), pale = matte("#d9b98c"), gray = matte("#8c8377");
  const slate = matte("#4c5360"), snow = matte("#f4f8ff"), brick = matte("#8d5a4c");
  const LEFT = -4.6, RIGHT = 4.6, BACK = -2.8, FRONT = 2.2, FLOOR = 1, EAVE = 3.7, RIDGE = 6.3, MIDDLE = (BACK + FRONT) / 2;
  const DOOR = -1.2;
  const pitch = Math.atan2(RIDGE - EAVE, FRONT - MIDDLE);

  /** Upright boards along x, or along z when `side` is given, from `low` up to `high(at)`. */
  const boards = (p, from, to, low, high, depth, side) => {
    const count = Math.round((to - from) / 0.46), wide = (to - from) / count;
    for (let i = 0; i < count; i++) {
      const at = from + wide * (i + 0.5), top = high(at), material = i % 2 ? red : deep;
      if (top - low < 0.1) continue;
      if (side) box(p, 0.16, top - low, wide, material, depth, (top + low) / 2, at);
      else box(p, wide, top - low, 0.16, material, at, (top + low) / 2, depth);
    }
  };
  /** A slab on the front (1) or back (-1) of the roof, from `down` to `up` as shares of the way to the ridge. */
  const slab = (p, side, down, up, left, right, thick, lift, material) => {
    const reach = FRONT - MIDDLE + 0.6, long = reach / Math.cos(pitch);
    const at = 1 - (down + up) / 2;
    const piece = box(p, right - left, thick, long * (up - down), material, (left + right) / 2, RIDGE - at * reach * Math.tan(pitch) + lift, MIDDLE + side * at * reach);
    piece.rotation.x = side * pitch;
    return piece;
  };
  const window = (p, x, y, z, wide, tall) => {
    box(p, wide + 0.3, tall + 0.3, 0.1, white, x, y, z);
    box(p, wide, tall, 0.12, glow, x, y, z + 0.02, false);
    box(p, 0.09, tall, 0.14, white, x, y, z + 0.03, false);
    box(p, wide, 0.09, 0.14, white, x, y, z + 0.03, false);
  };

  // 1: stakes and string around the lot.
  step((p) => stakes(p, LEFT - 0.3, RIGHT + 0.3, BACK - 0.3, FRONT + 1.7));
  // 2: stilts.
  step((p) => { for (let x = LEFT + 0.3; x < RIGHT; x += 1.72) for (const z of [BACK + 0.3, MIDDLE, FRONT - 0.2, FRONT + 1.4]) add(p, new CylinderGeometry(0.15, 0.18, 1.2, 6), gray, x, 0.35, z); });
  // 3: floor and deck.
  step((p) => {
    box(p, RIGHT - LEFT, 0.16, FRONT - BACK, pale, 0, FLOOR - 0.06, MIDDLE);
    for (let i = 0; i < 4; i++) box(p, RIGHT - LEFT + 0.2, 0.12, 0.38, i % 2 ? gray : pale, 0, FLOOR - 0.04, FRONT + 0.25 + i * 0.42);
  });
  // Every day leaves something in sight from the front, even once the cabin is done.
  const frame = (p, z) => {
    for (let x = LEFT; x <= RIGHT + 0.1; x += 2.3) box(p, 0.2, EAVE - FLOOR, 0.2, pale, x, (EAVE + FLOOR) / 2, z * 0.96);
    box(p, RIGHT - LEFT + 2, 0.24, 0.24, pale, 0, EAVE - 0.1, z * 0.96);
  };
  // 4: the back frame and its boards, and a small woodshed on that corner. 5: the front frame.
  step((p) => {
    frame(p, BACK);
    boards(p, LEFT, RIGHT, FLOOR, () => EAVE, BACK);
    box(p, 1.7, 1.7, 1.6, deep, RIGHT + 1.3, 0.8, BACK + 0.9);
    box(p, 2, 0.14, 2, slate, RIGHT + 1.35, 1.75, BACK + 0.9).rotation.z = -0.22;
  });
  step((p) => frame(p, FRONT));
  // 6 to 9: boards on the left corner, the right corner, the middle, and around the door.
  step((p) => {
    boards(p, BACK, FRONT, FLOOR, () => EAVE, LEFT, true);
    boards(p, LEFT, -3.2, FLOOR, () => EAVE, FRONT);
  });
  step((p) => {
    boards(p, BACK, FRONT, FLOOR, () => EAVE, RIGHT, true);
    boards(p, 2, RIGHT, FLOOR, () => EAVE, FRONT);
  });
  step((p) => boards(p, DOOR + 0.55, 2, FLOOR, () => EAVE, FRONT));
  step((p) => {
    boards(p, -3.2, DOOR - 0.55, FLOOR, () => EAVE, FRONT);
    box(p, 1.1, 0.5, 0.16, red, DOOR, EAVE - 0.25, FRONT);
  });
  // 10: boards up to the peak at both ends, topped with crossed gable boards.
  step((p) => {
    for (const x of [LEFT, RIGHT]) boards(p, BACK, FRONT, EAVE, (z) => RIDGE - Math.abs(z - MIDDLE) * Math.tan(pitch), x, true);
    for (const x of [LEFT - 0.55, RIGHT + 0.55]) for (const side of [-1, 1]) box(p, 0.12, 1.3, 0.24, white, x, RIDGE + 0.5, MIDDLE).rotation.x = side * 0.7;
  });
  // 11: ridge and rafters.
  step((p) => {
    box(p, RIGHT - LEFT + 0.9, 0.22, 0.22, pale, 0, RIDGE - 0.02, MIDDLE);
    for (let x = LEFT - 0.35; x <= RIGHT + 0.4; x += 1.1) for (const side of [-1, 1]) slab(p, side, -0.05, 1, x, x + 0.14, 0.18, 0.02, pale);
  });
  // 12 and 13: slate on the back with the ridge cap, then on the front.
  for (const side of [-1, 1]) step((p) => { for (let i = 0; i < 5; i++) slab(p, side, i / 5, (i + 1) / 5 + 0.02, LEFT - 0.5, RIGHT + 0.5, 0.12, 0.2 + (i % 2) * 0.03, slate);
    if (side < 0) box(p, RIGHT - LEFT + 1, 0.4, 0.3, slate, 0, RIDGE + 0.42, MIDDLE);
  });
  // 14: white corners and edges.
  step((p) => {
    for (const x of [LEFT, RIGHT]) box(p, 0.28, EAVE - FLOOR, 0.28, white, x, (EAVE + FLOOR) / 2, FRONT + 0.02);
    for (const side of [-1, 1]) for (const x of [LEFT - 0.52, RIGHT + 0.42]) slab(p, side, 0, 1, x, x + 0.1, 0.34, 0.12, white);
    slab(p, 1, -0.02, 0.02, LEFT - 0.5, RIGHT + 0.5, 0.3, 0.1, white);
  });
  // 15 and 16: windows, right then left.
  step((p) => { for (const x of [1.15, 3.1]) window(p, x, 2.5, FRONT + 0.1, 1.15, 1.2); });
  step((p) => window(p, -3.15, 2.5, FRONT + 0.1, 1.15, 1.2));
  // 17: door.
  step((p) => {
    box(p, 1.14, 2.2, 0.12, white, DOOR, FLOOR + 1.12, FRONT + 0.04);
    box(p, 0.9, 2, 0.14, matte("#2f5468"), DOOR, FLOOR + 1.02, FRONT + 0.06);
    box(p, 0.5, 0.5, 0.16, glow, DOOR, FLOOR + 1.6, FRONT + 0.07, false);
  });
  // 18: steps and railings.
  step((p) => {
    for (let i = 0; i < 3; i++) box(p, 1.4, 0.12, 0.42, pale, DOOR, 0.76 - i * 0.26, FRONT + 2.05 + i * 0.4);
    for (const [from, to] of [[LEFT, DOOR - 0.8], [DOOR + 0.8, RIGHT]]) {
      for (let i = 0; i < 4; i++) box(p, 0.12, 0.95, 0.12, white, mix(from, to, i / 3), FLOOR + 0.45, FRONT + 1.65);
      for (const y of [0.5, 0.9]) box(p, to - from, 0.1, 0.1, white, (from + to) / 2, FLOOR + y, FRONT + 1.65);
    }
  });
  // 19: chimney.
  step((p) => {
    box(p, 0.85, 2.9, 0.85, brick, 2.2, 6.5, -0.9);
    box(p, 1, 0.14, 1, slate, 2.2, 8, -0.9);
  });
  // 20: move in. The lamp by the door is lit and snow has settled on the roof.
  step((p) => {
    box(p, 0.22, 0.32, 0.22, glow, DOOR + 0.85, 3, FRONT + 0.2, false);
    slab(p, 1, 0.3, 1.02, LEFT - 0.4, RIGHT + 0.4, 0.16, 0.34, snow);
    slab(p, -1, 0.1, 1.02, LEFT - 0.4, RIGHT + 0.4, 0.16, 0.34, snow);
  });
  return home;
}

/** Wooden racks where cod dries in the wind, as everywhere in Lofoten in winter. */
function racks() {
  const group = new Group();
  const cod = new ConeGeometry(0.15, 0.75, 4).scale(1, 1, 0.5).rotateX(Math.PI);
  const wood = matte("#8a7a68"), fish = [matte("#c9b79a"), matte("#b3a288")];
  for (const [x, z, turn, long] of [[-12.5, -10, 0.25, 6], [14.5, -9.5, -0.35, 7]]) {
    const rack = new Group();
    rack.position.set(x, ground(x, z), z);
    rack.rotation.y = turn;
    for (const end of [-long / 2, 0, long / 2]) for (const side of [-1, 1]) box(rack, 0.14, 3.6, 0.14, wood, end, 1.55, side * 0.75).rotation.x = -side * 0.42;
    for (const [y, out] of [[3.05, 0], [2.1, 0.5], [2.1, -0.5]]) {
      box(rack, long + 0.8, 0.12, 0.12, wood, 0, y, out);
      for (let i = 0; i < long * 2.6; i++) add(rack, cod, fish[i % 2], -long / 2 + 0.2 + i * 0.38, y - 0.42 - 0.08 * hash(i, 9), out + 0.05).rotation.y = i;
    }
    group.add(rack);
  }
  return group;
}

/** Curtains of green light, at night only. */
function aurora() {
  const group = new Group();
  const bands = [[-20, 46, 150, 20, 0], [25, 54, 130, 16, 2]].map(([x, y, wide, tall, seed]) => {
    const columns = 90;
    const geometry = new PlaneGeometry(wide, tall, columns, 3);
    const tints = new Float32Array((columns + 1) * 4 * 3);
    geometry.setAttribute("color", new BufferAttribute(tints, 3));
    // Only adds light: the sky behind is part of the page, so covering it with black would show.
    const glowing = { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, ...glowing, depthWrite: false, side: DoubleSide, fog: false }));
    mesh.position.set(x, y, -135);
    mesh.raycast = () => {};
    mesh.frustumCulled = false;
    group.add(mesh);
    const { position, color } = geometry.attributes;
    return (time) => {
      for (let i = 0; i <= columns; i++) {
        const along = i / columns, ends = Math.sin(along * Math.PI);
        const sway = 5 * Math.sin(along * 7 + time * 0.12 + seed) + 2 * Math.sin(along * 17 - time * 0.2 + seed);
        const bright = ends * (0.55 + 0.3 * Math.sin(along * 23 + time * 0.5 + seed) + 0.15 * Math.sin(along * 61 - time * 0.8));
        // Rows from the top: nothing, violet, green, nothing.
        [[0, 0, 0], [0.16, 0.1, 0.32], [0.1, 0.62, 0.38], [0, 0, 0]].forEach((tint, row) => {
          const at = row * (columns + 1) + i;
          position.setY(at, [0.5, 0.1, -0.35, -0.5][row] * tall + sway);
          color.setXYZ(at, tint[0] * bright, tint[1] * bright, tint[2] * bright);
        });
      }
      position.needsUpdate = color.needsUpdate = true;
    };
  });
  return {
    group,
    light: (mood) => (group.visible = mood.stars > 0),
    move: (time) => group.visible && bands.forEach((move) => move(time)),
  };
}

/** A light, slow snowfall. */
function flakes() {
  const count = 260, points = new Float32Array(count * 3);
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(points, 3));
  const group = new Points(geometry, new PointsMaterial({ color: "#ffffff", size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
  group.frustumCulled = false;
  group.raycast = () => {};
  return {
    group,
    move(time) {
      for (let i = 0; i < count; i++) {
        const fall = (hash(i, 53) + time * (0.03 + 0.02 * hash(i, 54))) % 1;
        points.set([(hash(i, 51) - 0.5) * 44 + 0.8 * Math.sin(time * 0.5 + i), 18 * (1 - fall), mix(-24, 6, hash(i, 52))], i * 3);
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

const DAY = {
  sky: ["#86add6", "#f4dfd0"], hemi: ["#e3ecff", "#b9c3d4", 1.75], sun: ["#ffe2c4", 2.1], glow: 0, lamp: 0, stars: 0, cloud: ["#c9b3b0", 0.9],
};
const NIGHT = {
  sky: ["#050c17", "#12304a"], hemi: ["#5f8fb0", "#1c2a3c", 0.8], sun: ["#9fd0e0", 0.7], glow: 1.5, lamp: 42, stars: 0.9, cloud: ["#000000", 0.25],
};

export default () =>
  lakeside({
    DAY, NIGHT,
    mountains: {
      skyline, turn: -14, stretch: 1.2,
      paint(face, meters, upright, jitter) {
        if (upright > 0.2 + jitter * 0.24) face.lerpColors(far.snow, far.shade, jitter * 0.7);
        else face.lerpColors(far.rock, far.dark, jitter);
      },
    },
    land(face, inland, x, jitter) {
      if (inland < 0.5) face.copy(near.wet);
      else if (inland < 1.3 + jitter * 1.2) face.lerpColors(near.stone, near.wet, jitter * 0.6);
      else face.lerpColors(near.snow, near.shade, jitter * 0.8);
    },
    water: ["#5f93a8", "#1f4c70"],
    house: house(),
    plants: [
      racks(),
      rocks([[-9.4, -2.5, 0.9], [-10.8, -1.8, 0.5], [11.4, -3.5, 1.1], [13, -2.6, 0.6], [9.4, -11.5, 0.8], [-17, -5, 1.4], [18, -5, 1.5], [-8.5, 5.6, 0.7], [9, 5.8, 0.9]], ground, "#747d8c"),
    ],
    clouds: [[-60, 27, 0.8], [0, 29, 0.6], [60, 28, 0.7]],
    extras: [aurora(), flakes()],
  });
