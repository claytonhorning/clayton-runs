// Pieces that every place is made from. Whatever a day added carries that day, so the scene can be asked about it:
// `userData.day` on a whole piece, or `userData.step(hit)` and `mark(steps)` where many days share a mesh.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, EdgesGeometry, ExtrudeGeometry, Group, IcosahedronGeometry,
  InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, Object3D, PlaneGeometry, PointLight, Shape, ShapeGeometry, Sphere, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const PIECES = 20; // in every cabin
const SPARE = 21; // logs that fit on the woodpile

export const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
/** How far along a step is, from 0 to 1, when `progress` steps are done. */
export const part = (progress, step) => Math.min(1, Math.max(0, progress - step + 1));

// Repeatable randomness, so the place looks the same on every visit.
export const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}

export const matte = (color, more) => new MeshLambertMaterial({ color, flatShading: true, ...more });

export function add(parent, geometry, material, x, y, z, shadow = true) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

// Pieces still to be earned show as pale see-through blocks. The first material only fills in depth, so that just the
// front of a block shows and not everything inside it.
const depth = new MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const pale = matte("#ffffff", { transparent: true, opacity: 0.34, depthWrite: false, emissive: "#8fb4e0", emissiveIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const block = pale.clone(); // the cabin and dock, which are nearer and smaller, so more solid
block.opacity = 0.6;
const edge = new LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, depthWrite: false });

/** The two layers of a pale block; `make(material)` makes one of them. */
function blank(make, material = pale) {
  const layers = [depth, material].map(make);
  layers.forEach((layer, i) => (layer.renderOrder = 2 + i));
  layers[0].raycast = () => {};
  return layers;
}

/** The pale block for some finished pieces, with its edges drawn. */
function blankOf(...pieces) {
  const sides = [], edges = [];
  for (const piece of pieces) {
    piece.updateMatrixWorld(true);
    piece.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const side = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      for (const name of Object.keys(side.attributes)) if (name !== "position") side.deleteAttribute(name);
      sides.push(side.applyMatrix4(mesh.matrixWorld));
      edges.push(new EdgesGeometry(mesh.geometry, 55).applyMatrix4(mesh.matrixWorld));
    });
  }
  const group = new Group();
  if (!sides.length) return group;
  const whole = mergeGeometries(sides);
  const lines = new LineSegments(mergeGeometries(edges), edge);
  lines.renderOrder = 4;
  lines.raycast = () => {};
  group.add(...blank((material) => new Mesh(whole, material), block), lines);
  return group;
}


/** Ties a piece to the day that added it: the 3rd day of building is ("build", 3). */
export function by(kind, step, object) {
  object.userData.day = { kind, step };
  return object;
}

/**
 * How high a point is once the mountains are done up to `level`. All of these are shares of the highest peak in the
 * view. Unfinished tops stay a little uneven.
 */
export const layered = (share, level) => (share <= level ? share : level && level + 0.25 * (share - level));

/**
 * Ground made of flat facets that changes shape and color as the runs add up. `ground(x, z, level, i)` is the height of
 * corner `i` when the mountains are done up to `level`. `paint(face, about)` sets the color of one facet and returns how
 * high up the mountains it is, or 0 for land that is always there.
 */
