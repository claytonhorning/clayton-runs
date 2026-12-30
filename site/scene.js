// Draws the month: a place that starts over on the 1st. Each day of building adds a step to its cabin, and each day of
// running raises the mountains behind it by the miles run. Day in light mode, night in dark mode.
import {
  BufferAttribute, BufferGeometry, CircleGeometry, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Raycaster, Scene, Vector2,
  WebGLRenderer,
} from "three";
import { hash, mix, PIECES, smooth } from "./kit.js";
import { skyFace } from "./face.js";
import { skyName } from "./name.js";
import bariloche from "./places/bariloche.js";
import coast from "./places/coast.js";
import lofoten from "./places/lofoten.js";
import milford from "./places/milford.js";

const PLACES = { bariloche, coast, lofoten, milford };
const EYE_Z = 27;

function stars() {
  const points = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    const turn = (hash(i, 61) - 0.5) * 2.6, up = 0.05 + hash(i, 62) * 0.75;
    points.set([150 * Math.sin(turn) * Math.cos(up), 150 * Math.sin(up), EYE_Z - 150 * Math.cos(turn) * Math.cos(up)], i * 3);
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(points, 3));
  return new Points(geometry, new PointsMaterial({ color: "#dfe8fb", size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
}

/**
 * `button` is kept over the sun or moon, and the name clear of the `header`. It starts at night when `isDark` is true.
 */
export function start(canvas, { header, button, isDark }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // only needed while something is being built

  const scene = new Scene();
  scene.fog = new Fog("#ffffff");
  const camera = new PerspectiveCamera(46, 1, 1, 240);
  const hemi = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(-24, 26, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 30, bottom: -26, near: 1, far: 90 });
  sun.shadow.normalBias = 0.06;
  const night = stars();
  const orb = new Mesh(new CircleGeometry(4.6, 48), new MeshBasicMaterial({ fog: false }));
  const name = skyName(), face = skyFace();
  scene.add(hemi, sun, night, orb, name.group, face.group);

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const look = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
  const now = { build: 0, run: 0 }, goal = { build: 0, run: 0 };
  const made = {}, ray = new Raycaster(), marked = new Map();
  let place, mood, planned = false, markKey = "";
  const free = { left: 0, right: 0, below: 0 }; // the room the header leaves for the name, in pixels
  let lift = 0, width = 1, height = 1, visible = true, frame = 0, clock = 20, last = 0;

  function arrange() {
    place.build(now.build, mood, planned);
    place.grow(now.run, mood, planned);
    renderer.shadowMap.needsUpdate = true;
  }

  /** Moves towards the month being shown, a few days of work a second. */
  function work(step) {
    if (now.build === goal.build && now.run === goal.run) return;
    for (const [key, speed] of [["build", 6], ["run", Math.max(1.8, goal.run / 4)]]) {
      const left = goal[key] - now[key];
      now[key] = Math.abs(left) <= speed * step ? goal[key] : now[key] + Math.sign(left) * speed * step;
    }
    arrange();
  }

  function draw() {
    if (!place) return;
    place.move(clock);
    // Tall windows stand further back, so the whole cabin fits.
    const { wide, tall } = place.camera, t = smooth(0.6, 1.3, camera.aspect);
    const [x, y] = wide.look.map((value, i) => mix(tall.look[i], value, t));
    camera.position.set(x + look.x * 0.9 + 0.3 * Math.sin(clock * 0.07), mix(tall.y, wide.y, t) - look.y * 0.4, mix(tall.z, wide.z, t));
    camera.lookAt(x + look.x * 0.2, y, -8);
    camera.updateMatrixWorld();
    // In open sky, clear of the peak and the buttons, whatever the shape of the window.
    const far = 130, high = Math.tan((camera.fov * Math.PI) / 360);
    /** Hangs something in the sky at a point of the window, from -1 to 1 each way. */
    const hang = (object, across, up) => {
      object.position.set(across * high * camera.aspect, (up - (2 * lift) / height) * high, -1).multiplyScalar(far).applyQuaternion(camera.quaternion).add(camera.position);
      object.quaternion.copy(camera.quaternion);
    };
    // The name, in two lines, with the face beside it: between the two sides of the header, or below it where that is too narrow.
    const unit = (2 * high * far) / height; // a pixel, that far away
    const beside = free.right - free.left > (height < 560 ? 260 : 400);
    const [from, to] = beside ? [free.left, free.right] : [14, width - 14];
    const small = width < 900 && height < 704; // little room for the name above the mountains
    const faceTall = beside ? Math.min(112, height * 0.2) : Math.min(140, 62 + width * 0.1, height * (small ? 0.135 : 1)), faceWide = faceTall * face.wide, gap = width < 420 ? 22 : 34;
    const nameWide = Math.min(beside || small ? faceTall * 3.4 : 420, to - from - faceWide - gap), letter = nameWide / name.wide;
    const top = beside ? Math.min(20, height * 0.03) : free.below + 14, left = (from + to - nameWide - gap - faceWide) / 2;
    const middle = top + faceTall / 2, sway = 5 * Math.sin(clock * 0.11);
    const place2d = (x, y) => [((x + sway) / width) * 2 - 1, 1 - (y / height) * 2];
    hang(name.group, ...place2d(left + nameWide / 2, middle));
    hang(face.group, ...place2d(left + nameWide + gap + faceWide / 2, top + faceTall / 2));
    name.group.scale.setScalar(letter * unit);
    face.group.scale.setScalar(faceTall * unit);
    name.move(clock);
    face.move(clock);
    place.clear?.(true); // no other clouds between the letters
    // The sun or moon, below the name.
    const across = mix(0.05, 0.085, t), size = across * height; // as a share of the window's height, and in pixels
    const below = Math.max(middle + letter * 1.5, beside ? top + faceTall * 1.1 : 0) + size / 2;
    const orbX = beside ? 0.3 : 0.02, orbY = Math.min(mix(0.48, 0.7, t), 1 - (below / height) * 2);
    hang(orb, orbX, orbY);
    orb.scale.setScalar((across * 2 * high * far) / 9.2);
    button.style.cssText = `width: ${size}px; left: ${(orbX + 1) * 50}%; top: ${(1 - orbY) * 50}%`;
    renderer.render(scene, camera);
  }

  function tick(time) {
    frame = requestAnimationFrame(tick);
    const step = Math.min(0.1, Math.max(0, time - last) / 1000); // the first frame can be stamped before `last`
    last = time;
    clock += step;
    work(step);
    look.x += (pointer.x - look.x) * step * 2;
    look.y += (pointer.y - look.y) * step * 2;
    draw();
  }

  function run() {
    cancelAnimationFrame(frame);
    if (!place) return;
    if (visible && !still.matches) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      work(Infinity);
      draw();
    }
  }

  function light() {
    if (!place) return;
    mood = isDark ? place.NIGHT : place.DAY;
    const [top, horizon] = mood.sky;
    canvas.parentElement.style.background = `linear-gradient(${top}, ${horizon} 50%)`;
    scene.fog.color.set(horizon);
    [scene.fog.near, scene.fog.far] = place.camera.fog;
    hemi.color.set(mood.hemi[0]);
    hemi.groundColor.set(mood.hemi[1]);
    hemi.intensity = mood.hemi[2];
    sun.color.set(mood.sun[0]);
    sun.intensity = mood.sun[1];
    orb.material.color.set(isDark ? "#e8eef8" : "#fff0c4");
    name.light(mood, isDark);
    face.light(mood, isDark);
    night.visible = mood.stars > 0;
    night.material.opacity = mood.stars;
    arrange();
  }

  /** The widest month so far counts, so the name stays put from month to month. */
  function measure() {
    const [month, links] = header.children;
    free.left = Math.max(free.left, month.getBoundingClientRect().right + 24);
    free.right = links.getBoundingClientRect().left - 24;
    free.below = Math.max(free.below, header.getBoundingClientRect().bottom);
  }

  document.fonts.ready.then(measure); // words can change width when the font arrives
  new ResizeObserver(() => {
    ({ clientWidth: width, clientHeight: height } = canvas.parentElement);
    if (!width || !height) return;
    free.left = free.below = 0;
    measure();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Tall windows look up and down more; very wide ones less, so the land reaches the edges.
    const half = 1.13 * Math.min(Math.max(Math.tan((25 * Math.PI) / 180), 0.25 / camera.aspect), 1.05 / camera.aspect);
    camera.fov = (Math.atan(half) * 360) / Math.PI;
    // Lifted a little, so the cabin stands above the cards at the bottom. On a short phone it is lowered, to clear the name.
    lift = height * (width < 640 && height < 704 ? -0.035 : height < 560 ? 0 : 0.06);
    camera.setViewOffset(width, height, 0, lift, width, height);
    draw();
  }).observe(canvas.parentElement);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(canvas);
  still.addEventListener("change", run);
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = (event.clientX / innerWidth) * 2 - 1;
    pointer.y = (event.clientY / innerHeight) * 2 - 1;
  });

  const same = (day, kind, step) => day?.kind === kind && day.step === step;
  const shown = (object) => {
    for (let at = object; at; at = at.parent) if (!at.visible) return false;
    return true;
  };

  /** Brightens the pieces added on these days, and puts the ones before back. */
  function mark(days) {
    const key = days.map(({ kind, step }) => `${kind} ${step}`).join();
    if (key === markKey) return;
    markKey = key;
    for (const [mesh, material] of marked) {
      mesh.material.dispose();
      mesh.material = material;
    }
    marked.clear();
    const runs = new Set(days.filter(({ kind }) => kind === "run").map(({ step }) => step));
    place?.group.traverse((object) => {
      object.userData.mark?.(runs);
      if (!days.some(({ kind, step }) => same(object.userData.day, kind, step))) return;
      object.traverse((mesh) => {
        if (!mesh.isMesh || !mesh.material.emissive) return;
        marked.set(mesh, mesh.material);
        mesh.material = mesh.material.clone();
        mesh.material.color.offsetHSL(0, 0, 0.1);
        if (!mesh.material.emissiveIntensity || mesh.material.emissive.getHex() === 0) {
          mesh.material.emissive.set("#ffb347");
          mesh.material.emissiveIntensity = 0.28;
        }
      });
    });
    if (still.matches || !visible) draw();
  }

  return {
    setDark(value) {
      isDark = value;
      mark([]);
      light();
      draw();
    },
    /**
     * Shows a month in a place, with its days of building, its runs and `goal.days` for the cabin.
     * `levels` is how much of the mountains stands after each run. The cabin is stacked from the ground each
     * time. When `plan` is true, everything still to be earned shows as pale blocks.
     */
    show(id, { days, runs, levels, goalDays, plan }) {
      mark([]);
      const next = (made[id] ??= PLACES[id]());
      if (next !== place) {
        if (place) scene.remove(place.group);
        place = next;
        scene.add(place.group);
      }
      now.build = now.run = 0;
      place.start(goalDays, levels);
      planned = plan;
      goal.build = days < goalDays ? Math.floor((days * PIECES) / goalDays + 1e-9) : PIECES + days - goalDays;
      goal.run = runs;
      measure();
      light();
      run();
    },
    mark,
    /** The day that added whatever is at this point of the window, like { kind: "build", step: 3 }. */
    pick(x, y) {
      if (!place) return null;
      ray.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      const hit = ray.intersectObject(place.group, true).find(({ object }) => shown(object));
      if (!hit) return null;
      const step = hit.object.userData.step?.(hit);
      if (step !== undefined) return step ? { kind: "run", step } : null;
      for (let at = hit.object; at; at = at.parent) if (at.userData.day) return at.userData.day;
      return null;
    },
  };
}
