import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { drawScreen, H, W, type View } from "./screen";
import type { SceneApi } from "./types";

/** Astra beside a laptop. She is made of sand: her scarf flies off and becomes whatever she is doing. */
export type Mood = "idle" | "hear" | "think" | "say" | "ask" | "done" | "sleep";
export type Buddy = SceneApi & {
  mood(m: Mood): void;
  /** Words or a small drawing for the scarf to become; null calls it back. */
  form(s: string | null): void;
  show(v: View): void;
  /** How loud the voice is now, 0 to 1. */
  loud(v: number): void;
  scroll(p: number): void;
};

// open, smile, head tilt, where the eyes look (x, y)
const FACE: Record<Mood, [number, number, number, number, number]> = {
  idle: [0.9, 0, 0.04, 0, 0], hear: [1.18, 0, 0.2, 0, 0.1], think: [0.55, 0, -0.06, -0.8, 0.6], say: [0.95, 0, 0.05, 0, 0],
  ask: [1.1, 0, -0.22, 0, 0.1], done: [1, 1, 0.1, 0, 0], sleep: [0.07, 0, 0.16, 0, -0.5],
};
const TAU = Math.PI * 2, HEAD = 1.2;
/** Outline of her cloak: radius at height y. */
const cloak = new THREE.SplineCurve([[0.54, 0], [0.43, 0.07], [0.32, 0.27], [0.235, 0.52], [0.205, 0.68], [0.225, 0.8], [0.155, 0.91], [0.085, 0.98]].map(([x, y]) => new THREE.Vector2(x, y)));

/** Drawings for jobs that are not words, on a 100 by 100 sheet. */
const ICONS: Partial<Record<string, (g: CanvasRenderingContext2D) => void>> = {
  note: (g) => { g.beginPath(); g.ellipse(30, 78, 17, 13, -0.3, 0, 7); g.ellipse(76, 68, 17, 13, -0.3, 0, 7); g.fill(); g.fillRect(39, 16, 9, 62); g.fillRect(85, 6, 9, 62); g.beginPath(); g.moveTo(39, 16); g.lineTo(94, 4); g.lineTo(94, 24); g.lineTo(39, 36); g.fill(); },
  lines: (g) => { [12, 36, 60, 84].forEach((y, i) => g.fillRect(8, y, i === 3 ? 50 : 84, 10)); },
  bars: (g) => { [24, 46, 68, 92].forEach((h, i) => g.fillRect(8 + i * 23, 96 - h, 15, h)); },
  yes: (g) => { g.lineWidth = 15; g.lineJoin = "round"; g.beginPath(); g.moveTo(10, 54); g.lineTo(38, 82); g.lineTo(92, 20); g.stroke(); },
  no: (g) => { g.lineWidth = 14; g.beginPath(); g.moveTo(18, 18); g.lineTo(82, 82); g.moveTo(82, 18); g.lineTo(18, 82); g.stroke(); },
  moon: (g) => { g.beginPath(); g.arc(50, 50, 44, 0.45, 5.0); g.arc(66, 36, 36, 4.6, 0.95, true); g.fill(); },
  eye: (g) => { g.lineWidth = 9; g.beginPath(); g.moveTo(4, 50); g.quadraticCurveTo(50, 2, 96, 50); g.quadraticCurveTo(50, 98, 4, 50); g.stroke(); g.beginPath(); g.arc(50, 50, 15, 0, 7); g.fill(); },
};

