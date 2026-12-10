/**
 * The "year ring": 365 day tiles laid out like a learning-streak calendar
 * (53 week columns × 7 days) and wrapped into a ring. As the visitor scrolls,
 * the streak lights the year up in the Skill 365 logo gradient, then every
 * tile flies across and rebuilds itself as the Skill 365 wordmark in 3D, with
 * the play mark landing as the dot of the "i".
 *
 * This file imports three.js, so it is only loaded with a dynamic import()
 * from HeroScene. Nothing here runs on the server.
 */
import * as THREE from "three";

export interface YearRingOptions {
  /** No idle motion and no fly-in: the scene only moves when the visitor scrolls. */
  reducedMotion: boolean;
  /** Called when the streak reaches a new day (1–365) or the story moves to a new step (0–3). */
  onChange?: (state: { day: number; step: number }) => void;
}

export interface YearRingHandle {
  /** 0 → 1: how far the visitor has scrolled through the hero. */
  setProgress: (p: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
}

const DAYS = 365;
const PER = 4; // each day tile is 2×2 small cubes, which spread out into logo pixels
const N = DAYS * PER;
const WEEKS = 53;
const RADIUS = 2.15;
const ROW = 0.19;
const GRADIENT = ["#0fb3f2", "#3b5bfd", "#8b3cf7"].map((c) => new THREE.Color(c));
const FONT_URL = "/fonts/montserrat-800-latin.woff2";

const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const ease = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const out3 = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const rand = (s: number) => {
  const v = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function gradientAt(t: number, out: THREE.Color): THREE.Color {
  const x = clamp(t) * 2;
  const i = Math.min(Math.floor(x), 1);
  return out.copy(GRADIENT[i]).lerp(GRADIENT[i + 1], x - i);
}

/** Loads the logo's typeface (Montserrat ExtraBold, self-hosted). Falls back quietly. */
export async function loadLogoFont(): Promise<void> {
  try {
    const face = new FontFace("S365Logo", `url(${FONT_URL}) format("woff2")`, { weight: "800" });
    await face.load();
    document.fonts.add(face);
  } catch {
    // The fallback font still spells the logo.
  }
}

interface LogoTarget {
  cell: number;
  pts: { pos: THREE.Vector3; col: THREE.Color }[];
  tri: { pos: THREE.Vector3; size: number };
}

/** Draws the wordmark on a canvas and samples it into cube positions and colours. */
function sampleLogo(): LogoTarget {
  const W = 640;
  const H = 520;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = '800 190px "S365Logo", "Montserrat", "Arial Black", sans-serif';
  g.textBaseline = "alphabetic";
  // "Skıll" with a dotless i: the play mark becomes the dot of the i, as in the logo.
  const wSk = g.measureText("Sk").width;
  const wI = g.measureText("ı").width;
  const wWord = g.measureText("Skıll").width;
  const x0 = (W - wWord) / 2;
  const y1 = 250;
  g.fillStyle = "#f2f3ff";
  g.fillText("Skıll", x0, y1);
  const w365 = g.measureText("365").width;
  const x2 = (W - w365) / 2;
  const lg = g.createLinearGradient(x2, 0, x2 + w365, 0);
  lg.addColorStop(0, "#0fb3f2");
  lg.addColorStop(0.5, "#3b5bfd");
  lg.addColorStop(1, "#8b3cf7");
  g.fillStyle = lg;
  g.fillText("365", x2, 440);
  const tri = { x: x0 + wSk + wI / 2 + 6, y: y1 - 175, w: 70 };
  const img = g.getImageData(0, 0, W, H).data;

  const grab = (step: number) => {
    const pts: { x: number; y: number; r: number; g: number; b: number }[] = [];
    for (let y = step / 2; y < H; y += step)
      for (let x = step / 2; x < W; x += step) {
        const k = ((y | 0) * W + (x | 0)) * 4;
        if (img[k + 3] > 140) pts.push({ x, y, r: img[k] / 255, g: img[k + 1] / 255, b: img[k + 2] / 255 });
      }
    return pts;
  };
  // Pick the grid size that gives about two cubes deep for every logo pixel.
  let lo = 3;
  let hi = 30;
  let step = 10;
  let pts = grab(step);
  for (let i = 0; i < 18; i++) {
    step = (lo + hi) / 2;
    pts = grab(step);
    if (pts.length > N / 2) lo = step;
    else hi = step;
  }
  let minX = 1e9;
  let maxX = -1e9;
  let minY = 1e9;
  let maxY = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  minY = Math.min(minY, tri.y - tri.w / 2);
  const s = Math.min(3.7 / (maxX - minX), 3.1 / (maxY - minY));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const toWorld = (x: number, y: number) => new THREE.Vector3((x - cx) * s, -(y - cy) * s, 0);
  return {
    cell: step * s,
    pts: pts.map((p) => ({ pos: toWorld(p.x, p.y), col: new THREE.Color().setRGB(p.r, p.g, p.b, THREE.SRGBColorSpace) })),
    tri: { pos: toWorld(tri.x, tri.y), size: tri.w * s },
  };
}

function playMarkGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const r = 0.09;
  const P = [new THREE.Vector2(-0.42, 0.5), new THREE.Vector2(0.5, 0), new THREE.Vector2(-0.42, -0.5)];
  P.forEach((p, i) => {
    const a = p.clone().add(P[(i + 2) % 3].clone().sub(p).setLength(r * 1.8));
    const b = p.clone().add(P[(i + 1) % 3].clone().sub(p).setLength(r * 1.8));
    if (i === 0) shape.moveTo(a.x, a.y);
    else shape.lineTo(a.x, a.y);
    shape.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.center();
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    gradientAt(((pos.getX(i) + 0.55) / 1.1) * 0.6 + ((0.55 - pos.getY(i)) / 1.1) * 0.4, c);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

interface Item {
  day: number;
  a: number;
  week: number;
  dow: number;
  sx: number;
  sy: number;
  from: THREE.Vector3;
  delay: number;
  level: number;
  arc: number;
  spin: number;
  to: THREE.Vector3;
  col: THREE.Color;
  mdelay: number;
}

export function createYearRing(container: HTMLElement, opts: YearRingOptions): YearRingHandle {
  const reduce = opts.reducedMotion;
  const logo = sampleLogo();
  const small = container.clientWidth < 640;

  const renderer = new THREE.WebGLRenderer({ antialias: window.devicePixelRatio < 2, alpha: true, powerPreference: "high-performance" });
  // Cap the pixel ratio: sharp enough, and kind to mid-range phones.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x5a4bd6, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.7);
  key.position.set(3, 4, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0x8b3cf7, 10, 14, 1.4);
  rim.position.set(-3, -1.5, -2);
  scene.add(rim);
  const rig = new THREE.Group();
  scene.add(rig);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.1 });
  const cubes = new THREE.InstancedMesh(boxGeo, boxMat, N);
  cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rig.add(cubes);

  const M = logo.pts.length;
  const layers = Math.ceil(N / M);
  const items: Item[] = [];
  for (let i = 0; i < N; i++) {
    const day = Math.floor(i / PER);
    const sub = i % PER;
    const week = Math.floor(day / 7);
    items.push({
      day,
      a: (week / WEEKS) * Math.PI * 2,
      week,
      dow: day % 7,
      sx: sub & 1 ? 1 : -1,
      sy: sub & 2 ? 1 : -1,
      from: new THREE.Vector3(rand(i) - 0.5, rand(i + 99) - 0.5, rand(i + 199) - 0.5).normalize().multiplyScalar(4 + rand(i + 7) * 5),
      delay: rand(day + 3) * 0.9 + (week / WEEKS) * 0.5,
      // Like a contribution calendar: most days lit a little, some a lot, a few skipped.
      level: rand(day + 42) < 0.12 ? 0 : 0.35 + rand(day + 17) * 0.65,
      arc: 0.6 + rand(i + 5) * 1.6,
      spin: rand(i + 11) * 6 - 3,
      to: new THREE.Vector3(),
      col: new THREE.Color(),
      mdelay: 0,
    });
  }
  // Pair ring cubes with logo pixels left to right, so the year sweeps across into the word.
  const ringOrder = items.map((_, i) => i).sort((p, q) => Math.sin(items[p].a) - Math.sin(items[q].a) || p - q);
  const logoOrder = Array.from({ length: N }, (_, k) => ({ k, x: logo.pts[k % M].pos.x + rand(k) * 0.3 })).sort((p, q) => p.x - q.x);
  ringOrder.forEach((ri, n) => {
    const k = logoOrder[n].k;
    const p = logo.pts[k % M];
    const it = items[ri];
    it.to.copy(p.pos);
    it.to.z = (Math.floor(k / M) - (layers - 1) / 2) * logo.cell;
    it.col = p.col;
    it.mdelay = n / N;
  });

  const markGeo = playMarkGeometry();
  const markMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.2 });
  const mark = new THREE.Mesh(markGeo, markMat);
  rig.add(mark);

