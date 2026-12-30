// A cabin on a strip of land with water in front and behind, and real mountains across the water. Bariloche, Lofoten and
// Milford Sound are all set up this way; each brings its own mountains, cabin, plants, colors and weather.
import { ExtrudeGeometry, Group, IcosahedronGeometry, PlaneGeometry, Shape } from "three";
import { add, box, fleet, hash, layered, matte, mix, noise, plot, smooth, terrain, water } from "../kit.js";

const EYE_Z = 27; // where the mountains were measured from
/** Where the cabin stands. */
export const LOT = { x: 1.6, y: 1.6, z: -7.2, turn: -0.12 };

const front = (x) => 6.6 + 0.5 * Math.sin(x * 0.22 + 0.5) + 0.3 * Math.sin(x * 0.6);
const back = (x) => -17.5 + 1.6 * Math.sin(x * 0.13 + 1) + 0.6 * Math.sin(x * 0.37);

/** Distance in from the water; negative is out in the lake. */
export const inlandAt = (x, z) => Math.min(front(x) - z, z - back(x));

export function ground(x, z) {
  const inland = inlandAt(x, z);
  if (inland < 0) return Math.max(-2, inland * 0.3);
  const height = 0.7 * smooth(0, 2.5, inland) + 0.9 * smooth(2, 9, inland) + 0.35 * smooth(3, 7, inland) * noise(x * 0.3, z * 0.3)
    + 1.6 * smooth(14, 34, Math.abs(x)) * smooth(2, 9, inland);
  const near = 1 - smooth(5.5, 8, Math.hypot((x - LOT.x) * 0.85, z - LOT.z));
  return mix(height, LOT.y, near);
}

/** `paint(face, inland, x, jitter)` sets the color of one facet, `inland` being how far it is from the water. */
const land = (paint) =>
  terrain(plot(116, 34, 150, 46, 11), ground, (face, { x, z, jitter }) => {
    paint(face, inlandAt(x, z), x, jitter);
    return 0;
  });

/**
 * The far shore. Each point keeps its true direction and, stretched a little, its true height in the view. `turn` moves
 * the mountains right by some degrees, so the main peak stands clear of the cabin. `paint(face, meters, upright, jitter)`
 * sets the color of one facet; `upright` is 1 where it is flat and 0 on a cliff.
 */
function mountains({ skyline, turn: aim = 0, stretch = 1.3, paint }) {
  const { columns, rows, spread, near: nearest, far: farthest, heights } = skyline;
  const flat = new PlaneGeometry(1, 1, columns - 1, rows - 1).rotateX(-Math.PI / 2);
  const grid = flat.attributes.position;
  const meters = [], tall = [], angle = [];
  for (let i = 0; i < grid.count; i++) {
    const column = i % columns, row = rows - 1 - Math.floor(i / columns);
    const share = row / (rows - 1);
    const turn = ((spread * (column / (columns - 1) - 0.5) + aim) * Math.PI) / 180;
    const away = 50 + 78 * share;
    grid.setX(i, away * Math.sin(turn));
    grid.setZ(i, EYE_Z - away * Math.cos(turn));
    meters.push(row ? heights[row * columns + column] : 0); // land that is cut off in front ends in a cliff
    tall.push(((meters[i] / 1000) * away * stretch) / (nearest * (farthest / nearest) ** share));
    angle.push(tall[i] / away);
  }
  const top = Math.max(...angle);
  const share = angle.map((value) => Math.max(0, value / top));
  /** How much of its height a point has so far. */
  const grown = (level, i) => (share[i] ? layered(share[i], level) / share[i] : 0);
  const up = (level, i) => (!level || meters[i] < 8 ? -1.5 : tall[i] * grown(level, i));
  const made = terrain(flat, (x, z, level, i) => up(level, i), (face, { level, upright, jitter, corners }) => {
    const mean = (value) => (value(corners[0]) + value(corners[1]) + value(corners[2])) / 3;
    const high = mean((i) => meters[i] * grown(level, i)) + (jitter - 0.5) * 160;
    paint(face, high, upright, jitter);
    return mean((i) => share[i]);
  });
  made.mesh.castShadow = made.mesh.receiveShadow = false;
  return made;
}

const wave = (x, z, time) => 0.07 * Math.sin(x * 0.6 + time * 0.8) + 0.06 * Math.sin(z * 0.9 - x * 0.25 + time) + 0.03 * Math.sin(x * 1.4 + z * 1.2 + time * 1.5);

