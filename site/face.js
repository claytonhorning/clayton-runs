// My face, in the sky in clouds: one small puff for each character below, from 0 (dark) to 9 (white), with bigger white
// puffs around it. Every other row is shifted half a step, like bricks.
import { Group, IcosahedronGeometry, Color, InstancedMesh, Object3D } from "three";
import { hash, matte, mix } from "./kit.js";

export const FACE = `

          5  10000110001234
         2  0000000000011122
        000000000000000000022
       20000000000000000000001
      1000000000000000000000000
        640000000000000000000000
    20 996432100000000000000000
    0089988886420000000000000000
   0079988999964222101000000000
   00799888999976655444321000000
  0068887889999888776654421000001
  1048888888999888888765553100000
  0388888888898888888766654200000
  0088888888888888888877766400000
 10798788888888888888777665200000
  04888888888888888887777663000002
  1788899988888888888777665100000
 91589999999888889988877665300000
 33899777889989998888876555200000
 828930000269999964445555454000000
 57700000005999950000000135410000
  7965421002688851000001001542000
 79964443134798633212356423441000
 99964200013599533110002654443000
 99640100014697232400002554442000
 99851130132599422350000155543000
789766655556897334564333566441002
 598777777768985446666566765330002
889777788878985545787777775330011
 698777788789865447888777764210132
 58777888879974437889887764220031
 87777888878984444688988664210132
 8777788877997444268998754310011
  8677787765873111467888643210323
  866676774353001357787642210243
   766665654432222356676533200 4
   65655554554444334566543320
    6665455665555443456644320
    666534554444322136746431
     677302688877520167665311
     77651268774101467856420
      77775344433334667574201
      7777666665444667575310
       777765555555665575320
       78877655666675565310
        7888766666775454310
         87667655675343211
          766776556432211
          55666544211012
             455431001
               3101
`.split("\n").slice(1, -1);

export const LOW = Math.sqrt(3) / 2; // rows are closer together than columns

/** The face in clouds, centered and 1 tall. */
export function skyFace() {
  const wide = Math.max(...FACE.map((row) => row.length)), tall = FACE.length * LOW;
  const at = (column, row) => ({ x: (column + (row % 2) / 2 - wide / 2 + 0.25) / tall, y: 0.5 - ((row + 0.5) * LOW) / tall });
  const filled = (column, row) => (FACE[row]?.[column] ?? " ") !== " ";
  const face = [], fluff = [];
  FACE.forEach((row, j) => [...row].forEach((tone, i) => {
    if (tone === " ") return;
    const spot = at(i, j), down = j / FACE.length;
    face.push({ ...spot, z: 0, size: (0.7 + 0.08 * hash(j, i)) / tall, tone: tone / 9 });
    // Cloud around the outline, thicker towards the chin.
    const edge = !filled(i - 1, j) || !filled(i + 1, j) || !filled(i, j - 1) || !filled(i, j + 1);
    if (!edge || hash(i, j) > 0.62) return;
    const out = 1 + mix(0.02, 0.1, down) + 0.06 * hash(j, i + 5), size = (mix(1.6, 3, down) + 1.6 * hash(j, i)) / tall;
    fluff.push({ x: spot.x * out, y: spot.y * out, z: -0.12, size });
  }));

  // The fluff is the same cloud as the letters. The face is smoother, so its light and dark can be read.
  const cloud = matte("#ffffff", { fog: false }), skin = matte("#ffffff", { fog: false, flatShading: false });
  const many = (puffs, material) => {
    const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, puffs.length);
    mesh.frustumCulled = false;
    return mesh;
  };
  const front = many(face, skin), around = many(fluff, cloud), one = new Object3D();
  const dark = new Color("#6d92c4"), light = new Color("#ffffff"), tint = new Color();
  face.forEach(({ tone }, i) => front.setColorAt(i, tint.lerpColors(dark, light, tone)));
  return {
    group: new Group().add(around, front),
    /** Its width, when 1 tall. */
    wide: wide / tall,
    light(mood, isDark) {
      cloud.color.set(isDark ? "#d5e0f7" : "#ffffff");
      cloud.emissive.set(isDark ? "#46587f" : mood.cloud[0]);
      skin.color.set(isDark ? "#fff0dc" : "#ffffff").multiplyScalar(isDark ? 3.4 : 1.25);
    },
    /** Slow ripples run through it, and the cloud around it swells. Small enough that it stays a face. */
    move(time) {
      for (const [puffs, mesh] of [[face, front], [fluff, around]]) {
        puffs.forEach(({ x, y, z, size }, i) => {
          const swell = z ? size * (1 + 0.16 * Math.sin(time * 0.7 + i * 1.7)) : size;
          one.position.set(x + 0.007 * Math.sin(time * 0.6 + y * 7), y + 0.007 * Math.sin(time * 0.5 + x * 7) + 0.025 * Math.sin(time * 0.35), z);
          if (z) one.scale.set(swell * 1.2, swell * 0.88, swell);
          else one.scale.setScalar(swell);
          one.updateMatrix();
          mesh.setMatrixAt(i, one.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
