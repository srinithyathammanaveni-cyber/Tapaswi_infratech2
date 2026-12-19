import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const CH = [[0, 'Blueprint', 'Every project begins as a single line.'], [.2, 'Foundation', 'Solid ground, laid with care.'], [.3, 'Structure', 'Stone and concrete rise from the plan.'], [.58, 'Roof', 'Clean lines, deep shade.'], [.7, 'Facade', 'Glass, timber and light.'], [.78, 'Interior', 'Rooms made for living.'], [.88, 'Light', 'Home, as the day ends.']];

const clamp = (x) => Math.min(1, Math.max(0, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;

/* ---------- tileable procedural noise + PBR-ish surface textures ---------- */
const hsh = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function vn(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  return mix(mix(hsh(x0, y0, s), hsh(x1, y0, s), u), mix(hsh(x0, y1, s), hsh(x1, y1, s), u), v);
}
function fbm(u, v, fx, fy, oct, s = 1) { let a = .5, sum = 0, n = 0; for (let i = 0; i < oct; i++) { sum += a * vn(u * fx, v * fy, fx, fy, s + i); n += a; a *= .5; fx *= 2; fy *= 2; } return sum / n; }

// fn(u, v) -> [r, g, b, height]; returns colour map + bump map
function surf(size, fn, tile, bump = 1) {
  const c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = size;
  const cx = c.getContext('2d'), bx = b.getContext('2d'), ci = cx.createImageData(size, size), bi = bx.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const [r, g, bl, h] = fn(i / size, j / size, i, j), k = (j * size + i) * 4, hv = clamp(h) * 255;
    ci.data[k] = r; ci.data[k + 1] = g; ci.data[k + 2] = bl; ci.data[k + 3] = 255; bi.data[k] = bi.data[k + 1] = bi.data[k + 2] = hv; bi.data[k + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); bx.putImageData(bi, 0, 0);
  const map = new THREE.CanvasTexture(c), bm = new THREE.CanvasTexture(b);
  [map, bm].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }); map.colorSpace = THREE.SRGBColorSpace;
  return { map, bump: bm, tile, bs: bump };
}
const T_PLASTER = () => surf(256, (u, v, i, j) => { const n = fbm(u, v, 5, 5, 4), g = hsh(i, j, 3), k = .9 + .14 * n + (g - .5) * .05; return [233 * k, 227 * k, 214 * k, n * .6 + g * .4]; }, 3.2, .5);
const T_CONCRETE = () => surf(256, (u, v, i, j) => { const n = fbm(u, v, 4, 4, 5, 7), g = hsh(i, j, 5), seam = Math.abs(v - .5) < .004 ? .75 : 1, pit = g > .996 ? .6 : 1, k = (.82 + .3 * n + (g - .5) * .06) * seam * pit; return [136 * k, 138 * k, 140 * k, n * .5 + g * .3 + (seam < 1 ? -.3 : 0)]; }, 3, .9);
const T_STONE = () => surf(512, (u, v, i, j) => {
  const rows = 5, r = Math.floor(v * rows), off = (r * .41) % 1, bu = u * 2 + off, bid = Math.floor(bu), fx = bu - bid, fy = v * rows - r;
  const tone = .8 + .34 * hsh(bid % 4, r, 9) + .06 * Math.sin(r * 5.1), n = fbm(u, v, 12, 12, 4, 3), g = hsh(i, j, 4), mortar = fx < .012 || fx > .992 || fy < .035;
  const k = tone * (.88 + .22 * n + (g - .5) * .08) * (mortar ? .72 : 1);
  return [176 * k * (1 + .06 * (tone - 1)), 162 * k, 142 * k * (1 - .08 * (tone - 1)), mortar ? .1 : .45 + n * .5 + g * .1];
}, 2.6, 1.2);
const T_WOOD = (boards, vertical, base) => surf(512, (u, v, i, j) => {
  const a = vertical ? u : v, b = vertical ? v : u, id = Math.floor(a * boards), fa = a * boards - id;
  const grain = vn(b * 3, a * boards * 20, 3, boards * 20, 11 + id), fine = fbm(b, a * boards, 4, boards * 6, 3, 21 + id);
  const tone = .78 + .4 * hsh(id, 2, 5), k = tone * (.7 + .5 * (grain * .6 + fine * .4)), gap = fa < .03 || fa > .985;
  return [base[0] * k * (gap ? .25 : 1), base[1] * k * (gap ? .25 : 1), base[2] * k * (gap ? .25 : 1), gap ? 0 : .5 + grain * .4];
}, 2, 1.2);
const T_GRASS = () => surf(512, (u, v, i, j) => {
  const n1 = fbm(u, v, 3, 3, 5, 31), n2 = fbm(u, v, 24, 24, 3, 41), g = hsh(i, j, 6), t = .6 * n1 + .4 * n2, k = .86 + .28 * g;
  return [mix(52, 94, t) * k, mix(82, 122, t) * k, mix(38, 60, t) * k, .4 + g * .6];
}, 4.5, 1.4);
const T_HEDGE = () => surf(256, (u, v, i, j) => { const n = fbm(u, v, 14, 14, 3, 51), g = hsh(i, j, 8), k = .55 + .7 * n + (g - .5) * .3; return [46 * k, 88 * k, 42 * k, n * .7 + g * .3]; }, 1.6, 2);
const T_SLAB = () => surf(256, (u, v, i, j) => { const n = fbm(u, v, 6, 6, 4, 61), g = hsh(i, j, 2), k = .86 + .2 * n + (g - .5) * .08; return [192 * k, 188 * k, 178 * k, n * .5 + g * .3]; }, 2.2, .8);
const T_ROOF = () => surf(256, (u, v, i, j) => { const n = fbm(u, v, 5, 5, 4, 71), g = hsh(i, j, 12), k = .8 + .3 * n + (g - .5) * .1, seam = (Math.abs(((u * 8) % 1) - .5) > .48) ? .6 : 1; return [34 * k * seam, 36 * k * seam, 40 * k * seam, .4 + n * .4]; }, 4, .8);
function waterNormal() {
  const N = 256, h = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = fbm(i / N, j / N, 6, 6, 4, 81);
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N), H = (i, j) => h[((j + N) % N) * N + ((i + N) % N)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = (H(i + 1, j) - H(i - 1, j)) * 7, dy = (H(i, j + 1) - H(i, j - 1)) * 7, l = Math.hypot(dx, dy, 1), k = (j * N + i) * 4; d.data[k] = (-dx / l * .5 + .5) * 255; d.data[k + 1] = (-dy / l * .5 + .5) * 255; d.data[k + 2] = (1 / l * .5 + .5) * 255; d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function glowTex(col = '255,205,130') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.35, `rgba(${col},.25)`); g.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
function shadowBlob(w, h) { // soft contact-shadow decal
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d'); x.filter = 'blur(14px)'; x.fillStyle = '#000'; x.fillRect(34, 34, c.width - 68, c.height - 68);
  return new THREE.CanvasTexture(c);
}
function roomTex() { // lit interior seen through the upper windows
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#5a3d22'); g.addColorStop(.6, '#b98a55'); g.addColorStop(1, '#6b4a2b'); x.fillStyle = g; x.fillRect(0, 0, 512, 128);
  x.fillStyle = 'rgba(30,18,8,.55)'; [[30, 30, 90, 80], [150, 44, 70, 70], [330, 36, 80, 78], [430, 30, 60, 90]].forEach((r) => x.fillRect(...r));
  x.fillStyle = 'rgba(255,225,170,.85)'; [90, 250, 400].forEach((px) => { x.beginPath(); x.arc(px, 18, 9, 0, 7); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default function BlueprintBuild() {
  const hint = useRef(), track = useRef(), mount = useRef(), chap = useRef(), num = useRef(), tit = useRef(), sub = useRef();
  const st = useRef({ t: 0, target: 0, vis: true, ch: -1 });

  useEffect(() => {
    const s = st.current, el = mount.current;
    const tr = track.current;
    const BP = new THREE.Color('#0f2a4a'), bg = new THREE.Color(), fogC = new THREE.Color(), tmpC = new THREE.Color();
    const HOR = [['#c5d6e4', 0], ['#d9d2c4', .62], ['#e8b98a', .8], ['#8a6a74', .9], ['#2a3552', 1]].map(([c, k]) => [new THREE.Color(c), k]);
    const scene = new THREE.Scene(); scene.background = BP.clone(); scene.fog = new THREE.Fog('#c5d6e4', 38, 120);
    const cam = new THREE.PerspectiveCamera(32, 2, .3, 3000);
    const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .8;
    el.appendChild(r.domElement);

    // physically-based procedural sky; also lit into an environment map for reflections
    const sky = new Sky(); sky.scale.setScalar(450000); sky.visible = false; scene.add(sky);
    const envScene = new THREE.Scene(), envSky = new Sky(); envSky.scale.setScalar(450000); envScene.add(envSky);
    const envGround = new THREE.Mesh(new THREE.CircleGeometry(300, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#555b46' })); envGround.position.y = -1.5; envScene.add(envGround);
    const pm = new THREE.PMREMGenerator(r); let envRT = null, envKey = -1;
    const sunDir = new THREE.Vector3(), setSky = (sk, p) => { const u = sk.material.uniforms; u.turbidity.value = p.tu; u.rayleigh.value = p.ra; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .85; u.sunPosition.value.copy(sunDir); };

    const w0 = 512, h0 = 256;
    const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(w0, h0, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(w0 / 2, h0 / 2), .2, .6, .92); comp.addPass(bloom); comp.addPass(new OutputPass());
    const lens = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAb: { value: .0006 }, uVig: { value: .38 }, uGrain: { value: .022 }, uWarm: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uAb, uVig, uGrain, uWarm; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec2 c = vUv - .5; float r2 = dot(c, c); vec2 off = c * uAb * (1. + r2 * 6.);
          vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
          col = mix(col, col * vec3(1.04, .985, .93), uWarm * .5);
          col *= 1. - smoothstep(.1, .8, r2) * uVig;
          col += (h(vUv * 1000. + fract(uTime) * 97.) - .5) * uGrain;
          gl_FragColor = vec4(col, 1.); }`,
    });
    comp.addPass(lens);

    const hemi = new THREE.HemisphereLight('#cfe0f5', '#4b5340', .3); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff3dc', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0003; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 }); scene.add(sun, sun.target);
    const roomA = new THREE.PointLight('#ffb060', 0, 9, 2); roomA.position.set(-1.2, 2.2, .2); const roomB = new THREE.PointLight('#ffb468', 0, 9, 2); roomB.position.set(1.8, 2.2, -1.2);
    const upper = new THREE.PointLight('#ffb468', 0, 8, 2); upper.position.set(1, 4.8, 2.4);
    const poolL = new THREE.PointLight('#5fd0e6', 0, 6, 2); poolL.position.set(3.5, .2, 5.8); scene.add(roomA, roomB, upper, poolL);

    const envMats = [];
    const MAT = (c, ro = .8, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: ro, envMapIntensity: .9, ...o }); m.userData.ei = m.envMapIntensity; envMats.push(m); return m; };
    const TX = (tx, ro, o = {}) => { const m = MAT('#ffffff', ro, { map: tx.map, bumpMap: tx.bump, bumpScale: tx.bs, ...o }); m.userData.tile = tx.tile; return m; };
    const plaster = TX(T_PLASTER(), .92), concrete = TX(T_CONCRETE(), .9), stone = TX(T_STONE(), .88), woodM = TX(T_WOOD(7, true, [132, 88, 54]), .6);
    const deckM = TX(T_WOOD(9, false, [150, 118, 86]), .68), hedgeM = TX(T_HEDGE(), .95), slabM = TX(T_SLAB(), .85), roofM = TX(T_ROOF(), .5, { metalness: .3 });
    const charcoal = MAT('#2b2e33', .55, { metalness: .3 }), frame = MAT('#1c1e22', .4, { metalness: .6 }), brass = MAT('#b8934a', .35, { metalness: .85 });
    const glass = MAT('#9fb8c8', .04, { metalness: 1, transparent: true, opacity: 0, envMapIntensity: 1.4 });
    const shell = MAT('#e9dcc4', .85, { side: THREE.BackSide, emissive: new THREE.Color('#ff9d4a'), emissiveIntensity: 0, transparent: true, opacity: 0 });
    const rtex = roomTex(); const roomCard = MAT('#1a1410', .9, { emissive: new THREE.Color('#ffffff'), emissiveMap: rtex, emissiveIntensity: 0, transparent: true, opacity: 0 });
    const wn = waterNormal(); wn.repeat.set(2, 2);
    const water = new THREE.MeshPhysicalMaterial({ color: '#2f8fae', roughness: .03, metalness: .1, normalMap: wn, normalScale: new THREE.Vector2(.35, .35), transparent: true, opacity: 0, envMapIntensity: 1.6, emissive: new THREE.Color('#1c8fb0'), emissiveIntensity: 0 });
    const poolFloor = MAT('#8fc9d4', .6);
    const lawnTx = T_GRASS(); const lawnM = TX(lawnTx, 1, { transparent: true, opacity: 0 });
    const lampM = MAT('#ffe2b0', .4, { emissive: new THREE.Color('#ffb04a'), emissiveIntensity: 0 });
    const upholst = MAT('#4a5566', .95), cream = MAT('#d8cfbc', 1), terra = MAT('#9a6b4a', .9);

    // tileable world-scale UVs so textures keep their real-world size on every box
    const wuv = (geo, ox, oy, oz, tile) => {
      const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        if (ax >= ay && ax >= az) uv.setXY(i, z / tile, y / tile); else if (ay >= az) uv.setXY(i, x / tile, z / tile); else uv.setXY(i, x / tile, y / tile);
      }
      uv.needsUpdate = true; return geo;
    };

    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), lawnM); lawn.position.y = -.3; lawn.receiveShadow = true; scene.add(lawn);
    { const u = lawn.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 160 / lawnTx.tile, u.getY(i) * 160 / lawnTx.tile); }
    const aoCell = (w, h, x, z, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowBlob(w, h), transparent: true, opacity: 0, depthWrite: false, color: '#000' })); m.position.set(x, -.285, z); m.userData.o = o; m.visible = false; m.renderOrder = 1; scene.add(m); return m; };
    const aos = [aoCell(15, 11, 0, 0, .4), aoCell(9, 6, 3.5, 5.8, .28), aoCell(7, 4, -3.2, 7, .22)];

    // blueprint paper
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const g = cv.getContext('2d');
    g.fillStyle = '#1b4f8f'; g.fillRect(0, 0, 1024, 640);
    for (let i = 0; i <= 1024; i += 16) { g.strokeStyle = i % 128 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 640); g.stroke(); }
    for (let j = 0; j <= 640; j += 16) { g.strokeStyle = j % 128 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(0, j); g.lineTo(1024, j); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '15px monospace'; g.fillText('A-01   GROUND FLOOR PLAN   1:100', 34, 604); g.fillText('N', 980, 50);
    const ptex = new THREE.CanvasTexture(cv); ptex.colorSpace = THREE.SRGBColorSpace;
    const paperM = new THREE.MeshBasicMaterial({ map: ptex, transparent: true });
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(32, 20).rotateX(-Math.PI / 2), paperM); paper.position.y = -.28; scene.add(paper);

    // plan line drawing (draws itself)
    const P = [], seg = (a, b, c, d) => P.push(new THREE.Vector3(a, .03, b), new THREE.Vector3(c, .03, d));
    const rect = (x1, z1, x2, z2) => { seg(x1, z1, x2, z1); seg(x2, z1, x2, z2); seg(x2, z2, x1, z2); seg(x1, z2, x1, z1); };
    rect(-5, -3, 5, 3); rect(-3.25, -3, 5.25, 2); seg(-2.5, -3, -2.5, 3); seg(2.5, -3, 2.5, 3); seg(-5, 0, -2.5, 0); seg(2.5, .5, 5, .5);
    rect(-5.5, 3, 5.5, 4.4); rect(1.5, 4.8, 5.5, 6.8); seg(-5, 7.6, 5, 7.6); seg(-5, 7.4, -5, 7.8); seg(5, 7.4, 5, 7.8);
    const lg = new THREE.BufferGeometry().setFromPoints(P), lm = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true });
    const lines = new THREE.LineSegments(lg, lm); scene.add(lines);

    // building parts: textured solids that grow out of white plan edges
    const parts = [];
    const add = (w, h, d, x, y, z, m, a, b, mode = 'grow', op = 1, shadow = true) => {
      const fade = mode === 'fade', geo = fade ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(.035, Math.min(w, h, d) * .4));
      geo.translate(0, h / 2, 0); if (m.userData.tile) wuv(geo, x, y, z, m.userData.tile);
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow && !fade; o.receiveShadow = true; o.visible = false; scene.add(o);
      let e = null;
      if (!fade && Math.max(w, h, d) > 1.5) { e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true })); o.add(e); }
      parts.push({ o, a, b, mode, y, op, e }); return o;
    };
    add(11.6, .3, 7.6, 0, -.3, 0, concrete, .12, .22);
    add(2.5, 3, 6, -3.75, 0, 0, stone, .25, .42); add(2.5, 3, 6, 3.75, 0, 0, stone, .27, .44); add(5, 3, .3, 0, 0, -2.85, plaster, .3, .46);
    add(8.5, 2.58, 5, 1, 3.22, -.5, charcoal, .42, .6);
    add(10.8, .22, 6.8, 0, 3, 0, roofM, .58, .7, 'drop'); add(9.3, .3, 5.8, 1, 5.8, -.5, roofM, .6, .72, 'drop');
    add(11, .05, .06, 0, 3.03, 3.37, frame, .62, .72, 'drop'); // roof fascia line
    add(5, 2.5, .06, 0, .2, 3.02, glass, .7, .8, 'fade', .5); add(6, 1.3, .06, 1, 3.9, 2.03, glass, .7, .8, 'fade', .5);
    add(5.1, 2.4, .02, 1, 3.9, 2.015, roomCard, .66, .74, 'fade', 1).scale.set(1.18, .5, 1);
    // window frames + mullions
    add(5.1, .08, .12, 0, .12, 3.04, frame, .66, .74); add(5.1, .08, .12, 0, 2.62, 3.04, frame, .66, .74);
    [-2.5, -1.25, 0, 1.25, 2.5].forEach((x) => add(.07, 2.6, .1, x, .1, 3.04, frame, .68, .76));
    add(6.1, .06, .1, 1, 3.26, 2.06, frame, .7, .78); add(6.1, .06, .1, 1, 5.2, 2.06, frame, .7, .78); [-2, -.4, 1.2, 2.8, 4].forEach((x) => add(.05, 1.94, .08, x, 3.26, 2.06, frame, .72, .8));
    [-3, -2.65, -2.3, 4.4, 4.75, 5.1].forEach((x) => add(.18, 2.2, .08, x, 3.4, 2.1, woodM, .68, .78));
    add(4.8, 2.6, 5.4, 0, .15, 0, shell, .72, .84, 'fade', 1, false);
    // entry door, handle, sconces
    add(1.1, 2.3, .08, -3.75, .1, 3.04, woodM, .7, .8); add(.04, .8, .05, -3.35, .7, 3.12, brass, .74, .82);
    [-2.7, 2.7].forEach((x) => add(.14, .3, .1, x, 1.8, 3.07, lampM, .78, .86));
    // interior furniture
    add(2.4, .42, .9, -.3, .15, -1.6, upholst, .76, .86); add(2.4, .55, .2, -.3, .57, -2.05, upholst, .76, .86); add(.6, .22, .5, -1.1, .57, -1.55, terra, .78, .86);
    add(2.4, .02, 1.7, -.3, .15, -.2, cream, .76, .86); add(1.1, .3, .6, -.3, .17, -.2, woodM, .78, .88);
    add(.08, 1.5, .08, 1.8, .15, -2, charcoal, .78, .88); add(.42, .3, .42, 1.8, 1.65, -2, lampM, .78, .88); add(1.6, .9, .04, -.3, 1.3, -2.66, brass, .78, .88);
    [-1.2, .6].forEach((x) => { add(.02, .8, .02, x, 1.9, -.2, frame, .8, .88); add(.34, .22, .34, x, 1.65, -.2, lampM, .8, .88); });
    // deck, pool (coping ring + basin), terrace, loungers
    add(11, .1, 1.4, 0, -.1, 3.7, deckM, .76, .86);
    add(5.2, .3, .6, 3.5, -.3, 4.5, slabM, .78, .88); add(5.2, .3, .6, 3.5, -.3, 7.1, slabM, .78, .88); add(.6, .3, 2.0, 1.2, -.3, 5.8, slabM, .78, .88); add(.6, .3, 2.0, 5.8, -.3, 5.8, slabM, .78, .88);
    add(4.0, .01, 2.0, 3.5, -.285, 5.8, poolFloor, .8, .88, 'fade', 1, false); add(4.0, .01, 2.0, 3.5, -.08, 5.8, water, .82, .9, 'fade', .88, false);
    [[2.6, 7.9], [4.1, 7.9]].forEach(([x, z], i) => { add(.7, .12, 1.8, x, -.2, z + .1, slabM, .84, .92); add(.64, .1, 1.1, x, -.1, z + .4, cream, .85, .93); add(.64, .1, .6, x, .0, z - .2 + i * 0, cream, .85, .93); });
    for (let i = 0; i < 6; i++) add(1.3, .06, .7, -3.2 + (i % 2 ? .12 : -.12), -.3, 4.8 + i * .85, slabM, .8 + i * .015, .9 + i * .01, 'grow', 1, false);
    add(2.6, .8, .8, -6.2, -.3, 5, hedgeM, .6, .7); add(1.8, .8, .8, -.5, -.3, 5.4, hedgeM, .62, .72); add(2.4, .7, .8, 8, -.3, 3.9, hedgeM, .64, .74); add(4.2, .75, .7, -1.5, -.3, 8.6, hedgeM, .65, .75);
    [-4.9, 4.9].forEach((x) => { add(.6, .55, .6, x, -.3, 4.2, terra, .66, .74); add(.5, .5, .5, x, .2, 4.2, hedgeM, .68, .76); });
    // garden lights
    const gt = glowTex(), sprites = [];
    const glowAt = (x, y, z, sx, sy, k) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); sp.position.set(x, y, z); sp.scale.set(sx, sy, 1); sp.visible = false; scene.add(sp); sprites.push({ sp, k }); };
    [5, 6.5, 8, 9.5].forEach((z) => { add(.1, .5, .1, -2.2, -.3, z, charcoal, .82, .9); add(.16, .1, .16, -2.2, .2, z, lampM, .84, .92); glowAt(-2.2, .28, z, 1.2, 1.2, .5); });

    // trees: instanced leaf clusters + tapered trunks, gently swaying
    const trunkM = MAT('#4a3a2a', 1), trees = [], leafGeo = new THREE.IcosahedronGeometry(1, 1), leafMat = MAT('#ffffff', .95, { envMapIntensity: .5 });
    const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
    const greens = ['#3a5a34', '#486a3c', '#2f4a2c', '#587444', '#3a5636', '#66803f'].map((c) => new THREE.Color(c));
    [[-9, -2, 1.3], [9.5, -3, 1.1], [-8, 6, 1], [11, 7, 1.2], [-6, -8, 1.4], [6, -8, 1.2], [0, -9, 1.5], [14, 0, 1.3], [-13, 2, 1.2], [-12, -6, 1.5]].forEach(([x, z, k0], i) => {
      const k = k0 * 1.15, gp = new THREE.Group(); gp.position.set(x, -.3, z); gp.rotation.y = i;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.1 * k, .2 * k, 2.4 * k, 9), trunkM); tr.position.y = 1.2 * k; tr.castShadow = true; gp.add(tr);
      const N = 220, im = new THREE.InstancedMesh(leafGeo, leafMat, N), mtx = new THREE.Object3D();
      for (let q = 0; q < N; q++) {
        const th = rnd() * 6.283, ph = Math.acos(2 * rnd() - 1), rr = Math.cbrt(rnd()), sc = (.2 + rnd() * .3) * k;
        mtx.position.set(Math.sin(ph) * Math.cos(th) * 1.7 * rr * k, 3.1 * k + Math.cos(ph) * 1.3 * rr * k + 0, Math.sin(ph) * Math.sin(th) * 1.7 * rr * k);
        mtx.scale.set(sc, sc * .85, sc); mtx.rotation.set(rnd() * 3, rnd() * 3, 0); mtx.updateMatrix(); im.setMatrixAt(q, mtx.matrix);
        tmpC.copy(greens[Math.floor(rnd() * greens.length)]).multiplyScalar(.75 + .5 * (mtx.position.y / (4.4 * k))); im.setColorAt(q, tmpC);
      }
      im.castShadow = true; im.receiveShadow = true; gp.add(im);
      gp.visible = false; scene.add(gp); parts.push({ o: gp, a: .6 + i * .012, b: .72 + i * .012, mode: 'scale', y: 0, op: 1, e: null }); trees.push({ gp, ph: i * 1.7 });
    });
    // far tree line for depth
    { const N = 320, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), MAT('#ffffff', 1, { envMapIntensity: .25 }), N), o = new THREE.Object3D();
      for (let q = 0; q < N; q++) { const a = (q / N) * 6.283 + rnd() * .05, d = 62 + rnd() * 26, sc = 1.8 + rnd() * 3; o.position.set(Math.cos(a) * d, sc * (.6 + rnd() * .9), Math.sin(a) * d - 8); o.scale.set(sc * 1.2, sc * (1 + rnd() * .6), sc * 1.2); o.rotation.y = rnd() * 6; o.updateMatrix(); im.setMatrixAt(q, o.matrix); tmpC.set('#233f2a').lerp(tmpC.set('#3b5a35'), rnd() * .6).multiplyScalar(.8 + rnd() * .4); im.setColorAt(q, tmpC); }
      im.receiveShadow = false; scene.add(im); var farTrees = im; }

    // wind-blown grass blades
    const bg2 = new THREE.PlaneGeometry(.06, .4, 1, 3); { const p = bg2.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .2; p.setY(i, y); p.setX(i, p.getX(i) * (1 - y / .46)); } }
    const grassU = { uTime: { value: 0 }, uGrow: { value: 0 } };
    const grassM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide, envMapIntensity: .4 });
    grassM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, grassU);
      sh.vertexShader = 'uniform float uTime, uGrow; varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = position.y / .4; vec3 ip = vec3(instanceMatrix[3]); transformed.y *= uGrow;
        transformed.x += sin(uTime * 1.6 + ip.x * .7 + ip.z * .5) * .07 * vH * vH; transformed.z += cos(uTime * 1.3 + ip.z * .6) * .04 * vH * vH;`);
      sh.fragmentShader = 'varying float vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(.8, 1.2, vH);');
    };
    { const N = 9000, im = new THREE.InstancedMesh(bg2, grassM, N), o = new THREE.Object3D(); let q = 0;
      while (q < N) {
        const x = (rnd() - .5) * 40, z = -12 + rnd() * 30;
        if ((Math.abs(x) < 6.6 && z > -4.4 && z < 4.6) || (x > .8 && x < 6.2 && z > 4.2 && z < 7.5) || (x > -4.1 && x < -2.3 && z > 4.3 && z < 10) || (Math.abs(x + 2.2) < .3 && z > 4 && z < 10) || (Math.abs(x) < 6 && z > 2.8 && z < 4.6)) continue;
        o.position.set(x, -.3, z); o.rotation.set(0, rnd() * 6.283, (rnd() - .5) * .35); const sc = .6 + rnd() * .9; o.scale.set(1, sc, 1); o.updateMatrix(); im.setMatrixAt(q, o.matrix);
        tmpC.set('#56803c').lerp(tmpC.set('#86a85a'), rnd()).multiplyScalar(.75 + rnd() * .4); im.setColorAt(q, tmpC); q++;
      }
      im.receiveShadow = true; im.visible = false; scene.add(im); var grass = im; }

    // floating dust / pollen, very subtle
    const NP = 350, dp = new Float32Array(NP * 3);
    for (let i = 0; i < NP; i++) { dp[i * 3] = (Math.random() - .5) * 30; dp[i * 3 + 1] = Math.random() * 8; dp[i * 3 + 2] = (Math.random() - .5) * 26; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dm = new THREE.PointsMaterial({ map: glowTex('255,244,225'), size: .1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const dust = new THREE.Points(dg, dm); dust.visible = false; scene.add(dust);

    // camera flies along a smooth spline: top-down plan -> sweeping reveal -> low hero shot
    const V = (x, y, z) => new THREE.Vector3(x, y, z), look = new THREE.Vector3();
    const posC = new THREE.CatmullRomCurve3([V(0, 26, 6), V(-16, 13, 13), V(-10, 5.5, 18), V(2, 3.6, 19), V(9, 2.6, 15.5)], false, 'catmullrom', .5);
    const tgtC = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .5, 0), V(0, 1.6, 0), V(0, 2.4, 0), V(0, 2.6, 1)], false, 'catmullrom', .5);
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e) => { const b = el.getBoundingClientRect(); mouse.tx = (e.clientX - b.left) / b.width - .5; mouse.ty = (e.clientY - b.top) / b.height - .5; };
    window.addEventListener('pointermove', onMove);

    const applyEnv = (el0, tu, ra) => { setSky(envSky, { tu, ra }); const rt = pm.fromScene(envScene, 0, .1, 100); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; };
    const apply = (t, time, dt) => {
      const d = ss(.76, .97, t), day = ss(.2, .4, t);
      // sun path: high daylight -> long golden hour -> just below horizon
      const elev = t < .7 ? mix(40, 30, ss(.2, .7, t)) : mix(30, 1.5, ss(.7, .97, t)), az = mix(35, 62, ss(.2, .97, t)), er = elev * Math.PI / 180, ar = az * Math.PI / 180;
      sunDir.set(Math.cos(er) * Math.sin(ar), Math.sin(er), Math.cos(er) * Math.cos(ar));
      const tu = mix(4, 8, d), ra = mix(1.9, 2.8, d); setSky(sky, { tu, ra });
      const key = Math.round(t * 36); if (key !== envKey && (t > .14 || envKey < 0)) { envKey = key; applyEnv(elev, tu, ra); }
      sky.visible = t > .2;
      let hc = HOR[0][0]; for (let i = 1; i < HOR.length; i++) if (t >= HOR[i - 1][1]) hc = tmpC.copy(HOR[i - 1][0]).lerp(HOR[i][0], clamp((t - HOR[i - 1][1]) / (HOR[i][1] - HOR[i - 1][1])));
      fogC.copy(BP).lerp(hc, ss(.18, .36, t)); scene.fog.color.copy(fogC); scene.fog.near = mix(30, 45, day); scene.fog.far = mix(95, 150, day) - 30 * d; bg.copy(fogC); scene.background.copy(bg);
      sun.position.copy(sunDir).multiplyScalar(60).add(sun.target.position); sun.color.set('#fff3dc').lerp(tmpC.set('#ff9440'), 1 - clamp(elev / 22));
      sun.intensity = 3.2 * clamp(elev / 12 + .2) * (.35 + .65 * clamp(elev / 25)) * day; sun.visible = sun.intensity > .02;
      hemi.intensity = mix(.3, .2, d) * (.5 + .5 * day); r.toneMappingExposure = mix(.82, .78, d); hemi.color.set('#cfe0f5').lerp(tmpC.set('#8aa0d0'), d);
      const on = ss(.74, .93, t);
      roomA.intensity = 16 * on; roomB.intensity = 14 * on; upper.intensity = 10 * on; poolL.intensity = 6 * on;
      shell.emissiveIntensity = .05 + .22 * on; roomCard.emissiveIntensity = .1 + .8 * on; water.emissiveIntensity = .55 * on; lampM.emissiveIntensity = 1.6 * on; glass.opacity = 0; // fade handled by part op
      const ei = mix(1, .8, d); envMats.forEach((m) => { m.envMapIntensity = m.userData.ei * ei; });
      paperM.opacity = 1 - ss(.2, .34, t); lm.opacity = 1 - ss(.34, .5, t); lawnM.opacity = ss(.18, .34, t);
      paper.visible = paperM.opacity > .01; lines.visible = lm.opacity > .01; lawn.visible = lawnM.opacity > .01;
      aos.forEach((a) => { a.material.opacity = a.userData.o * ss(.3, .5, t); a.visible = a.material.opacity > .01; });
      lg.setDrawRange(0, Math.floor((P.length * ss(0, .17, t)) / 2) * 2);
      sprites.forEach(({ sp, k }) => { sp.material.opacity = k * on; sp.visible = on > .02; });
      parts.forEach((p) => {
        const u = ss(p.a, p.b, t);
        if (p.mode === 'grow') { p.o.visible = u > .001; p.o.scale.y = Math.max(u, .001); }
        else if (p.mode === 'drop') { p.o.visible = u > .001; p.o.position.y = p.y + (1 - u) * 7; }
        else if (p.mode === 'fade') { p.o.visible = u > .01; p.o.material.opacity = p.op * u * (p.o.material === glass ? mix(1, .55, on) : 1); }
        else { p.o.visible = u > .001; p.o.scale.setScalar(Math.max(u, .001)); }
        if (p.e) p.e.material.opacity = .9 * (1 - ss(p.b - .02, p.b + .04, t));
      });
      // gentle life: swaying trees, wind in the grass, rippling pool
      trees.forEach(({ gp, ph }) => { gp.rotation.z = Math.sin(time * .7 + ph) * .012; gp.rotation.x = Math.cos(time * .6 + ph) * .01; });
      grassU.uTime.value = time; grassU.uGrow.value = ss(.3, .5, t); grass.visible = grassU.uGrow.value > .01; farTrees.visible = t > .3; wn.offset.set(time * .015, time * .01);
      mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
      const cu = ss(.02, 1, t), k = ss(.04, .62, t);
      posC.getPoint(cu, cam.position); tgtC.getPoint(cu, look);
      cam.position.x += mouse.x * 3 * k + Math.sin(time * .25) * .2 * k; cam.position.y -= mouse.y * 1.1 * k;
      cam.lookAt(look); cam.fov = 42 - 7 * ss(.6, 1, t); cam.updateProjectionMatrix();
      dm.opacity = .35 * ss(.3, .6, t) * (1 - d); dust.visible = dm.opacity > .01;
      if (dust.visible) { for (let i = 0; i < NP; i++) { dp[i * 3 + 1] += dt * (.1 + (i % 5) * .02); dp[i * 3] += Math.sin(time + i) * dt * .1; if (dp[i * 3 + 1] > 8) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; }
      lens.uniforms.uTime.value = time; lens.uniforms.uWarm.value = d; bloom.strength = .12 + .22 * d;
    };

    const rs = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); comp.setPixelRatio(Math.min(devicePixelRatio, 1.75)); comp.setSize(w, h); bloom.resolution.set(w / 2, h / 2); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(rs); ro.observe(el); rs();
    const io = new IntersectionObserver(([e]) => { s.vis = e.isIntersecting; }); io.observe(tr);
    // scroll drives the build: the stage is pinned while you scroll through the track; scroll up to un-build
    const onScroll = () => { const b = tr.getBoundingClientRect(), span = b.height - innerHeight; s.target = span > 0 ? clamp(-b.top / span / .92) : 0; };
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); onScroll(); s.t = s.target;

    const showCh = (i) => {
      const c = chap.current; if (!c) return;
      num.current.textContent = `0${i + 1} / 0${CH.length}`; tit.current.textContent = CH[i][1]; sub.current.textContent = CH[i][2];
      c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    };
    let raf, last = performance.now(), time = 0;
    apply(0, 0, 0); comp.render();
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, .05); last = now;
      if (!s.vis) return;
      time += dt;
      s.t += (s.target - s.t) * (1 - Math.exp(-dt * 5)); if (Math.abs(s.target - s.t) < 1e-4) s.t = s.target;
      apply(s.t, time, dt); comp.render(); if (hint.current) hint.current.style.opacity = 1 - ss(.01, .05, s.t);
      let ci = 0; CH.forEach(([a], i) => { if (s.t >= a) ci = i; });
      if (ci !== s.ch) { s.ch = ci; showCh(ci); }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); ro.disconnect(); io.disconnect(); comp.dispose(); pm.dispose(); if (envRT) envRT.dispose(); r.dispose(); if (r.domElement.parentNode === el) el.removeChild(r.domElement); };
  }, []);

  return (
    <div className="bb" id="process" ref={track}>
      <div className="bb__stage">
        <div ref={mount} className="bb__gl" />
        <div ref={chap} className="bb__chap"><small ref={num} /><b><span ref={tit} /></b><p ref={sub} /></div>
        <div className="bb__cap"><small>The first line</small><span>is always human.</span></div>
        <div ref={hint} className="bb__hint"><i />Scroll to build</div>
      </div>
    </div>
  );
}