/** A sloping board or slab from (x1, y1) down to (x2, y2), seen from the front. */
export const sloped = (p, x1, y1, x2, y2, z1, z2, thick, material) => {
  const slab = box(p, Math.hypot(x2 - x1, y2 - y1), thick, z2 - z1, material, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  slab.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  return slab;
};
/** Glass in any shape, seen from the front. */
export const pane = (p, glass, points, z) => {
  const [start, ...rest] = points;
  const shape = new Shape().moveTo(...start);
  for (const point of rest) shape.lineTo(...point);
  add(p, new ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }), glass, 0, 0, z, false);
};

/** Stakes and string around a lot. */
export function stakes(p, left, right, back, front) {
  const wood = matte("#dcae78"), string = matte("#f3ead9");
  for (const x of [left, right]) for (const z of [back, front]) box(p, 0.16, 1, 0.16, wood, x, 0.45, z);
  for (const z of [back, front]) box(p, right - left, 0.05, 0.05, string, (left + right) / 2, 0.75, z, false);
  for (const x of [left, right]) box(p, 0.05, 0.05, front - back, string, x, 0.75, (back + front) / 2, false);
}

function clouds(puffs) {
  const group = new Group();
  const white = matte("#ffffff", { fog: false, transparent: true });
  for (const [x, y, size, z = -112] of puffs) {
    const cloud = new Group();
    for (const [dx, dy, r] of [[-5, 0, 2], [-2, 0.7, 2.8], [1.8, 0.4, 3], [5, 0, 2.1]]) add(cloud, new IcosahedronGeometry(r, 1), white, dx, dy, 0, false).scale.y = 0.5;
    for (const puff of cloud.children) puff.raycast = () => {}; // so what is behind can be pointed at
    cloud.position.set(x, y, z);
    cloud.scale.setScalar(size);
    group.add(cloud);
  }
  return {
    group,
    /** Hides the clouds high in the sky, but not the mist. */
    clear(value) {
      group.children.forEach((cloud) => (cloud.visible = !value || cloud.position.y < 15));
    },
    light(mood) {
      white.emissive.set(mood.cloud[0]);
      white.opacity = mood.cloud[1];
    },
    move(time) {
      group.children.forEach((cloud, i) => (cloud.position.x = ((puffs[i][0] + 110 + time * 0.25) % 220) - 110));
    },
  };
}

/**
 * Puts a place together. `extras` are more things to show, each with a `group` and, if they change, `light(mood)` and
 * `move(time)`.
 */
export function lakeside({ mountains: range, land: paint, water: [shallow, deep], house: home, plants, clouds: puffs, extras = [], DAY, NIGHT, fog = [55, 210] }) {
  const group = new Group();
  const shore = land(paint), across = mountains(range), sky = clouds(puffs);
  const blue = water(
    new PlaneGeometry(250, 132, 120, 83).rotateX(-Math.PI / 2).translate(0, 0, -43), shallow, deep,
    (x, z) => smooth(0, 7, Math.max(z - front(x), back(x) - z)), wave,
  );
  // The lake behind the cabin shows in wide windows and the shore in front in tall ones, so both have the boats.
  const spots = Array.from({ length: 23 }, (_, i) => i);
  const boats = [
    fleet(spots.map((i) => [i % 3 === 2 ? 15 + 9 * hash(i, 81) : -11 - 13 * hash(i, 81), -22 - 0.7 * i]), wave),
    fleet(spots.map((i) => [[-3, 2.2, 6.4, -7][i % 4] + 1.5 * hash(i, 83) + (i > 7 ? 12 * Math.sign(hash(i, 84) - 0.5) : 0), 8.8 + 0.5 * Math.floor(i / 4)]), wave),
  ];
  const things = [sky, ...extras];
  shore.grow(0);
  group.add(shore.mesh, across.mesh, across.plan, blue.mesh, home.group, ...plants, ...boats.map((some) => some.group), ...things.map((thing) => thing.group));
  let needed = 0, finished = false;
  return {
    group, DAY, NIGHT,
    camera: { wide: { y: 7.6, z: 11, look: [1.4, 5.4] }, tall: { y: 10.5, z: 27, look: [1.4, 5.4] }, fog },
    build: home.build,
    /** Starts a month: days for the cabin, and how much of the mountains stands after each run. */
    start(days, levels) {
      home.start(days);
      across.start(levels);
      needed = levels.length - 1;
      finished = levels.at(-1) === 1;
    },
    grow(runs, mood, planned) {
      for (const some of boats) some.grow(runs, needed);
      across.grow(Math.min(runs, needed));
      across.plan.visible = planned && !(finished && runs >= needed);
      for (const thing of things) thing.light?.(mood);
    },
    clear: sky.clear,
    move(time) {
      blue.move(time);
      home.move(time);
      for (const some of boats) some.move(time);
      for (const thing of things) thing.move?.(time);
    },
  };
}
