import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { wave } from "@/lib/tone";
import type { SceneApi } from "./types";

/** Sand on a steel plate. Each sound shakes the plate its own way, and the sand gathers where the plate stays still. */
export type Sand = SceneApi & {
  /** A standing wave, 1 to 9 on each side. */
  tone(n: number, m: number, mix?: number): void;
  /** How hard the plate shakes, 0 to 1. */
  shake(v: number): void;
  scroll(p: number): void;
};

const G = 160; // cells in the lookup table for one pattern

export function makeSand(canvas: HTMLCanvasElement, small: boolean): Sand {
  const N = small ? 15000 : 42000;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05070a");
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture; scene.environmentIntensity = 0.22;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40);

  const lamp = new THREE.SpotLight("#ffd9a8", 42, 14, 0.5, 0.8, 1.7);
  lamp.position.set(-3.4, 2.1, -2.2);
  const cool = new THREE.DirectionalLight("#7fa6c9", 0.7);
  cool.position.set(4, 2, 3);
  scene.add(lamp, lamp.target, cool);

  // The plate, its stem and the driver under it
  const steel = new THREE.MeshStandardMaterial({ color: "#1c232b", metalness: 0.85, roughness: 0.5 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(3, 0.045, 3), steel);
  top.position.y = -0.03;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(3.03, 0.02, 3.03), new THREE.MeshStandardMaterial({ color: "#c48a55", metalness: 1, roughness: 0.3, envMapIntensity: 3 }));
  edge.position.y = -0.05;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 20), edge.material);
  stem.position.y = -0.4;
  scene.add(top, edge, stem);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.34 + i * 0.2, 0.035, 10, 72).rotateX(Math.PI / 2), steel);
    r.position.y = -0.98 + i * 0.045; rings.push(r); scene.add(r);
  }
  const box = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.62, 0.4, 72), new THREE.MeshStandardMaterial({ color: "#0d1116", metalness: 0.6, roughness: 0.5 }));
  box.position.y = -1.18;
  scene.add(box);

  // Sand
  const pos = new Float32Array(N * 3), tint = new Float32Array(N), px = new Float32Array(N), py = new Float32Array(N);
  for (let i = 0; i < N; i++) { px[i] = Math.random(); py[i] = Math.random(); tint[i] = Math.random(); }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", attr);
  geo.setAttribute("tint", new THREE.BufferAttribute(tint, 1));
  const size = { value: 1 };
  const grain = (flat: boolean) => new THREE.ShaderMaterial({
    uniforms: { size }, transparent: flat, depthWrite: !flat,
    vertexShader: `attribute float tint; uniform float size; varying float vT; varying float vH;
      void main(){ vec3 p=position; vH=p.y; ${flat ? "p.x+=p.y*.9+.012; p.z+=p.y*.6+.008; p.y=.0;" : ""} vT=tint;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*(.7+tint*.6)/-mv.z; }`,
    fragmentShader: flat
      ? `varying float vT; varying float vH; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(0.,0.,0.,.5*(1.-vH*3.)); }`
      : `varying float vT; varying float vH; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); if(d>.5) discard;
         float l=clamp(.5-c.x*.9-c.y*1.1,0.,1.2); vec3 a=mix(vec3(.62,.42,.22),vec3(1.,.86,.62),vT); if(vT>.93) a=vec3(1.);
         gl_FragColor=vec4(a*(.16+l*.95)*(1.+vH*2.),1.);
         #include <colorspace_fragment>
         }`,
  });
  const shade = new THREE.Points(geo, grain(true)), sand = new THREE.Points(geo, grain(false));
  shade.frustumCulled = sand.frustumCulled = false;
  scene.add(shade, sand);

  const f = new Float32Array((G + 1) * (G + 1));
  const table = (n: number, m: number, mix?: number) => { for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) f[y * (G + 1) + x] = wave(x / G, y / G, n, m, mix) / 2; };
  let n0 = 2, m0 = 5, mix0: number | undefined, power = 0.5, aim = 0.5;
  table(n0, m0);

  function step(dt: number) {
    const go = Math.min(dt, 0.033) * 60, lift = power * 0.34;
    for (let i = 0; i < N; i++) {
      let x = px[i], y = py[i];
      const gx = Math.min(G - 1, Math.max(1, (x * G) | 0)), gy = Math.min(G - 1, Math.max(1, (y * G) | 0)), c = gy * (G + 1) + gx;
      const v = f[c], a = Math.abs(v), r = Math.random(), r2 = Math.random();
      if (power > 0.02) {
        // Each grain slides towards the nearest line where the plate is still
        const dx = (f[c + 1] - f[c - 1]) * G / 2, dy = (f[c + G + 1] - f[c - G - 1]) * G / 2;
        const pull = (v * Math.min(0.3, power * 0.12 * go)) / (dx * dx + dy * dy + 8), jit = (0.0045 + a * 0.012) * power * go;
        x += (r - 0.5) * jit - dx * pull;
        y += (r2 - 0.5) * jit - dy * pull;
        if (x < 0.005 || x > 0.995 || y < 0.005 || y > 0.995) { x = Math.random(); y = Math.random(); }
        px[i] = x; py[i] = y;
      }
      const q = i * 3;
      pos[q] = (x - 0.5) * 2.94; pos[q + 2] = (y - 0.5) * 2.94;
      const hop = a * lift * r;
      pos[q + 1] += (hop - pos[q + 1]) * (hop > pos[q + 1] ? 0.5 : 0.25);
    }
    attr.needsUpdate = true;
  }
  for (let i = 0; i < 260; i++) step(0.033);

  let p = 0, pAim = 0, aspect = 1, mx = 0, my = 0, cx = 0, cy = 0;
  const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
  addEventListener("pointermove", move, { passive: true });

  return {
    tone(n, m, mix) { if (n !== n0 || m !== m0 || mix !== mix0) { n0 = n; m0 = m; mix0 = mix; table(n, m, mix); } },
    shake(v) { aim = v; },
    scroll(x) { pAim = x; },
    resize(w, h) {
      aspect = w / h;
      renderer.setSize(w, h, false);
      size.value = (small ? 0.021 : 0.0165) * h * dpr * 1.74;
      cam.aspect = aspect;
      if (aspect > 1.15) cam.setViewOffset(w, h, -w * 0.19, h * 0.07, w, h); else cam.setViewOffset(w, h, 0, -h * 0.13, w, h);
      cam.updateProjectionMatrix();
    },
    frame(t, dt) {
      power += (aim - power) * Math.min(1, dt * 4);
      step(dt);
      p += (pAim - p) * Math.min(1, dt * 5);
      cx += (mx - cx) * Math.min(1, dt * 3); cy += (my - cy) * Math.min(1, dt * 3);
      const d = aspect > 1.15 ? 7 : Math.min(12, 5.6 / Math.max(aspect, 0.45));
      const a = 0.62 + t * 0.03 + cx * 0.35 + p * 0.9, e = 0.56 + p * 0.62 - cy * 0.16;
      cam.position.set(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d);
      cam.lookAt(0, -0.2, 0);
      top.position.y = -0.03 + Math.sin(t * 90) * power * 0.004;
      rings.forEach((r, i) => { r.position.y = -0.98 + i * 0.045 + Math.sin(t * 42) * power * 0.02 * (6 - i) / 6; });
      renderer.render(scene, cam);
    },
    dispose() {
      removeEventListener("pointermove", move);
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose(); });
      env.dispose(); pm.dispose(); renderer.dispose();
    },
  };
}