export function terrain(flat, ground, paint) {
  const grid = flat.attributes.position;
  const index = flat.index.array;
  const geometry = flat.toNonIndexed();
  const { position } = geometry.attributes;
  const color = new BufferAttribute(new Float32Array(position.count * 3), 3);
  geometry.setAttribute("color", color);

  let stages = [], levels = [0]; // one for each run, after the start
  /** The run that raised a point this high, or the next one when it is still to come. */
  const ownerOf = (share) => {
    if (!share) return 0;
    const run = levels.findIndex((level) => level >= share - 1e-6);
    return run < 0 ? levels.length : run;
  };
  function shapeAt(level) {
    const corner = Float32Array.from({ length: grid.count }, (_, i) => ground(grid.getX(i), grid.getZ(i), level, i));
    const heights = Float32Array.from(index, (i) => corner[i]);
    const colors = new Float32Array(position.count * 3);
    const shares = new Float32Array(position.count / 3);
    const face = new Color();
    for (let i = 0; i < position.count; i += 3) {
      const x = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3;
      const z = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
      const y = (heights[i] + heights[i + 1] + heights[i + 2]) / 3;
      const ax = position.getX(i + 1) - position.getX(i), az = position.getZ(i + 1) - position.getZ(i), ay = heights[i + 1] - heights[i];
      const bx = position.getX(i + 2) - position.getX(i), bz = position.getZ(i + 2) - position.getZ(i), by = heights[i + 2] - heights[i];
      const up = az * bx - ax * bz;
      const upright = up / Math.hypot(ay * bz - az * by, up, ax * by - ay * bx); // 1 is flat, 0 is a cliff
      shares[i / 3] = paint(face, { x, y, z, level, upright, jitter: hash(i, 3), corners: index.subarray(i, i + 3) });
      for (let j = i; j < i + 3; j++) face.toArray(colors, j * 3);
    }
    return { heights, colors, shares };
  }
  const stageAt = (stage) => {
    if (stages[stage]) return stages[stage];
    const shape = shapeAt(levels[stage]);
    return (stages[stage] = { ...shape, steps: Uint8Array.from(shape.shares, (share) => Math.min(stage, ownerOf(share))) });
  };

  const mesh = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.frustumCulled = false;
  geometry.boundingSphere = new Sphere(new Vector3(), 400); // its shape keeps changing
  let steps, plain, marked = new Set();
  function tint() {
    for (let i = 0; i < color.array.length; i++) color.array[i] = plain[i] * (marked.has(steps[Math.floor(i / 9)]) ? 1.55 : 1);
    color.needsUpdate = true;
  }
  mesh.userData.step = ({ faceIndex, point }) => (point.y > 0.02 ? steps[faceIndex] : 0);
  mesh.userData.mark = (next) => {
    if (!next.size && !marked.size) return;
    marked = next;
    tint();
  };

  // The finished shape, wherever it is higher than the land so far.
  const { heights: tops, shares: ends } = shapeAt(1);
  const finished = new BufferGeometry().setAttribute("position", position.clone());
  tops.forEach((y, i) => finished.attributes.position.setY(i, y));
  const plan = new Group().add(...blank((material) => new Mesh(finished, material)));
  plan.visible = false;
  plan.children[1].userData.step = ({ faceIndex, point }) => (point.y > 0.02 ? ownerOf(ends[faceIndex]) : 0);

  const grow = (progress) => {
    const from = stageAt(Math.floor(progress)), to = stageAt(Math.ceil(progress)), t = smooth(0, 1, progress % 1);
    for (let i = 0; i < position.count; i++) position.setY(i, mix(from.heights[i], to.heights[i], t));
    plain = from === to ? to.colors : to.colors.map((value, i) => mix(from.colors[i], value, t));
    steps = to.steps;
    position.needsUpdate = true;
    tint();
  };
  /** Starts a month with these levels, one after each run. */
  const start = (next) => {
    levels = next;
    stages = [];
  };
  return { mesh, plan, start, grow };
}

/** A flat grid to shape into land, nudged so the facets look natural. */
export function plot(width, depth, columns, rows, front) {
  const flat = new PlaneGeometry(width, depth, columns, rows).rotateX(-Math.PI / 2).translate(0, 0, front - depth / 2);
  const grid = flat.attributes.position;
  const nudge = (width / columns) * 0.54;
  for (let i = 0; i < grid.count; i++) {
    grid.setX(i, grid.getX(i) + (hash(i, 1) - 0.5) * nudge);
    grid.setZ(i, grid.getZ(i) + (hash(i, 2) - 0.5) * nudge);
  }
  return flat;
}

