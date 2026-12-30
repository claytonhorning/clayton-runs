// The name, written in the sky in clouds. Each letter is a few strokes with puffs of cloud strung along them.
import { Group, IcosahedronGeometry, InstancedMesh, Object3D } from "three";
import { hash, matte } from "./kit.js";

const WORDS = ["CLAYTON", "HORNING"];

/** Points on an oval, from one angle to another in degrees, counterclockwise from the right. */
const arc = (x, y, rx, ry, from, to) =>
  Array.from({ length: 17 }, (_, i) => {
    const turn = ((from + ((to - from) * i) / 16) * Math.PI) / 180;
    return [x + rx * Math.cos(turn), y + ry * Math.sin(turn)];
  });
/** Each letter is 1 tall: its width, then its strokes. */
const LETTERS = {
  A: [0.84, [[0, 0], [0.42, 1], [0.84, 0]], [[0.2, 0.32], [0.64, 0.32]]],
  C: [0.76, arc(0.44, 0.5, 0.44, 0.5, 48, 312)],
  G: [0.84, [...arc(0.44, 0.5, 0.44, 0.5, 48, 325), [0.82, 0.44], [0.52, 0.44]]],
  H: [0.74, [[0, 0], [0, 1]], [[0.74, 0], [0.74, 1]], [[0, 0.5], [0.74, 0.5]]],
  I: [0, [[0, 0], [0, 1]]],
  L: [0.58, [[0, 1], [0, 0], [0.58, 0]]],
  N: [0.76, [[0, 0], [0, 1], [0.76, 0], [0.76, 1]]],
  O: [0.9, arc(0.45, 0.5, 0.45, 0.5, 0, 360)],
  R: [0.7, [[0, 0], [0, 1], ...arc(0.38, 0.73, 0.29, 0.27, 90, -90), [0, 0.46]], [[0.36, 0.46], [0.7, 0]]],
  T: [0.8, [[0, 1], [0.8, 1]], [[0.4, 1], [0.4, 0]]],
  Y: [0.8, [[0, 1], [0.4, 0.5], [0.8, 1]], [[0.4, 0.5], [0.4, 0]]],
};
const GAP = 0.54, STEP = 0.125, LINE = 1.5;

/** Evenly spaced points along a stroke. */
function along(stroke) {
  const lengths = stroke.slice(1).map(([x, y], i) => Math.hypot(x - stroke[i][0], y - stroke[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0), count = Math.round(total / STEP);
  return Array.from({ length: count + 1 }, (_, i) => {
    let left = (total * i) / count, at = 0;
    while (at < lengths.length - 1 && left > lengths[at]) left -= lengths[at++];
    const share = lengths[at] ? Math.min(1, left / lengths[at]) : 0;
    return [0, 1].map((axis) => stroke[at][axis] + (stroke[at + 1][axis] - stroke[at][axis]) * share);
  });
}

/** The name in clouds, one word under the other, centered, with letters 1 tall. */
export function skyName() {
  const puffs = [], widths = [];
  WORDS.forEach((word, line) => {
    let x = 0;
    for (const [i, letter] of [...word].entries()) {
      const [wide, ...strokes] = LETTERS[letter];
      for (const [px, py] of strokes.flatMap(along)) {
        // A big puff on the stroke and a small one beside it, for a lumpy edge.
        const seed = puffs.length, turn = hash(seed, 74) * 6.28, spot = { line, letter: line * WORDS[0].length + i };
        puffs.push({ ...spot, x: x + px, y: py - 0.5, z: 0, size: 0.105 + 0.075 * hash(seed, 72) });
        puffs.push({ ...spot, x: x + px + 0.1 * Math.cos(turn), y: py - 0.5 + 0.08 * Math.sin(turn), z: 0.05, size: 0.05 + 0.055 * hash(seed, 75) });
      }
      x += wide + GAP;
    }
    widths.push(x - GAP);
  });
  const white = matte("#ffffff", { fog: false });
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), white, puffs.length);
  mesh.frustumCulled = false;
  const group = new Group().add(mesh), one = new Object3D();
  return {
    group,
    /** How wide it is, with letters 1 tall. */
    wide: Math.max(...widths),
    light(mood, isDark) {
      white.color.set(isDark ? "#d5e0f7" : "#ffffff");
      white.emissive.set(isDark ? "#46587f" : mood.cloud[0]);
    },
    /** Letters float up and down one after another while their puffs swell and shift. */
    move(time) {
      puffs.forEach(({ line, letter, x, y, z, size }, i) => {
        const left = -widths[line] / 2, down = (0.5 - line) * LINE;
        const phase = hash(i, 71) * 6.28, swell = size * (1 + 0.16 * Math.sin(time * 0.7 + phase));
        one.position.set(
          left + x + 0.05 * Math.sin(time * 0.3 + letter * 1.7) + 0.018 * Math.sin(time * 0.5 + phase),
          down + y + 0.06 * Math.sin(time * 0.45 - letter * 0.6) + 0.018 * Math.cos(time * 0.6 + phase),
          z + (hash(i, 73) - 0.5) * 0.1,
        );
        one.rotation.y = phase;
        one.scale.set(swell * 1.25, swell * 0.85, swell); // wide and flat, like the other clouds
        one.updateMatrix();
        mesh.setMatrixAt(i, one.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