  const glowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(91,110,255,.6)");
    r.addColorStop(0.5, "rgba(139,60,247,.18)");
    r.addColorStop(1, "rgba(139,60,247,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true });
  const glow = new THREE.Sprite(glowMat);
  glow.position.z = -0.5;
  rig.add(glow);

  // ── Input: scroll drives the story, a sideways drag spins it, the pointer tilts it ──
  let progress = 0;
  let shown = 0; // smoothed progress
  let yaw = 0;
  let yawVel = 0;
  let dragging = false;
  let lastX = 0;
  const pointer = new THREE.Vector2();
  const tilt = new THREE.Vector2();
  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    yawVel = 0;
  };
  const onMove = (e: PointerEvent) => {
    const r = container.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      yawVel = dx * 0.008;
      yaw += yawVel;
    }
  };
  const onUp = () => {
    dragging = false;
  };
  const onLeave = () => pointer.set(0, 0);
  container.addEventListener("pointerdown", onDown);
  container.addEventListener("pointermove", onMove, { passive: true });
  container.addEventListener("pointerleave", onLeave);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  const view = { aspect: 1, zRing: 8, zLogo: 8 };
  const fit = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    view.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(18));
    view.zRing = Math.max(view.aspect < 0.9 ? 8 : 7.4, 2.75 / (t * view.aspect));
    view.zLogo = Math.max(view.aspect < 0.9 ? 6.2 : 7.4, 2.0 / (t * view.aspect), 2.1 / t);
    camera.updateProjectionMatrix();
  };

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const lit = new THREE.Color();
  const base = new THREE.Color("#30364f");
  const white = new THREE.Color(1, 1, 1);
  const tmp = new THREE.Vector3();
  const ringP = new THREE.Vector3();
  let time = 0;
  let intro = reduce ? 1 : 0;
  let lastT = performance.now();
  let lastDay = -1;
  let lastStep = -1;
  let raf = 0;
  let running = false;
  let disposed = false;

  function draw() {
    const p = shown;
    const streak = clamp(p / 0.42);
    const m = ease((p - 0.46) / 0.3);
    const settled = clamp((p - 0.8) / 0.12);
    const head = streak * DAYS;

    if (!dragging) {
      yaw += yawVel;
      yawVel *= 0.94;
      if (m > 0.5) yaw *= 0.97; // the logo eases back to face the visitor
    }
    if (reduce) tilt.set(0, 0);
    else tilt.lerp(pointer, 0.05);
    const ringAngle = (reduce ? 0.6 : time * 0.12) + p * 3.2;
    rig.rotation.set(0.42 * (1 - m) + tilt.y * 0.2, yaw + tilt.x * 0.3 * (1 - m * 0.6), -0.12 * (1 - m));
    camera.position.set(0, 0, view.zRing + (view.zLogo - view.zRing) * m);

    for (let i = 0; i < N; i++) {
      const it = items[i];
      const k = out3((intro * 1.6 - it.delay) / 0.9);
      const a = it.a + ringAngle;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const isLit = it.day < head && it.level > 0;
      const front = streak < 1 ? Math.max(0, 1 - Math.abs(it.day - head) / 6) : 0;
      const push = isLit ? 0.06 * it.level + front * 0.14 : 0;
      const off = 0.038;
      ringP.set(sa * (RADIUS + push) + ca * it.sx * off, (3 - it.dow) * ROW + it.sy * off, ca * (RADIUS + push) - sa * it.sx * off);
      ringP.lerpVectors(it.from, ringP, k);
      // Each cube leaves on its own beat, arcs towards the camera and lands in the word.
      const mi = ease(m * 1.5 - it.mdelay * 0.5);
      tmp.copy(it.to);
      if (settled > 0 && !reduce) tmp.z += Math.sin(time * 2 + it.to.x * 1.6) * 0.04 * settled;
      dummy.position.lerpVectors(ringP, tmp, mi);
      const fly = Math.sin(Math.PI * mi);
      dummy.position.z += fly * it.arc;
      dummy.rotation.set((1 - k) * it.spin + fly * it.spin, a * (1 - mi) + (1 - k) * 3, fly * it.spin * 0.5);
      const sRing = 0.068 * k * (1 + front * 0.35);
      const sLogo = logo.cell * 0.9;
      const sz = 0.05 * k;
      dummy.scale.set(sRing + (sLogo - sRing) * mi, sRing + (sLogo - sRing) * mi, sz + (sLogo - sz) * mi);
      dummy.updateMatrix();
      cubes.setMatrixAt(i, dummy.matrix);

      if (isLit) {
        gradientAt(it.week / (WEEKS - 1), lit);
        col.copy(base).lerp(lit, 0.6 + it.level * 0.4);
        if (front) col.lerp(white, front * 0.4);
      } else {
        col.copy(base);
      }
      col.lerp(it.col, mi);
      cubes.setColorAt(i, col);
    }
    cubes.instanceMatrix.needsUpdate = true;
    if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;

    // The play mark: the centre of the ring, then the dot on the i.
    const mk = out3(intro * 1.4 - 0.3);
    const ringS = small ? 1.05 : 1.15;
    mark.position.lerpVectors(tmp.set(0, reduce ? 0 : Math.sin(time * 1.1) * 0.07, 0.15 * m), logo.tri.pos, m);
    mark.position.z += Math.sin(Math.PI * m) * 1.4;
    mark.scale.setScalar(Math.max(0.001, mk * (ringS + (logo.tri.size - ringS) * m)));
    mark.rotation.set(0, (reduce ? -0.25 : Math.sin(time * 0.7) * 0.45) * (1 - m) + Math.PI * 2 * m, 0);
    glow.scale.setScalar(3.6 + m * 2.4);
    glowMat.opacity = clamp(intro * 1.4 - 0.3) * (0.9 - m * 0.3);

    renderer.render(scene, camera);

    const day = Math.max(1, Math.ceil(head));
    const step = p < 0.04 ? 0 : p < 0.44 ? 1 : p < 0.8 ? 2 : 3;
    if (opts.onChange && (day !== lastDay || step !== lastStep)) {
      lastDay = day;
      lastStep = step;
      opts.onChange({ day, step });
    }
  }

  function frame() {
    raf = 0;
    if (disposed || !running) return;
    const now = performance.now();
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    if (!reduce) time += dt;
    intro = reduce ? 1 : Math.min(1, intro + dt / 2.4);
    shown += (progress - shown) * (reduce ? 1 : Math.min(1, dt * 9));
    draw();
    raf = requestAnimationFrame(frame);
  }

  function setActive(next: boolean) {
    if (disposed || next === running) return;
    running = next;
    if (running) {
      lastT = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const ro = new ResizeObserver(() => {
    fit();
    if (!running) draw();
  });
  ro.observe(container);
  fit();
  setActive(true);

  return {
    setProgress(p) {
      progress = clamp(p);
    },
    setActive,
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      boxGeo.dispose();
      boxMat.dispose();
      markGeo.dispose();
      markMat.dispose();
      glowTex.dispose();
      glowMat.dispose();
      cubes.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