export const colors = (named) => Object.fromEntries(Object.entries(named).map(([name, value]) => [name, new Color(value)]));

/** Water on a flat grid. `depth(x, z)` runs from 0 in the shallows to 1. */
export function water(geometry, shallow, deep, depth, wave) {
  const points = geometry.attributes.position;
  const tints = new Float32Array(points.count * 3);
  const from = new Color(shallow), to = new Color(deep), color = new Color();
  for (let i = 0; i < points.count; i++) color.lerpColors(from, to, depth(points.getX(i), points.getZ(i))).toArray(tints, i * 3);
  geometry.setAttribute("color", new BufferAttribute(tints, 3));
  const mesh = new Mesh(geometry, new MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 60, specular: "#5b7f99" }));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  const move = (time) => {
    for (let i = 0; i < points.count; i++) points.setY(i, wave(points.getX(i), points.getZ(i), time));
    points.needsUpdate = true;
  };
  return { mesh, move };
}

/** Many copies of one plant. Each spot has x, z, size and turn; each part is [geometry, color, height]. */
export function plants(spots, parts, ground) {
  const group = new Group(), place = new Object3D(), tint = new Color();
  for (const [geometry, color, up] of parts) {
    const mesh = new InstancedMesh(geometry, matte("#ffffff"), spots.length);
    spots.forEach((spot, i) => {
      place.rotation.set(0, spot.turn, 0);
      place.scale.setScalar(spot.size);
      place.position.set(spot.x, ground(spot.x, spot.z, 0) - 0.1 + up * spot.size, spot.z);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
      mesh.setColorAt(i, tint.set(color ?? spot.color).multiplyScalar(0.88 + hash(i, 15) * 0.24));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

/** Boulders at [x, z, size]. */
export function rocks(spots, ground, color = "#8d97a5") {
  const group = new Group();
  const gray = matte(color);
  for (const [x, z, size] of spots) {
    const rock = add(group, new DodecahedronGeometry(size), gray, x, ground(x, z) + size * 0.3, z);
    rock.rotation.set(x, z * 3, size);
    rock.scale.y = 0.7;
  }
  return group;
}

/** A small sailboat for each day of running after the mountains are finished, at [x, z]. */
export function fleet(spots, wave) {
  const group = new Group();
  const hull = matte("#8a4f2e"), mast = matte("#5d4636");
  const sails = ["#fbf7ee", "#e8694f", "#f2c14e", "#7fb7d9"].map((color) => matte(color, { side: DoubleSide }));
  const boats = spots.map(([x, z], i) => {
    const boat = by("run", 0, new Group());
    add(boat, new CylinderGeometry(0.42, 0.24, 0.34, 8).scale(1.9, 1, 0.8), hull, 0, 0.14, 0);
    box(boat, 0.07, 2, 0.07, mast, 0, 1.2, 0);
    const sail = new Shape().moveTo(0.08, 0).lineTo(1, 0).lineTo(0.08, 1.7);
    add(boat, new ShapeGeometry(sail), sails[i % 4], 0, 0.42, 0);
    add(boat, new ShapeGeometry(new Shape().moveTo(-0.08, 0).lineTo(-0.6, 0).lineTo(-0.08, 1.3)), sails[i % 4], 0, 0.42, 0);
    boat.rotation.y = 0.5 * (hash(i, 71) - 0.5);
    group.add(boat);
    return boat;
  });
  return {
    group,
    /** `needed` is how many runs it took to finish the mountains. */
    grow(runs, needed) {
      boats.forEach((boat, i) => {
        boat.userData.day.step = needed + 1 + i;
        const done = part(runs, needed + 1 + i);
        boat.visible = done > 0;
        boat.scale.setScalar(Math.max(0.001, smooth(0, 1, done)));
      });
    },
    move(time) {
      boats.forEach((boat, i) => {
        const x = spots[i][0] + 0.7 * Math.sin(time * 0.12 + i * 2), z = spots[i][1];
        boat.position.set(x, wave(x, z, time), z);
        boat.rotation.z = 0.05 * Math.sin(time * 0.9 + i);
      });
    },
  };
}

export const box = (parent, w, h, d, material, x, y, z, shadow) => add(parent, new BoxGeometry(w, h, d), material, x, y, z, shadow);

/**
 * A cabin built in 20 pieces. `step(make)` adds the next piece. With the last one the lamp at `lamp` is lit, smoke
 * rises from `chimney` and the tools at `tools` are gone. Give anything that should shine at night the `glow` material.
 * The first day also lights a campfire at `fire`, and each day after the goal adds a log to a pile where the tools were.
 */
export function cabin({ x, y, z, turn, scale = 1, lamp: lampAt, chimney, fire, tools: [logsAt, benchAt, lanternAt] }) {
  const group = new Group();
  group.position.set(x, y, z);
  group.rotation.y = turn;
  group.scale.setScalar(scale);
  const glow = new MeshLambertMaterial({ color: "#bcd8e6", emissive: "#ffb347", emissiveIntensity: 0 });

  const steps = [], plans = [];
  const step = (make) => {
    const piece = new Group();
    make(piece);
    const plan = blankOf(piece);
    group.add(piece, plan);
    steps.push(piece);
    plans.push(by("build", steps.length, plan));
    by("build", steps.length, piece);
  };

  const lamp = new PointLight("#ffb050", 0, 16, 1.6);
  lamp.position.set(...lampAt);
  const smoke = new Group();
  const puffs = Array.from({ length: 7 }, () => new Mesh(new IcosahedronGeometry(0.35, 1), matte("#ffffff", { emissive: "#3c424c", transparent: true, depthWrite: false })));
  smoke.add(...puffs);
  by("build", PIECES, smoke);

  // The work site: here from the first day until the last.
  const site = new Group();
  const lantern = new PointLight("#ffb050", 0, 11, 1.6);
  const flame = new MeshLambertMaterial({ color: "#ffe2a8", emissive: "#ffb347", emissiveIntensity: 0 });
  const log = matte("#a8683f"), dark = matte("#7d4a2d"), plank = matte("#d3a672");
  for (const [across, up] of [[0, 0], [0.5, 0], [1, 0], [0.25, 0.42], [0.75, 0.42], [0.5, 0.84]])
    add(site, new CylinderGeometry(0.24, 0.24, 2.8, 7).rotateX(Math.PI / 2), up ? log : dark, logsAt[0] + across, 0.22 + up, logsAt[1]);
  for (const back of [-0.6, 0.6]) {
    box(site, 1.1, 0.12, 0.16, plank, benchAt[0], 0.78, benchAt[1] + back);
    for (const leg of [-0.4, 0.4]) for (const lean of [-0.3, 0.3])
      box(site, 0.09, 0.85, 0.09, plank, benchAt[0] + leg, 0.4, benchAt[1] + back + lean * 0.55).rotation.x = -lean;
  }
  add(site, new CylinderGeometry(0.16, 0.16, 2.2, 7).rotateX(Math.PI / 2), log, benchAt[0], 1, benchAt[1]);
  box(site, 0.3, 0.42, 0.3, flame, lanternAt[0], 0.25, lanternAt[1], false);
  box(site, 0.38, 0.08, 0.38, matte("#45566e"), lanternAt[0], 0.5, lanternAt[1], false);
  lantern.position.set(lanternAt[0] + 0.2, 1, lanternAt[1] + 0.4);

  // The campfire: from the first day on.
  const camp = by("build", 1, new Group());
  camp.position.set(fire[0], 0, fire[1]);
  for (let i = 0; i < 8; i++) add(camp, new DodecahedronGeometry(0.19), matte("#8e8d88"), 0.62 * Math.cos(i * 0.785), 0.1, 0.62 * Math.sin(i * 0.785));
  for (const turn of [0.3, 1.4, 2.4]) add(camp, new CylinderGeometry(0.08, 0.08, 0.95, 6).rotateX(Math.PI / 2), dark, 0, 0.16, 0).rotation.y = turn;
  const flames = [[0, 0, 0.75], [0.17, 0.1, 0.5], [-0.15, 0.08, 0.55]].map(([across, along, tall]) =>
    add(camp, new ConeGeometry(0.17, tall, 5), new MeshLambertMaterial({ color: "#ff9a3c", emissive: "#ff7a1f", emissiveIntensity: 0.9 }), across, 0.15 + tall / 2, along, false));

  const pile = Array.from({ length: SPARE }, (_, i) => {
    let row = 0, slot = i;
    while (slot >= 6 - row) slot -= 6 - row++;
    const wood = by("build", 0, new Group());
    add(wood, new CylinderGeometry(0.22, 0.22, 1.7, 7).rotateX(Math.PI / 2), i % 2 ? log : dark, logsAt[0] + slot * 0.46 + row * 0.23 - 0.6, 0.2 + row * 0.39, logsAt[1]);
    return wood;
  });

  // The lights stay outside the parts that come and go, because adding a light makes every material reload.
  group.add(site, smoke, camp, ...pile, lamp, lantern);

  return {
    group, glow, step,
    /** Starts a month: the cabin takes this many days, so each day adds its share of the pieces. */
    start(goal) {
      const dayOf = (piece) => Math.ceil((piece * goal) / PIECES - 1e-9);
      steps.forEach((piece, i) => (piece.userData.day.step = plans[i].userData.day.step = dayOf(i + 1)));
      smoke.userData.day.step = goal;
      pile.forEach((wood, i) => (wood.userData.day.step = goal + 1 + i));
    },
    /** `progress` counts pieces, then the logs on the woodpile. */
    build(progress, mood, planned = false) {
      plans.forEach((plan, i) => (plan.visible = planned && part(progress, i + 1) < 1));
      steps.forEach((piece, i) => {
        const done = part(progress, i + 1);
        piece.visible = done > 0;
        piece.position.y = 1.6 * (1 - smooth(0, 1, done));
      });
      const moved = part(progress, PIECES), working = part(progress, 1) * (1 - moved);
      steps[0].visible &&= progress < 3; // the stakes come out once the walls start
      camp.visible = progress > 0;
      camp.scale.setScalar(Math.max(0.001, smooth(0, 1, part(progress, 1))));
      pile.forEach((wood, i) => {
        const done = part(progress, PIECES + 1 + i);
        wood.visible = done > 0;
        wood.position.y = 1.2 * (1 - smooth(0, 1, done));
      });
      smoke.visible = moved > 0;
      site.visible = working > 0;
      site.scale.setScalar(Math.max(0.001, working));
      glow.emissiveIntensity = mood.glow * moved;
      lamp.intensity = mood.lamp * moved;
      flame.emissiveIntensity = mood.glow * working;
      lantern.intensity = mood.lamp * 0.45 * working;
    },
    move(time) {
      flames.forEach((flame, i) => flame.scale.set(1, 1 + 0.22 * Math.sin(time * 7 + i * 2) + 0.1 * Math.sin(time * 13 + i), 1));
      puffs.forEach((puff, i) => {
        const age = (time * 0.09 + i / puffs.length) % 1;
        puff.position.set(chimney[0] + age * age * 2.6 + 0.2 * Math.sin(time * 0.6 + i), chimney[1] + age * 4, chimney[2]);
        puff.scale.setScalar(0.5 + age * 1.9);
        puff.material.opacity = 0.65 * smooth(0, 0.12, age) * (1 - age);
      });
    },
  };
}