export function makeBuddy(canvas: HTMLCanvasElement, small: boolean): Buddy {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  const dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.75), font = getComputedStyle(document.body).fontFamily;
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !small;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05070a");
  const fog = scene.fog = new THREE.Fog("#05070a", 7, 15);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture; scene.environmentIntensity = 0.5;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 40);

  const lamp = new THREE.SpotLight("#ffd9a8", 90, 16, 0.55, 0.9, 1.7);
  lamp.position.set(-2.6, 5.2, 3.4); lamp.target.position.set(0.6, 0.3, 0);
  lamp.castShadow = !small; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.radius = 6; lamp.shadow.bias = -0.0006;
  const cool = new THREE.DirectionalLight("#7fa6c9", 1.5);
  cool.position.set(4, 2.4, -3);
  const glow = new THREE.PointLight("#ffe2bd", 2.2, 5, 1.6); // light from the screen
  glow.position.set(0.1, 0.95, 0.6);
  scene.add(lamp, lamp.target, cool, glow);

  const std = (color: string, metalness: number, roughness: number, envMapIntensity = 1) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity });
  const steel = std("#4a525b", 0.85, 0.36), copper = std("#c98a56", 1, 0.3, 2.6), black = std("#0b0e11", 0.3, 0.45);
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o;
  };
  add(scene, new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std("#14181d", 0.35, 0.62));

  // The laptop
  const laptop = new THREE.Group();
  laptop.position.set(-0.45, 0, 0); laptop.rotation.y = 0.2;
  scene.add(laptop);
  add(laptop, new RoundedBoxGeometry(3.1, 0.1, 2.05, 4, 0.045), steel, 0, 0.07, 0.3);
  add(laptop, new THREE.BoxGeometry(3.02, 0.012, 1.98), copper, 0, 0.022, 0.3);
  add(laptop, new RoundedBoxGeometry(1.02, 0.01, 0.58, 2, 0.005), std("#171c22", 0.7, 0.35), 0, 0.121, 0.96);
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.168, 0.03, 0.15, 2, 0.012), black, 70), m4 = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) keys.setMatrixAt(i, m4.makeTranslation(((i % 14) - 6.5) * 0.196, 0.125, -0.36 + Math.floor(i / 14) * 0.18));
  laptop.add(keys);
  const lid = new THREE.Group();
  lid.position.set(0, 0.1, -0.7); lid.rotation.x = -0.2;
  laptop.add(lid);
  add(lid, new RoundedBoxGeometry(3.1, 1.98, 0.06, 4, 0.03), steel, 0, 1.0, -0.035);
  add(lid, new THREE.PlaneGeometry(3.02, 1.9), black, 0, 1.0, 0);
  const page = document.createElement("canvas");
  page.width = W; page.height = H;
  const ink = page.getContext("2d")!, screen = new THREE.CanvasTexture(page);
  screen.colorSpace = THREE.SRGBColorSpace; screen.anisotropy = 8; screen.generateMipmaps = true;
  lid.add(new THREE.Mesh(new THREE.PlaneGeometry(2.92, 1.825), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false })).translateY(1.0).translateZ(0.004));
  let view: View = { job: { kind: "hello" }, from: 80, to: 80 }, age = 0, moving = true;

  // Her
  const her = new THREE.Group(), head = new THREE.Group();
  her.position.set(small ? 1.0 : 1.66, 0, small ? 1.15 : 0.85); head.position.y = HEAD;
  scene.add(her); her.add(head);
  add(her, new THREE.LatheGeometry(cloak.getPoints(40).map((v) => new THREE.Vector2(v.x * 0.95, v.y)), 48), std("#3a2110", 0.1, 0.9));
  add(head, new THREE.SphereGeometry(0.27, 48, 36).scale(1.1, 1, 1), copper);
  add(her, new THREE.TorusGeometry(0.115, 0.022, 12, 40).rotateX(Math.PI / 2), copper, 0, 0.965, 0);

  add(head, new THREE.SphereGeometry(0.11, 32, 24), std("#0c0806", 0.2, 0.7), 0, 0.285, -0.1);
  add(head, new THREE.SphereGeometry(0.017, 16, 12).scale(1, 1, 0.5), std("#9c2f22", 0.3, 0.35), 0, 0.196, 0.19);

  // A curved piece of dark glass for a face, and light behind it for the eyes
  const patch = (r: number) => new THREE.SphereGeometry(r, 48, 32, Math.PI / 2 - 1.02, 2.04, 0.98, 1.24).scale(1.1, 1, 1);
  const u = { open: { value: 0.9 }, smile: { value: 0 }, look: { value: new THREE.Vector2() }, loud: { value: 0 }, t: { value: 0 } };
  const face = new THREE.Mesh(patch(0.2745), new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: "varying vec2 q; varying vec3 n; varying vec3 e; void main(){ q=uv-.5; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
    fragmentShader: `varying vec2 q; varying vec3 n; varying vec3 e; uniform float open,smile,loud,t; uniform vec2 look;
      float box(vec2 p, vec2 b, float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
      void main(){
        vec2 p=q*vec2(1.72,1.); float edge=box(p,vec2(.8,.44),.36);
        float a=1.-smoothstep(-.008,.008,edge); if(a<.01) discard;
        vec3 r=reflect(-e,n); float f=pow(1.-max(dot(n,e),0.),3.);
        vec3 c=vec3(.012,.014,.018)+f*vec3(.22,.27,.33)+smoothstep(.72,.95,dot(r,normalize(vec3(-.45,.75,.5))))*vec3(.3,.26,.21)*.5;
        c+=(1.-smoothstep(0.,.022,abs(edge+.02)))*vec3(.5,.33,.2)*.7;
        vec2 s=p-look*vec2(.1,.07);
        for(float i=-1.;i<2.;i+=2.){
          vec2 o=s-vec2(.3*i,.05); float d=box(o,vec2(.088,max(.17*open,.014)),.088*min(1.,open+.08));
          d=mix(d,max(d,.2-length(o-vec2(0.,-.14))),smile);
          c+=vec3(1.,.8,.55)*((1.-smoothstep(-.012,.012,d))*1.25+exp(-max(d,0.)*17.)*.2);
        }
        float w=abs(p.y+.255-sin(p.x*44.+t*26.)*loud*.06*(1.-abs(p.x)*6.));
        c+=vec3(1.,.8,.55)*(1.-smoothstep(.006,.02,w))*step(abs(p.x),.155)*smoothstep(.02,.15,loud);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
  }));
  head.add(face);

  // Jhumkas: small bells that swing when she moves
  const bell = new THREE.LatheGeometry([[0.004, 0.055], [0.02, 0.05], [0.036, 0.03], [0.045, 0.002], [0.047, -0.006], [0.04, -0.004]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  const bells = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(0.292 * s, -0.075, 0.05);
    add(g, new THREE.SphereGeometry(0.02, 16, 12), copper); add(g, bell, copper, 0, -0.085, 0); add(g, new THREE.SphereGeometry(0.012, 12, 10), copper, 0, -0.1, 0);
    head.add(g);
    return { g, a: 0, v: 0 };
  });

  // Sand. part: 0 cloak, 1 scarf, 2 floor, 3 hair
  const gu = { t: u.t, loud: u.loud, size: { value: 1 }, fly: { value: 0 }, swap: { value: 1 } };
  const sand = (n: number, part: number, place: (i: number, p: THREE.Vector3, nrm: THREE.Vector3) => void) => {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rnd = new Float32Array(n), p = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < n; i++) { place(i, p, q); p.toArray(pos, i * 3); q.normalize().toArray(nor, i * 3); rnd[i] = Math.random(); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("rnd", new THREE.BufferAttribute(rnd, 1));
    if (part === 1) { geo.setAttribute("a", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("b", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); }
    const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: gu, defines: { PART: part },
      vertexShader: `uniform float t,loud,size,fly,swap; attribute float rnd; varying vec3 c;
        #if PART==1
        attribute vec3 a,b;
        #endif
        mat2 rot(float x){ return mat2(cos(x),-sin(x),sin(x),cos(x)); }
        void main(){ vec3 p=position,n=normal; float lit=1.;
        #if PART==0
          float s=t*.16*(1.1-p.y*.5); p.xz*=rot(s); n.xz*=rot(s);
          p+=n*(.006*sin(p.y*34.-t*2.2+atan(p.z,p.x)*3.)+rnd*.012+loud*.02*sin(p.y*50.-t*20.));
        #elif PART==1
          float s=t*.5; p.xz*=rot(s); n.xz*=rot(s); p.y+=.018*sin(t*1.7+atan(p.z,p.x)*2.);
          float d=rnd*.45, k=smoothstep(d,d+.55,fly), m=smoothstep(d,d+.55,swap);
          vec3 g=mix(a,b,m); g+=vec3(sin(rnd*90.+t),cos(rnd*70.+t*1.1),0.)*.005;
          float mid=sin(k*3.14159)+sin(m*3.14159)*k*.5;
          p=mix(p,g,k)+vec3(sin(rnd*40.+t*3.),cos(rnd*57.+t*2.6),sin(rnd*23.))*mid*.17; p.y+=mid*.12;
          n=normalize(mix(n,vec3(-.35,.35,1.),k)); lit=1.+k*.75;
        #elif PART==2
          float r=length(p.xz); p.y+=abs(sin(r*26.-t*9.))*loud*.07*smoothstep(1.3,.5,r)*rnd; lit=.75;
        #else
          p+=n*rnd*.014;
        #endif
          vec4 w=modelMatrix*vec4(p,1.); vec3 N=normalize(mat3(modelMatrix)*n), V=normalize(cameraPosition-w.xyz);
          float key=max(dot(N,normalize(vec3(-.5,.75,.62))),0.), rim=pow(1.-max(dot(N,V),0.),2.)*max(dot(N,normalize(vec3(.75,.3,-.5)))+.35,0.);
          vec3 base=mix(vec3(.3,.13,.05),vec3(.62,.34,.14),rnd); float shine=.3;
        #if PART==0
          float w0=atan(p.z,p.x)/6.2832, y0=position.y, hem=abs(y0-.13-.022*abs(fract(w0*22.)-.5)*2.);
          if(hem<.009||abs(y0-.075)<.006||abs(y0-.205)<.005) base=vec3(.95,.72,.42);
        #elif PART==1
          base=mix(vec3(.62,.42,.22),vec3(.98,.8,.55),rnd);
        #elif PART==3
          base=mix(vec3(.01,.007,.006),vec3(.06,.035,.022),rnd); shine=.16;
        #endif
          c=(base*(.1+key*.95)+vec3(.4,.55,.7)*rim*shine)*lit;
          vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; gl_PointSize=size*(.65+rnd*.7)/-mv.z; }`,
      fragmentShader: `varying vec3 c; void main(){ vec2 q=gl_PointCoord-.5; if(dot(q,q)>.25) discard; gl_FragColor=vec4(c*(1.-q.y*.7),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    pts.frustumCulled = false;
    return pts;
  };
  const many = small ? 0.42 : 1, v2 = new THREE.Vector2(), n2 = new THREE.Vector2();
  her.add(sand(52000 * many, 0, (_, p, n) => {
    const h = Math.random() ** 1.25, a = Math.random() * TAU;
    cloak.getPoint(h, v2); cloak.getTangent(h, n2);
    p.set(Math.cos(a) * v2.x, v2.y, Math.sin(a) * v2.x); n.set(Math.cos(a) * n2.y, -n2.x, Math.sin(a) * n2.y);
  }));
  const S = Math.round(13000 * many), girth: number[] = [];
  for (const q of cloak.getPoints(400)) girth[Math.round(q.y * 50)] = q.x;
  const scarf = sand(S, 1, (_, p, n) => {
    // Two turns that hug the cloak, thinning to nothing at both ends
    const k = Math.random(), a = k * TAU * 1.9, y = 0.42 + k * 0.4 + (Math.random() + Math.random() - 1) * 0.085 * Math.min(1, k * 7, (1 - k) * 7);
    const r = girth[Math.round(y * 50)] + 0.022 + Math.abs(Math.sin(a * 5 + y * 30)) * 0.014 + Math.random() * 0.01;
    p.set(Math.cos(a) * r, y, Math.sin(a) * r); n.set(Math.cos(a), 0.25, Math.sin(a));
  });
  her.add(scarf);
  her.add(sand(9000 * many, 2, (_, p, n) => { const a = Math.random() * TAU, r = 0.42 + Math.abs(Math.random() + Math.random() - 1) * 0.75; p.set(Math.cos(a) * r, 0.008, Math.sin(a) * r * 0.85); n.set(0, 1, 0); }));
  head.add(sand(22000 * many, 3, (i, p, n) => {
    // A cap of hair swept back into a knot
    if (i % 4 === 0) { const a = Math.random() * TAU, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z); n.set(r * Math.cos(a), z, r * Math.sin(a)); p.copy(n).multiplyScalar(0.115).add(new THREE.Vector3(0, 0.285, -0.1)); return; }
    do { const a = Math.random() * TAU, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z); n.set(r * Math.cos(a), z, r * Math.sin(a)); } while (n.z > 0.1 + n.y * 0.42 - Math.abs(n.x) * 0.12 || n.y < -0.5);
    p.copy(n).multiplyScalar(0.279); p.x *= 1.1;
  }));

  /** Turns words or a drawing into places for the scarf to go, above her head. */
  function spots(what: string): Float32Array {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, icon = ICONS[what], px = 100;
    g.font = `700 ${px}px ${font}`;
    c.width = icon ? px : Math.ceil(g.measureText(what).width) + 8; c.height = icon ? px : 130;
    g.fillStyle = g.strokeStyle = "#fff"; g.font = `700 ${px}px ${font}`; g.textBaseline = "middle";
    if (icon) icon(g); else g.fillText(what, 4, 68);
    const d = g.getImageData(0, 0, c.width, c.height).data, on: number[] = [];
    for (let i = 3; i < d.length; i += 4) if (d[i] > 120) on.push((i - 3) / 4);
    const scale = Math.min(0.58 / px, (small ? 0.95 : 1.2) / c.width), out = new Float32Array(S * 3);
    for (let i = 0; i < S; i++) {
      const at = on[Math.floor(Math.random() * on.length)];
      out[i * 3] = ((at % c.width) + Math.random() - c.width / 2) * scale;
      out[i * 3 + 1] = HEAD + 0.86 - (Math.floor(at / c.width) + Math.random() - c.height / 2) * scale;
      out[i * 3 + 2] = (Math.random() - 0.5) * 0.09;
    }
    return out;
  }

  let mood: Mood = "idle", flyTo = 0, loudTo = 0, p = 0, pTo = 0, aspect = 1, mx = 0, my = 0, blink = 2, turn = 0, nod = 0, lastTurn = 0;
  const now = [...FACE.idle];
  const move = (e: PointerEvent) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener("pointermove", move, { passive: true });
  const aimAt = new THREE.Vector3(), eyeAt = new THREE.Vector3();

  return {
    mood(m) { mood = m; },
    form(s) {
      if (s) {
        const A = scarf.geometry.attributes.a as THREE.BufferAttribute, B = scarf.geometry.attributes.b as THREE.BufferAttribute;
        if (gu.fly.value > 0.1) (A.array as Float32Array).set(B.array); else (A.array as Float32Array).set(spots(s));
        (B.array as Float32Array).set(spots(s));
        A.needsUpdate = B.needsUpdate = true; gu.swap.value = 0;
      }
      flyTo = s ? 1 : 0;
    },
    show(v) { view = v; age = 0; moving = true; },
    loud(v) { loudTo = v; },
    scroll(x) { pTo = x; },
    resize(w, h) {
      aspect = w / h;
      renderer.setSize(w, h, false);
      cam.aspect = aspect;
      if (aspect > 1.15) cam.setViewOffset(w, h, -w * 0.195, 0, w, h); else cam.setViewOffset(w, h, 0, -h * 0.015, w, h);
      cam.updateProjectionMatrix();
      gu.size.value = (small ? 0.0135 : 0.0082) * h * dpr * 2;
    },
    frame(t, dt) {
      const k = (s: number) => 1 - Math.exp(-dt * s), wide = aspect > 1.15;
      u.t.value = t; age += dt;
      if (moving) {
        moving = drawScreen(ink, view, age, font); screen.needsUpdate = true;
        const off = view.job.kind === "off" && view.said === "haan";
        glow.intensity += ((off ? 0 : 2.2) - glow.intensity) * (off ? k(3) : 1);
      }
      gu.fly.value += Math.sign(flyTo - gu.fly.value) * Math.min(Math.abs(flyTo - gu.fly.value), dt * 1.05);
      gu.swap.value = Math.min(1, gu.swap.value + dt * 1.05);
      u.loud.value += (loudTo - u.loud.value) * k(16);

      // Face: where she looks and how she feels
      const want = FACE[mood], free = mood === "idle" || mood === "hear" || mood === "ask";
      for (let i = 0; i < 5; i++) now[i] += (want[i] - now[i]) * k(8);
      blink -= dt; if (blink < -0.13) blink = 2 + Math.random() * 3.5;
      u.open.value = now[0] * (blink < 0 && mood !== "sleep" ? Math.abs(blink + 0.065) / 0.065 : 1);
      u.smile.value = now[1];
      const px = free ? mx : 0, py = free ? -my : 0;
      u.look.value.set(now[3] + px * 0.5, now[4] + py * 0.5);
      turn += ((-0.32 + now[3] * 0.55 + px * 0.42) - turn) * k(5);
      nod += ((mood === "sleep" ? 0.3 : 0.02 - now[4] * 0.16 - py * 0.16) - nod) * k(5);
      head.rotation.set(nod, turn, now[2] + Math.sin(t * 0.8) * 0.025);
      head.position.y = HEAD + Math.sin(t * 1.5) * 0.012 + u.loud.value * 0.012;
      her.position.y = Math.sin(t * 1.5) * 0.006;
      const jolt = (turn - lastTurn) / Math.max(dt, 0.001); lastTurn = turn;
      for (const b of bells) { b.v += (-b.a * 90 - b.v * 3.2 - jolt * 14) * dt; b.a += b.v * dt; b.g.rotation.z = Math.max(-0.9, Math.min(0.9, b.a)) - now[2]; b.g.rotation.x = b.g.rotation.z * 0.5; }

      // Wide shot first, then close to her when she asks
      p += (pTo - p) * k(4);
      const s = p * p * (3 - 2 * p), d = wide ? (9.2 - s * 2.5) * Math.max(1, 1.6 / aspect) : Math.min(20, Math.max(13, 8.7 / aspect));
      aimAt.set(wide ? 0.3 + s * 0.65 : 0.02, 1.1 + s * 0.08, 0.1 + s * 0.3);
      fog.near = d; fog.far = d + 8;
      const az = 0.1 + (wide ? s * 0.16 : 0) + mx * 0.05, el = 0.15 - s * 0.05 + my * 0.02;
      eyeAt.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(aimAt);
      cam.position.copy(eyeAt); cam.lookAt(aimAt);
      renderer.render(scene, cam);
    },
    dispose() {
      removeEventListener("pointermove", move);
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      screen.dispose(); env.dispose(); pm.dispose(); renderer.dispose();
    },
  };
}
