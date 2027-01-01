import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { SceneApi } from "./types";

/** A telephone exchange at night. One cord is your question; each named line is a model that can pick up. */
export type Exchange = SceneApi & {
  plug(line: number | null): void;
  busy(lines: boolean[]): void;
  scroll(p: number): void;
  /** Called every frame with each plate's box on screen, so real buttons can sit over them. */
  onPlace: ((line: number, x: number, y: number, w: number, h: number) => void) | null;
};

const AMBER = new THREE.Color("#ffab4a"), GREEN = new THREE.Color("#7fe3a0"), RED = new THREE.Color("#ff5b45"), DIM = new THREE.Color("#3a2712");
const CORDS = ["#8c2f26", "#2f5a4a", "#c9b48a", "#a8742c", "#2c4460", "#5b5f63"];
const STEP = 0.34;

function glow() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "#fff"); r.addColorStop(0.25, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function plate(text: string) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 112;
  const g = c.getContext("2d")!;
  g.fillStyle = "#d9cfb8"; g.fillRect(0, 0, 512, 112);
  g.strokeStyle = "#8a7c60"; g.lineWidth = 4; g.strokeRect(9, 9, 494, 94);
  g.fillStyle = "#1a1712"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `600 58px ${getComputedStyle(document.body).getPropertyValue("--f-sans") || "sans-serif"}`;
  g.fillText(text, 256, 60, 460);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function braid(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  g.fillStyle = color; g.fillRect(0, 0, 32, 32);
  g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 5;
  for (let i = -32; i < 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 32); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 2); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A hanging cord: out of the jack, down under its own weight, and back in. */
const hang = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => new THREE.CatmullRomCurve3([
  a.clone(), a.clone().add(new THREE.Vector3(0, -0.05, 0.3)),
  a.clone().lerp(b, 0.25).add(new THREE.Vector3(0, -sag * 0.8, 0.42)),
  a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -sag, 0.46)),
  a.clone().lerp(b, 0.75).add(new THREE.Vector3(0, -sag * 0.8, 0.42)),
  b.clone().add(new THREE.Vector3(0, -0.05, 0.3)), b.clone(),
]);

export function makeExchange(names: string[], night = "#070605", bulbLight = "#ffc98a") {
  return (canvas: HTMLCanvasElement, small: boolean): Exchange => {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(night);
    const fog = scene.fog = new THREE.Fog(night, 6, 15);
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture; scene.environmentIntensity = 0.16;
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 40);

    const key = new THREE.SpotLight(bulbLight, 95, 16, 0.62, 0.9, 1.7);
    key.position.set(2.6, 4.4, 4.6); key.target.position.set(0.1, -0.1, 0);
    const rim = new THREE.DirectionalLight("#6f93b8", 0.5);
    rim.position.set(-6, 1, 3);
    scene.add(key, key.target, rim);

    // The board: bakelite strips, one per row of jacks
    const cols = small ? 29 : 47, rows = 17;
    const strip = new THREE.MeshStandardMaterial({ color: "#1b1613", roughness: 0.42, metalness: 0.15 });
    const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(cols * STEP + 1, STEP * 0.95, 0.16), strip, rows);
    const m = new THREE.Matrix4();
    for (let r = 0; r < rows; r++) strips.setMatrixAt(r, m.makeTranslation(0, (r - (rows - 1) / 2) * STEP, -0.08));
    scene.add(strips);

    // Named lines sit in the middle, two or three across
    const across = names.length > 4 && !small ? 3 : 2, tall = Math.ceil(names.length / across);
    const at = names.map((_, i) => {
      const row = Math.floor(i / across), inRow = Math.min(across, names.length - row * across);
      return new THREE.Vector3((i % across - (inRow - 1) / 2) * 4 * STEP, ((tall - 1) / 2 - row) * 4 * STEP, 0);
    });
    const taken = (x: number, y: number) => at.some((p) => Math.abs(p.x - x) < STEP * 1.9 && Math.abs(p.y - y) < STEP * 1.6);

    const spots: THREE.Vector3[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * STEP, y = (r - (rows - 1) / 2) * STEP;
      if (!taken(x, y)) spots.push(new THREE.Vector3(x, y, 0));
    }
    const brass = new THREE.MeshStandardMaterial({ color: "#b98a45", roughness: 0.28, metalness: 1, envMapIntensity: 3 });
    const hole = new THREE.MeshBasicMaterial({ color: "#020202" });
    const jacks = new THREE.InstancedMesh(new THREE.TorusGeometry(0.062, 0.02, 6, small ? 12 : 18), brass, spots.length);
    const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 12), hole, spots.length);
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), spots.length);
    spots.forEach((p, i) => {
      jacks.setMatrixAt(i, m.makeTranslation(p.x, p.y - 0.03, 0.01));
      holes.setMatrixAt(i, m.makeTranslation(p.x, p.y - 0.03, 0.006));
      lamps.setMatrixAt(i, m.makeTranslation(p.x, p.y + 0.105, 0.01));
      lamps.setColorAt(i, DIM);
    });
    scene.add(jacks, holes, lamps);

    const tex = glow();
    const halo = (size: number, color: THREE.ColorRepresentation) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
      s.scale.setScalar(size);
      return s;
    };

    // Named lines: enamel plate, big jack, big lamp
    const panel = new THREE.MeshStandardMaterial({ color: "#26201b", roughness: 0.35, metalness: 0.2 });
    const lines = names.map((name, i) => {
      const p = at[i], g = new THREE.Group();
      g.position.copy(p);
      const back = new THREE.Mesh(new THREE.BoxGeometry(STEP * 3.6, STEP * 2.8, 0.06), panel);
      back.position.z = 0.02;
      const label = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.22), new THREE.MeshStandardMaterial({ map: plate(name), roughness: 0.5 }));
      label.position.set(0, 0.27, 0.056);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.036, 12, 32), brass);
      ring.position.set(0, -0.14, 0.06);
      const pit = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), hole);
      pit.position.set(0, -0.14, 0.054);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ toneMapped: false }));
      bulb.position.set(0.38, -0.14, 0.07);
      const light = halo(0.55, AMBER);
      light.position.set(0.38, -0.14, 0.12);
      g.add(back, label, ring, pit, bulb, light);
      scene.add(g);
      return { jack: p.clone().add(new THREE.Vector3(0, -0.14, 0.06)), bulb, light };
    });

    // Other people's calls: cords already up
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const plugGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.24, 14).rotateX(Math.PI / 2);
    const sleeve = new THREE.MeshStandardMaterial({ color: "#100e0d", roughness: 0.35 });
    const mats = CORDS.map((c) => new THREE.MeshStandardMaterial({ map: braid(c), roughness: 0.8 }));
    const calls: { curve: THREE.Curve<THREE.Vector3>; dot: THREE.Sprite; at: number; speed: number }[] = [];
    for (let i = 0; i < 400 && calls.length < (small ? 7 : 15); i++) {
      const a = spots[Math.floor(rnd() * spots.length)], want = 1.2 + rnd() * 2.6;
      const b = spots.reduce((best, s) => Math.abs(Math.abs(s.x - a.x) - want) + Math.abs(s.y - a.y) < Math.abs(Math.abs(best.x - a.x) - want) + Math.abs(best.y - a.y) ? s : best);
      const curve = hang(a, b, 0.5 + rnd() * 0.9);
      // No cord hangs in front of a name
      if (curve.getPoints(24).some((c) => at.some((q) => Math.abs(c.x - q.x) < 0.95 && c.y > q.y - 0.15 && c.y < q.y + 0.72))) continue;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, small ? 28 : 44, 0.034, 7), mats[i % mats.length]);
      scene.add(tube);
      for (const e of [a, b]) { const p = new THREE.Mesh(plugGeo, sleeve); p.position.set(e.x, e.y - 0.03, 0.13); scene.add(p); }
      const dot = halo(0.16, AMBER);
      scene.add(dot);
      calls.push({ curve, dot, at: rnd(), speed: 0.1 + rnd() * 0.14 });
    }

    // Your call: one bone-white cord that moves
    const SEG = small ? 34 : 52, SIDES = 8;
    const mine = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), SEG, 0.045, SIDES), new THREE.MeshStandardMaterial({ map: braid("#efe6d2"), roughness: 0.7, emissive: "#6b4a1e", emissiveIntensity: 0.35 }));
    mine.frustumCulled = false;
    const myPlug = new THREE.Group();
    myPlug.add(new THREE.Mesh(plugGeo, brass), new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12).rotateX(Math.PI / 2).translate(0, 0, -0.18), brass));
    myPlug.scale.setScalar(1.35);
    const pulses = [0, 0.33, 0.66].map((o) => { const s = halo(0.34, "#ffe2ae"); scene.add(s); return { s, o }; });
    scene.add(mine, myPlug);

    const foot = new THREE.Vector3(0, -3.4, 1.9), rest = new THREE.Vector3(0, -1.75, 1.15);
    const head = rest.clone(), from = rest.clone(), to = rest.clone();
    let k = 1, target: number | null = null, seated = false, isBusy = names.map(() => false);
    let p = 0, pAim = 0, aspect = 1, cw = 1, ch = 1, mx = 0, my = 0, cx = 0, cy = 0;
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
    addEventListener("pointermove", move, { passive: true });

    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, () => new THREE.Vector3()));
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    function drawCord(t: number) {
      const [a, b, c, d, e] = curve.points;
      a.copy(foot);
      b.lerpVectors(foot, head, 0.33).add(v.set(Math.sin(t * 0.7) * 0.04, -0.12, 0.35));
      c.lerpVectors(foot, head, 0.7).add(v.set(Math.sin(t * 0.9) * 0.03, -0.22, 0.42));
      d.copy(head).add(v.set(0, -0.05, 0.42));
      e.copy(head).add(v.set(0, 0, 0.16));
      curve.updateArcLengths();
      const f = curve.computeFrenetFrames(SEG, false), pos = mine.geometry.attributes.position, nor = mine.geometry.attributes.normal;
      for (let i = 0; i <= SEG; i++) {
        curve.getPointAt(i / SEG, v);
        for (let j = 0; j <= SIDES; j++) {
          const a2 = (j / SIDES) * Math.PI * 2, s = Math.sin(a2), co = -Math.cos(a2), q = i * (SIDES + 1) + j;
          n.set(0, 0, 0).addScaledVector(f.normals[i], co).addScaledVector(f.binormals[i], s);
          nor.setXYZ(q, n.x, n.y, n.z);
          pos.setXYZ(q, v.x + n.x * 0.045, v.y + n.y * 0.045, v.z + n.z * 0.045);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    }

    const col = new THREE.Color();
    const a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
    const api: Exchange = {
      onPlace: null,
      plug(i) {
        if (i === target) return;
        from.copy(head); to.copy(i === null ? rest : lines[i].jack); target = i; k = 0; seated = false;
      },
      busy(b) { isBusy = b; },
      scroll(x) { pAim = x; },
      resize(w, h) {
        cw = w; ch = h; aspect = w / h;
        renderer.setSize(w, h, false);
        cam.aspect = aspect;
        // Wide screens keep the text on the left, so the lines sit right of centre
        if (aspect > 1.15) cam.setViewOffset(w, h, -w * 0.2, 0, w, h); else cam.setViewOffset(w, h, 0, aspect < 0.7 ? -h * 0.17 : 0, w, h);
        cam.updateProjectionMatrix();
      },
      frame(t, dt) {
        p += (pAim - p) * Math.min(1, dt * 5);
        cx += (mx - cx) * Math.min(1, dt * 3); cy += (my - cy) * Math.min(1, dt * 3);
        const far = aspect > 1.15 ? 7.2 : Math.min(13, 5.4 / Math.max(aspect, 0.45));
        fog.near = far - 1.2; fog.far = far + 7.8;
        const ang = -0.46 + p * 0.5 + cx * 0.16 + Math.sin(t * 0.18) * 0.025;
        const dist = far - p * 0.3;
        cam.position.set(Math.sin(ang) * dist, -0.9 + p * 0.9 - cy * 0.35, Math.cos(ang) * dist);
        cam.lookAt(0, -0.1, 0);

        if (k < 1) {
          k = Math.min(1, k + dt / 0.72);
          const q = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
          head.lerpVectors(from, to, q); head.z += Math.sin(q * Math.PI) * 0.75;
          seated = k === 1 && target !== null;
        } else if (target === null) head.y = rest.y + Math.sin(t * 1.1) * 0.03;
        myPlug.position.copy(head).add(v.set(0, 0, 0.16));
        drawCord(t);

        const live = seated && target !== null && !isBusy[target];
        pulses.forEach(({ s, o }) => {
          s.visible = live;
          if (live) { curve.getPointAt((t * 0.55 + o) % 1, s.position); s.position.z += 0.05; }
        });
        lines.forEach((l, i) => {
          const on = seated && target === i;
          col.copy(isBusy[i] ? RED : on ? GREEN : AMBER);
          const level = isBusy[i] ? 0.65 + 0.35 * Math.sin(t * 7) : on ? 1 : 0.28;
          l.bulb.material.color.copy(col).multiplyScalar(0.35 + level * 1.3);
          l.light.material.color.copy(col); l.light.material.opacity = level;
          l.light.scale.setScalar(on ? 0.95 : 0.55);
        });
        calls.forEach((c) => { c.curve.getPointAt((c.at + t * c.speed) % 1, c.dot.position); c.dot.position.z += 0.04; });
        for (let i = 0; i < 6; i++) { // a few far lamps wake or sleep each frame
          const q = Math.floor(Math.random() * spots.length);
          lamps.setColorAt(q, Math.random() < 0.12 ? AMBER : DIM);
        }
        lamps.instanceColor!.needsUpdate = true;
        renderer.render(scene, cam);
        if (api.onPlace) at.forEach((q, i) => {
          a3.set(q.x - STEP * 1.8, q.y + STEP * 1.4, 0.05).project(cam); b3.set(q.x + STEP * 1.8, q.y - STEP * 1.4, 0.05).project(cam);
          const x = (a3.x + 1) / 2 * cw, y = (1 - a3.y) / 2 * ch;
          api.onPlace!(i, x, y, (b3.x + 1) / 2 * cw - x, (1 - b3.y) / 2 * ch - y);
        });
      },
      dispose() {
        removeEventListener("pointermove", move);
        scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
        env.dispose(); pm.dispose(); tex.dispose(); renderer.dispose();
      },
    };
    return api;
  };
}
