import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { submitEnquiry } from '../api';
import { CONTACT } from '../content';
import './tour.css';

const H = 3, T = 0.15, W = 10.4, D = 11.2;
// label, camera position, look-at (metres)
const WP = [
  ['Exterior', [4.6, 2.4, -13], [4.6, 1.5, 0]],
  ['Rooftop terrace', [-4.5, 9.5, -7], [4.6, 3.6, 4]],
  ['Entrance', [4.6, 1.6, 0.6], [4.6, 1.4, 4]],
  ['Living room', [3.6, 1.6, 1.8], [1.8, 1, 5.5]],
  ['Kitchen', [6.7, 1.8, 3.2], [8.8, .9, .6]],
  ['Dining table', [5.8, 1.9, 4.9], [4, .7, 2.8]],
  ['Master bedroom', [3.8, 1.6, 7.4], [2.2, .8, 10.8]],
  ['Bathroom', [5.9, 1.6, 9], [7.6, 1.1, 10.4]],
  ['Wardrobe', [3.6, 1.6, 8.2], [.4, 1.1, 8.4]],
  ['Living room', [4.2, 1.6, 6], [5.4, 1.4, 5.4]],
  ['Bedroom 2', [7.2, 1.6, 5.4], [10.4, 1.1, 5.4]],
  ['Make it yours', [4.6, 20, -15], [5.2, 0, 5.6]],
];
const ROOMS = [['Living', 0, 0, 6.2, 6.4, 3], ['Kitchen', 6.2, 0, 4.2, 3.6, 4], ['Bedroom 2', 6.2, 3.6, 4.2, 4, 10], ['Master', 0, 6.4, 5, 4.8, 6], ['Bath', 5, 7.6, 3, 3.6, 7]];
const sm = (x) => x * x * (3 - 2 * x);
const S = 14;

export default function HouseTour() {
  const mount = useRef(), sec = useRef(), co = useRef(), bar = useRef(), dot = useRef();
  const st = useRef({ xray: false, free: false, night: false, yaw: 0, pitch: 0, api: {} });
  const [label, setLabel] = useState('Exterior');
  const [xray, setXray] = useState(false), [night, setNight] = useState(false), [free, setFree] = useState(false);
  const [open, setOpen] = useState(false), [msg, setMsg] = useState('');
  const [f, setF] = useState({ name: '', phone: '', date: '' });

  useEffect(() => {
    const s = st.current, el = mount.current;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#b9d2ea'); scene.fog = new THREE.Fog('#c9d9e8', 35, 100);
    const cam = new THREE.PerspectiveCamera(60, 1, .1, 200);
    const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .95; r.toneMapping = THREE.ACESFilmicToneMapping; el.appendChild(r.domElement);
    const pmrem = new THREE.PMREMGenerator(r), envRT = pmrem.fromScene(new RoomEnvironment(), .04); scene.environment = envRT.texture;
    const oc = new OrbitControls(cam, r.domElement); oc.enabled = false; oc.target.set(5.2, 1, 5.6); oc.enableDamping = true;

    const hemi = new THREE.HemisphereLight('#cfe2ff', '#8a6f52', .55); scene.add(hemi);
    const lamps = [];
    const sun = new THREE.DirectionalLight('#fff0d6', 2.6); sun.position.set(14, 24, -10); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0002; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 70 }); scene.add(sun);
    [[3, 1.5, 3], [8.3, 2.6, 1.8], [2.5, 2.6, 8.8], [6.5, 2.6, 9.4], [8.5, 2.6, 5.6]].forEach(([x, y, z]) => { const l = new THREE.PointLight('#ffd9a6', 4, 7, 2); l.position.set(x, y, z); scene.add(l); lamps.push(l); });

    // ---- procedural photo-style textures (no downloads) ----
    const rnd = (a, b) => a + Math.random() * (b - a);
    const tex = (base, draw, tile = 1) => {
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
      g.fillStyle = base; g.fillRect(0, 0, 512, 512); draw && draw(g);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${rnd(.02, .08)})`; g.fillRect(rnd(0, 512), rnd(0, 512), 2, 2); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t;
    };
    const planks = (g) => { for (let i = 0; i < 8; i++) { const y = i * 64; g.fillStyle = `rgba(60,30,10,${rnd(0, .22)})`; g.fillRect(0, y, 512, 64); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(50,25,8,${rnd(.08, .25)})`; g.beginPath(); const v = y + rnd(4, 60); g.moveTo(0, v); g.bezierCurveTo(170, v + rnd(-7, 7), 340, v + rnd(-7, 7), 512, v); g.stroke(); } g.fillStyle = '#3b2414'; g.fillRect(0, y, 512, 2); g.fillRect(rnd(0, 500), y, 2, 64); } };
    const bricks = (g) => { for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = `hsl(${rnd(10, 20)},${rnd(38, 52)}%,${rnd(32, 46)}%)`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } };
    const tiles = (g) => { g.strokeStyle = 'rgba(90,85,75,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 256, 256, 256); };
    const veins = (g) => { for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(110,105,100,${rnd(.1, .35)})`; g.lineWidth = rnd(.5, 2.5); g.beginPath(); let x = rnd(0, 512), y = 0; g.moveTo(x, y); while (y < 512) { x += rnd(-40, 40); y += rnd(20, 60); g.lineTo(x, y); } g.stroke(); } };
    const weave = (g) => { for (let i = 0; i < 512; i += 5) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(i, 0, 2, 512); g.fillRect(0, i, 512, 2); } };

    const M = (c, ro = .7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: ro, envMapIntensity: .45, ...o });
    const TM = (t, ro, o = {}) => M('#ffffff', ro, { map: t, bumpMap: t, bumpScale: .6, ...o });
    const wallM = TM(tex('#e9e3d8', null, 1.5), .92), roofM = TM(tex('#8d8a84', null, 2), .9);
    const brickM = TM(tex('#c9c0b2', bricks, 1.6), .95), woodT = tex('#8a5a36', planks, 1.2);
    const wood = TM(woodT, .45), floorW = TM(tex('#a9784c', planks, 1.6), .35), tileM = TM(tex('#d9d4c9', tiles, 1.2), .2);
    const marble = TM(tex('#ece9e3', veins, 1.5), .12), fab = (c) => TM(tex(c, weave, .5), .95);
    const sofaF = fab('#6d7178'), linen = fab('#eeeae2'), throwF = fab('#3f5670'), leather = M('#7a4a2e', .5);
    const white = M('#f1efea', .35), dark = M('#17181a', .25, { metalness: .4 }), steel = M('#c4c9ce', .25, { metalness: .9 }), brass = M('#b8954a', .3, { metalness: .9 });
    const glassM = M('#bcd8e6', .03, { metalness: .2, transparent: true, opacity: .25, envMapIntensity: 1.5 });
    const glow = M('#fff1d6', .4, { emissive: new THREE.Color('#ffc27a'), emissiveIntensity: 1.1 });

    const add = (o, p = scene) => { o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const scaleUV = (g, w, h, d) => { const uv = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < uv.count; i++) { const [a, b] = s[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } return g; };
    const box = (w, h, d, m, x, y, z, p) => { const o = new THREE.Mesh(scaleUV(new THREE.BoxGeometry(w, h, d), w, h, d), m); o.position.set(x, y + h / 2, z); return add(o, p); };
    const soft = (w, h, d, m, x, y, z, rad = .08) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(rad, w / 2.1, h / 2.1, d / 2.1)), m); o.position.set(x, y + h / 2, z); return add(o); };
    const cyl = (rt, rb, h, m, x, y, z, seg = 24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y + h / 2, z); return add(o); };

    // ground, lawn, paving
    const flat = (rad, m, y) => { const g = new THREE.CircleGeometry(rad, 64).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rad * 2, uv.getY(i) * rad * 2); const o = new THREE.Mesh(g, m); o.position.set(5.2, y, 5.6); o.receiveShadow = true; scene.add(o); };
    flat(60, TM(tex('#58703a', (g) => { for (let i = 0; i < 6000; i++) { g.fillStyle = `hsl(${rnd(70, 110)},${rnd(30, 50)}%,${rnd(22, 42)}%)`; g.fillRect(rnd(0, 512), rnd(0, 512), 2, rnd(3, 9)); } }, 2.5), 1), -.07);
    box(1.6, .05, 7.5, tileM, 4.6, -.05, -3.85); box(3, .05, 9, TM(tex('#55565a', null, 1), .95), 8.9, -.05, -4.6);

    // floors
    [[0, 0, 6.2, 6.4, tileM], [6.2, 0, 4.2, 3.6, tileM], [6.2, 3.6, 4.2, 4, floorW], [0, 6.4, 5, 4.8, floorW], [5, 7.6, 3, 3.6, marble], [5, 6.4, 1.2, 1.2, tileM], [8, 7.6, 2.4, 3.6, tileM]].forEach(([x, z, w, d, m]) => box(w, .06, d, m, x + w / 2, -.06, z + d / 2));

    // walls with framed windows, sills and lintels
    const wall = (x1, z1, x2, z2, ops = []) => {
      const hz = z1 === z2, a = hz ? x1 : z1, b = hz ? x2 : z2, fx = hz ? z1 : x1;
      const at = (l, h, th, m, c, y) => (hz ? box(l, h, th, m, c, y, fx) : box(th, h, l, m, fx, y, c));
      const part = (p, q, y0, y1) => { if (q - p > .01 && y1 - y0 > .01) { at(q - p, y1 - y0, T, wallM, (p + q) / 2, y0); if (!y0) at(q - p, .09, T + .03, white, (p + q) / 2, 0); } };
      let cur = a;
      [...ops].sort((p, q) => p[0] - q[0]).forEach(([c, w, sill, top]) => {
        part(cur, c - w / 2, 0, H); part(c - w / 2, c + w / 2, 0, sill); part(c - w / 2, c + w / 2, top, H);
        at(w + .16, .08, T + .06, wood, c, top);
        [c - w / 2, c + w / 2].forEach((e) => at(.06, top - sill, T + .04, wood, e, sill));
        if (sill > 0) { at(w, top - sill, .02, glassM, c, sill); at(.04, top - sill, .06, dark, c, sill); at(w + .2, .06, T + .14, marble, c, sill - .06); }
        cur = c + w / 2;
      });
      part(cur, b, 0, H);
    };
    wall(0, 0, W, 0, [[4.6, 1.2, 0, 2.2], [8.6, 2, 1, 2.2]]); wall(0, D, W, D, [[2.2, 2, .9, 2.2], [6.8, .8, 1.4, 2.1]]);
    wall(0, 0, 0, D, [[2.4, 2.2, .5, 2.4]]); wall(W, 0, W, D, [[5.4, 2, .9, 2.2]]);
    wall(6.2, 0, 6.2, 3.6, [[1.8, 2.6, 0, 2.4]]); wall(6.2, 3.6, 6.2, 7.6, [[5.4, 1, 0, 2.1]]);
    wall(6.2, 3.6, W, 3.6); wall(0, 6.4, 5, 6.4, [[4.2, 1, 0, 2.1]]); wall(5, 6.4, 5, D, [[9, 1, 0, 2.1]]);
    wall(5, 7.6, W, 7.6); wall(5, 6.4, 6.2, 6.4); wall(8, 7.6, 8, D);

    // facade: brick cladding, plinth, entrance canopy, open timber door
    box(3.9, H, .07, brickM, 1.95, 0, -.11); box(.6, H, .07, brickM, 10.1, 0, -.11);
    box(4, .18, .12, roofM, 2, -.06, -.14); box(5.1, .18, .12, roofM, 7.85, -.06, -.14);
    box(2.4, .14, 1.3, roofM, 4.6, 2.45, -.7); [3.55, 5.65].forEach((x) => box(.12, 2.45, .12, wood, x, 0, -1.25));
    box(2, .08, .8, marble, 4.6, -.06, -.5); box(.05, 2.15, 1.1, wood, 3.99, 0, .6); box(.08, .25, .03, brass, 4.04, .95, 1.05);
    [3.75, 5.45].forEach((x) => box(.1, .25, .1, glow, x, 1.75, -.18));

    // roof slab, cornice, parapet
    const roof = new THREE.Group(); scene.add(roof);
    box(W + .5, .22, D + .5, roofM, W / 2, H, D / 2, roof);
    [[W / 2, -.2, W + .5, .15], [W / 2, D + .2, W + .5, .15], [-.2, D / 2, .15, D + .25], [W + .2, D / 2, .15, D + .25]].forEach(([x, z, w, d]) => { box(w, .5, d, wallM, x, H + .22, z, roof); box(w + .08, .07, d + .08, marble, x, H + .72, z, roof); });
    box(1.6, 1, 1.6, wallM, 8.6, H + .22, 9, roof);

    // ---- furniture ----
    const rug = (w, d, x, z, c) => box(w, .015, d, fab(c), x, 0, z);
    const legs = (x, z, w, d, h, m = wood) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cyl(.028, .018, h, m, x + a * w / 2, 0, z + b * d / 2, 10));

    // sofa: plinth, separate seat and back cushions, rolled arms
    rug(3.4, 2.5, 2.4, 4.7, '#cfc5b0'); legs(2.4, 5.75, 2.6, .8, .12);
    soft(2.8, .26, 1, sofaF, 2.4, .12, 5.75); soft(2.8, .55, .24, sofaF, 2.4, .35, 6.18);
    [-.78, 0, .78].forEach((d) => { soft(.76, .18, .76, sofaF, 2.4 + d, .36, 5.65, .09); soft(.74, .46, .2, sofaF, 2.4 + d, .53, 5.98, .1); });
    [-1.3, 1.3].forEach((d) => soft(.24, .34, 1, sofaF, 2.4 + d, .34, 5.75, .11));
    soft(.42, .36, .14, throwF, 1.45, .55, 5.8, .07); soft(.42, .36, .14, leather, 3.35, .55, 5.8, .07);
    box(1.2, .05, .7, marble, 2.4, .38, 4.5); legs(2.4, 4.5, 1.05, .55, .38, brass);
    box(2.2, .45, .42, wood, 1.8, .06, .32); soft(1.6, .9, .05, dark, 1.8, .75, .12, .01);
    soft(.8, .3, .8, leather, 4.9, .14, 4.8); soft(.18, .55, .8, leather, 5.25, .4, 4.8); [-.34, .34].forEach((d) => soft(.7, .22, .14, leather, 4.9, .4, 4.8 + d)); legs(4.9, 4.8, .65, .65, .14);

    // dining table, four chairs, place settings
    box(1.8, .06, 1, wood, 4.4, .72, 3); legs(4.4, 3, 1.6, .8, .72);
    [[4, 2.3, 1], [4.8, 2.3, 1], [4, 3.7, -1], [4.8, 3.7, -1]].forEach(([x, z, s]) => {
      soft(.46, .08, .46, linen, x, .43, z, .03); legs(x, z, .38, .38, .43); soft(.44, .42, .06, wood, x, .58, z - s * .22, .02); [-.18, .18].forEach((d) => box(.035, .16, .035, wood, x + d, .48, z - s * .22));
      cyl(.14, .14, .012, white, x, .78, z + s * .4); cyl(.035, .025, .11, glassM, x + .19, .78, z + s * .37);
    });
    [2.4, 4.4].forEach((x, i) => { const z = i ? 3 : 4.6; cyl(.008, .008, .85, dark, x, 2.15, z, 6); cyl(.07, .28, .22, brass, x, 1.95, z); cyl(.2, .2, .02, glow, x, 1.94, z); });

    // kitchen: base units with shutters and handles, stone counter, uppers, chimney, fridge, island
    box(3.8, .1, .52, dark, 8.3, 0, .38); box(3.8, .76, .6, white, 8.3, .1, .37); box(3.86, .05, .66, marble, 8.3, .86, .4);
    for (let i = 0; i < 6; i++) { const x = 6.72 + i * .633; box(.6, .72, .02, wood, x, .12, .68); box(.22, .02, .025, steel, x, .74, .70); }
    box(3.8, .55, .02, tileM, 8.3, .91, .09);
    [[6.62, .62], [7.26, .62], [10.02, .6]].forEach(([x, w]) => { box(w - .02, .75, .36, wood, x, 1.55, .25); box(.02, .2, .025, steel, x + w / 2 - .08, 1.65, .44); box(w - .04, .02, .3, glow, x, 1.53, .25); });
    box(.6, .015, .45, dark, 9.2, .91, .38); [-.14, .14].forEach((d) => cyl(.09, .09, .02, steel, 9.2 + d, .92, .38));
    box(.6, .02, .42, steel, 7.7, .91, .4); cyl(.018, .018, .3, steel, 7.7, .91, .17, 10);
    soft(.8, 1.95, .72, steel, 9.95, 0, 3.1, .03); box(.02, .6, .04, dark, 9.53, 1.0, 2.95);
    box(1.7, .86, .8, wood, 8.3, 0, 2.2); box(1.95, .06, 1, marble, 8.3, .86, 2.2);
    [7.8, 8.4, 9].forEach((x) => { cyl(.025, .025, .6, dark, x, 0, 3.0, 10); soft(.34, .08, .34, leather, x, .6, 3.0, .04); });

    // beds: upholstered headboard, mattress, duvet, pillows, nightstands, lamps
    const lamp = (x, z) => { box(.45, .5, .45, wood, x, 0, z); box(.3, .015, .02, brass, x, .32, z - .23); cyl(.05, .08, .24, brass, x, .5, z); cyl(.1, .15, .2, glow, x, .74, z); };
    rug(2.8, 2.4, 2.2, 9.6, '#cabfa8');
    soft(1.9, .26, 2.15, wood, 2.2, .08, 10, .03); soft(1.8, .24, 2.05, linen, 2.2, .32, 10); soft(1.9, .1, 1.35, throwF, 2.2, .52, 9.65, .05);
    [1.75, 2.65].forEach((x) => soft(.7, .16, .42, linen, x, .54, 10.75)); soft(2.1, 1.05, .14, sofaF, 2.2, .1, 11.04);
    lamp(.7, 10.8); lamp(3.7, 10.8); soft(1.5, .42, .45, leather, 2.2, 0, 8.6);
    rug(2.6, 2, 8.6, 5.4, '#aebbc0');
    soft(2.15, .26, 1.5, wood, 9.15, .08, 5.4, .03); soft(2.05, .22, 1.42, linen, 9.15, .32, 5.4); soft(1.3, .1, 1.5, throwF, 8.75, .5, 5.4, .05);
    [5.05, 5.75].forEach((z) => soft(.4, .15, .6, linen, 9.9, .52, z)); soft(.12, 1, 1.65, sofaF, 10.25, .1, 5.4);
    lamp(10.05, 4.25); lamp(10.05, 6.55);
    box(1.4, .05, .6, wood, 7.8, .72, 3.95); legs(7.8, 3.95, 1.25, .45, .72, dark); soft(.46, .08, .46, leather, 7.8, .44, 4.55); legs(7.8, 4.55, .38, .38, .44, dark);

    // wardrobes: carcass, panelled doors, long handles, mirror, loft
    const wardrobe = (x, z, len, alongZ) => {
      const put = (w, h, d, m, off, y, out) => (alongZ ? box(d, h, w, m, x + out, y, z + off) : box(w, h, d, m, x + off, y, z - out));
      put(len, 2.5, .56, wood, 0, 0, 0);
      const n = Math.round(len / .48), dw = len / n;
      for (let i = 0; i < n; i++) { const o = -len / 2 + dw * (i + .5), m = i === 1 ? M('#dfe8ec', .02, { metalness: 1, envMapIntensity: 1 }) : wood; put(dw - .02, 1.9, .025, m, o, .08, .29); put(dw - .02, .46, .025, wood, o, 2.01, .29); put(.02, .5, .03, brass, o + (i % 2 ? -1 : 1) * (dw / 2 - .06), .9, .31); }
    };
    wardrobe(.38, 8.3, 2.4, true); wardrobe(8.3, 7.24, 1.9, false);

    // bathroom
    box(.9, .8, .48, wood, 6, .05, 10.85); box(.96, .05, .52, marble, 6, .85, 10.84); soft(.45, .12, .34, white, 6, .9, 10.84); box(.7, .9, .03, M('#dfe8ec', .02, { metalness: 1, envMapIntensity: 1 }), 6, 1.25, 11.09);
    soft(.4, .42, .62, white, 7.55, 0, 10.75); soft(.42, .5, .18, white, 7.55, .4, 11); box(.02, 2, 1.2, glassM, 6.9, 0, 8.3); cyl(.015, .015, 1.9, steel, 7.8, 0, 8, 8); cyl(.11, .11, .03, steel, 7.7, 1.9, 8.1);

    // art, curtains, ceiling downlights
    const art = (w, h, d, x, y, z, c) => { box(w, h, d, wood, x, y, z); box(w > d ? w - .1 : d + .005, h - .1, w > d ? d + .005 : d - .1, M(c, .9), x, y + .05, z); };
    art(.04, .8, 1.4, 10.3, 1.4, 5.4, '#6b8f9c');
    const curtain = (x, z, alongZ) => { for (let i = 0; i < 5; i++) cyl(.055, .065, 2.6, linen, x + (alongZ ? 0 : (i - 2) * .09), 0, z + (alongZ ? (i - 2) * .09 : 0), 10); };
    curtain(.18, 1.05, true); curtain(.18, 3.75, true); curtain(10.22, 4.15, true); curtain(10.22, 6.65, true); curtain(.95, 11.02); curtain(3.45, 11.02);
    [[3, 3], [1.5, 1.2], [4.8, 1.2], [8.3, 1.2], [8.4, 2.8], [2.5, 8.2], [6.5, 9.4], [8.5, 5.6]].forEach(([x, z]) => cyl(.09, .09, .02, glow, x, 2.975, z));

    // ---- rooftop terrace (part of the roof group) ----
    const TOP = H + .22, up = (w, h, d, m, x, y, z) => box(w, h, d, m, x, TOP + y, z, roof);
    up(W, .04, D, TM(tex('#b9785a', tiles, 1), .85), W / 2, 0, D / 2);
    // stair room door and overhead water tank
    up(.8, .9, .04, wood, 8.6, 0, 8.18);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1, 32), dark); tank.position.set(8.6, TOP + 1.55, 9); add(tank, roof);
    // timber pergola with outdoor seating
    [[.6, .6], [4.4, .6], [.6, 4], [4.4, 4]].forEach(([x, z]) => up(.14, 2.3, .14, wood, x, 0, z));
    [.6, 4].forEach((z) => up(4.3, .14, .12, wood, 2.5, 2.3, z));
    for (let x = .6; x <= 4.4; x += .38) up(.07, .09, 3.8, wood, x, 2.44, 2.3);
    up(2.2, .35, .8, wood, 2.5, 0, 3.5); up(2.1, .15, .75, linen, 2.5, .35, 3.5); up(2.2, .5, .15, linen, 2.5, .45, 3.85);
    up(1, .35, .6, marble, 2.5, 0, 2.3); [1.1, 3.9].forEach((x) => { up(.65, .4, .65, wood, x, 0, 2.1); up(.6, .12, .6, linen, x, .4, 2.1); });
    // solar panels on stands
    const solar = M('#14243f', .15, { metalness: .7 });
    [6.2, 7.6, 9].forEach((x) => [1.4, 3.6].forEach((z) => { up(.08, .35, .08, steel, x, 0, z); const p = up(1.2, .05, 1.7, solar, x, .42, z); p.rotation.x = -.25; }));

    // ---- extra interiors ----
    const books = ['#8b3a3a', '#3a5a8b', '#d9c9a0', '#4a7a5a'].map((c) => M(c, .8));
    // foyer shoe cabinet, TV wall slats, bookshelf, floor lamp, crockery unit
    box(.7, .9, .35, wood, 5.75, 0, .27); box(.74, .04, .39, marble, 5.75, .9, .27);
    for (let i = 0; i < 16; i++) box(.06, 2.3, .04, wood, .75 + i * .14, .55, .1);
    box(.32, 2.1, 1.4, wood, .24, 0, 5.2);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) box(.05, .24 + (i % 3) * .04, .1, books[(row + i) % 4], .42, .28 + row * .48, 4.7 + i * .12);
    cyl(.16, .16, .03, dark, .55, 0, 6); cyl(.015, .015, 1.5, brass, .55, .03, 6, 8); cyl(.14, .22, .28, glow, .55, 1.5, 6);
    box(.42, 1.9, .95, wood, 5.9, 0, 4.15); box(.02, 1, .8, glassM, 5.68, .8, 4.15);
    // kitchen: microwave, storage jars, open shelf
    box(.5, .3, .35, dark, 10, .91, .38); box(1, .04, .22, wood, 9.2, 2.3, .18);
    [8.85, 9.1, 9.35, 9.55].forEach((x, i) => cyl(.07, .07, .16 + (i % 2) * .08, i % 2 ? white : glassM, x, 2.34, .18));
    // dressers with mirrors, wall AC units, clock
    const mirror = M('#dfe8ec', .02, { metalness: 1, envMapIntensity: 1 });
    [[4.72, 10.3, -1], [6.5, 6.7, 1]].forEach(([x, z, s]) => { box(.45, .75, 1, wood, x, 0, z); box(.03, .9, .7, mirror, x - s * .2, .95, z); box(.4, .08, .4, leather, x + s * .55, .4, z); legs(x + s * .55, z, .3, .3, .4); [-.2, .2].forEach((d) => cyl(.035, .045, .14, brass, x, .75, z + d)); });
    soft(.24, .3, .95, white, .2, 2.2, 9.7); soft(.95, .3, .24, white, 8.4, 2.2, 3.8);
    const clock = cyl(.22, .22, .04, white, 4.2, 2.1, 6.3); clock.rotation.x = Math.PI / 2;
    // spinning ceiling fans
    const fans = [[2.6, 4.2], [2.3, 9.2], [8.5, 5.4]].map(([x, z]) => {
      cyl(.012, .012, .28, steel, x, 2.72, z, 8);
      const g = new THREE.Group(); g.position.set(x, 2.7, z); scene.add(g); cyl(.1, .1, .07, brass, x, 2.67, z);
      [0, 1, 2].forEach((i) => { const a = (i * Math.PI * 2) / 3, b = box(.62, .015, .13, wood, Math.cos(a) * .4, 0, Math.sin(a) * .4, g); b.rotation.y = -a; });
      return g;
    });

    // outdoor trees only (thousands of individual leaves)
    const bark = TM(tex('#5a4636', planks, .6), 1), leafG = new THREE.CircleGeometry(.11, 6).scale(1, .55, 1), leafM = M('#ffffff', .8, { side: THREE.DoubleSide });
    const q = new THREE.Object3D(), col = new THREE.Color(), v = new THREE.Vector3();
    [[-3.5, -3, 1.1], [13.8, -2, 1.2], [-4.5, 6, 1.3], [14.5, 8, 1], [2, 15.5, 1.2], [8, 16, 1.1], [-5, 13, 1]].forEach(([x, z, s]) => {
      cyl(.09 * s, .19 * s, 2.3 * s, bark, x, 0, z, 12);
      const im = new THREE.InstancedMesh(leafG, leafM, 1800);
      for (let i = 0; i < 1800; i++) { v.randomDirection().multiplyScalar(Math.cbrt(Math.random()) * 1.35 * s); q.position.set(x + v.x, 2.8 * s + v.y * .85, z + v.z); q.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); q.updateMatrix(); im.setMatrixAt(i, q.matrix); im.setColorAt(i, col.setHSL(rnd(.22, .31), rnd(.35, .55), rnd(.17, .34))); }
      add(im);
    });

    // parked car
    const paint = new THREE.MeshPhysicalMaterial({ color: '#5d1f24', metalness: .6, roughness: .3, clearcoat: 1 });
    soft(1.85, .6, 4.2, paint, 8.9, .3, -4.6, .25); soft(1.65, .55, 2.2, M('#1c2a33', .05, { metalness: .8 }), 8.9, .82, -4.4, .25); soft(1.6, .08, 1.5, paint, 8.9, 1.34, -4.4);
    [[-.88, -3.2], [.88, -3.2], [-.88, -6], [.88, -6]].forEach(([dx, z]) => { cyl(.33, .33, .24, M('#111', .9), 8.9 + dx, .21, z).rotation.z = Math.PI / 2; cyl(.18, .18, .26, steel, 8.9 + dx, .2, z).rotation.z = Math.PI / 2; });

    // ---- reference-style interiors: tray ceilings with cove light, chandelier, accent wall, rugs, plants ----
    const cove = M('#fff4e0', .4, { emissive: new THREE.Color('#ffb866'), emissiveIntensity: .5 });
    const trayM = M('#f4ece0', .9, { emissive: new THREE.Color('#ffcf94'), emissiveIntensity: .12 });
    const tray = (x0, z0, w, d, bw = .5) => {
      const cx = x0 + w / 2, cz = z0 + d / 2, y = H - .12, rx = x0 + .15 + bw, rz = z0 + .15 + bw, rw = w - .3 - 2 * bw, rd = d - .3 - 2 * bw;
      box(rw, .01, rd, trayM, rx + rw / 2, H - .012, rz + rd / 2);
      box(w - .3, .12, bw, white, cx, y, z0 + .15 + bw / 2); box(w - .3, .12, bw, white, cx, y, z0 + d - .15 - bw / 2);
      box(bw, .12, rd, white, x0 + .15 + bw / 2, y, cz); box(bw, .12, rd, white, x0 + w - .15 - bw / 2, y, cz);
      box(rw, .02, .04, cove, rx + rw / 2, H - .1, rz + .03); box(rw, .02, .04, cove, rx + rw / 2, H - .1, rz + rd - .03);
      box(.04, .02, rd, cove, rx + .03, H - .1, rz + rd / 2); box(.04, .02, rd, cove, rx + rw - .03, H - .1, rz + rd / 2);
    };
    tray(0, 0, 6.2, 6.4); tray(0, 6.4, 5, 4.8); tray(6.2, 3.6, 4.2, 4);
    // backlit niches around the TV wall
    box(.03, 2.2, .05, cove, .62, .6, .14); box(.03, 2.2, .05, cove, 2.98, .6, .14); box(2.2, .02, .03, cove, 1.8, .04, .52);
    // green fluted accent wall behind the sofa, cove light on top, round gold mirror
    box(3.62, 1.9, .02, M('#223a30', .7), 1.9, 1, 6.31);
    const green = M('#2d4a3e', .55);
    for (let i = 0; i < 30; i++) box(.07, 1.9, .04, green, .16 + i * .12, 1, 6.3);
    box(3.62, .03, .05, cove, 1.9, 2.92, 6.28);
    cyl(.52, .52, .04, brass, 2.4, 1.93, 6.27).rotation.x = Math.PI / 2; cyl(.47, .47, .05, mirror, 2.4, 1.93, 6.255).rotation.x = Math.PI / 2;
    // foyer chandelier: brass arms with glowing globes
    const chand = (x, z, y) => {
      const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
      cyl(.012, .012, .8, brass, x, y + .05, z, 8); cyl(.07, .05, .14, brass, x, y - .07, z);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, L = .5 + (i % 2) * .22, h = (i % 2) * .12;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, L, 6), brass); arm.rotation.z = Math.PI / 2; arm.rotation.y = -a; arm.position.set(Math.cos(a) * L / 2, h, Math.sin(a) * L / 2); g.add(arm);
        const b = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), glow); b.position.set(Math.cos(a) * L, h, Math.sin(a) * L); g.add(b);
      }
    };
    chand(4.6, 1.3, 2.2);
    // patterned rugs over the plain ones
    const rugPat = (base, ac, bc) => tex(base, (g) => { g.strokeStyle = ac; g.lineWidth = 10; g.strokeRect(24, 24, 464, 464); g.strokeStyle = bc; g.lineWidth = 4; g.strokeRect(52, 52, 408, 408); g.fillStyle = bc; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.save(); g.translate(112 + i * 72, 112 + j * 72); g.rotate(Math.PI / 4); g.globalAlpha = .35; g.fillRect(-16, -16, 32, 32); g.restore(); } }, 1);
    const prug = (w, d, x, z, t) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, .02, d), TM(t, 1, { bumpScale: .3 })); o.position.set(x, .012, z); o.receiveShadow = true; scene.add(o); };
    prug(3.4, 2.5, 2.4, 4.7, rugPat('#c9bda4', '#7a6a45', '#2d4a3e')); prug(2.8, 2.4, 2.2, 9.6, rugPat('#cbbfa8', '#8a7b55', '#3f5670')); prug(2.6, 2, 8.6, 5.4, rugPat('#b3c0c4', '#56707a', '#8a7b55'));
    // potted plants
    const leafP = new THREE.CircleGeometry(.2, 8).scale(.55, 1, 1).translate(0, .2, 0), plantM = M('#3e6b3a', .7, { side: THREE.DoubleSide }), potM = M('#e8e2d6', .4);
    const plant = (x, z, s) => {
      cyl(.17 * s, .12 * s, .34 * s, potM, x, 0, z); cyl(.15 * s, .15 * s, .02 * s, M('#2a1f16', 1), x, .33 * s, z);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, lf = new THREE.Mesh(leafP, plantM); lf.position.set(x + Math.cos(a) * .05 * s, .36 * s, z + Math.sin(a) * .05 * s); lf.rotation.set(.3 + (i % 5) * .14, a, 0, 'YXZ'); lf.scale.setScalar((.8 + (i % 4) * .18) * s); lf.castShadow = true; scene.add(lf); }
    };
    plant(5.7, 5.9, 1.3); plant(3.3, .55, 1.5); plant(4.55, 8.9, 1.2); plant(6.6, 4.1, 1.2);

    // ---- exterior: hedges and night lighting (entrance, path, facade wash) ----
    const hedgeM = M('#3f6b34', .9);
    [[1, 2.9], [6, 7]].forEach(([a, b]) => { for (let x = a; x <= b; x += .38) { const sp = new THREE.Mesh(new THREE.SphereGeometry(.3 + rnd(0, .08), 12, 10), hedgeM); sp.position.set(x, .3, -.75 + rnd(-.05, .05)); sp.scale.y = .9; add(sp); } });
    const lanternM = M('#fff1d6', .4, { emissive: new THREE.Color('#ffb866'), emissiveIntensity: .2 });
    const gradT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    const nfx = [], nlights = [];
    const halo = (x, y, z, sz, c = '#ffc27a', o = .85) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gradT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); sp.position.set(x, y, z); sp.scale.setScalar(sz); sp.visible = false; scene.add(sp); nfx.push(sp); };
    const pool = (x, y, z, rad, c = '#ffb866', o = .55) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rad, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gradT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.position.set(x, y, z); m.visible = false; scene.add(m); nfx.push(m); };
    const nl = (l, v) => { l.userData.v = v; l.intensity = 0; scene.add(l); nlights.push(l); return l; };
    // lanterns beside the door (existing glow blocks) and canopy downlights
    [3.75, 5.45].forEach((x) => { halo(x, 1.88, -.3, 1.6); nl(new THREE.PointLight('#ffc98a', 0, 6, 2), 6).position.set(x, 1.85, -.6); });
    [4, 4.6, 5.2].forEach((x) => { cyl(.07, .07, .02, lanternM, x, 2.43, -.7); halo(x, 2.38, -.7, .8, '#ffd9a6', .7); });
    pool(4.6, .03, -.5, 1.7, '#ffc27a', .55);
    // path bollards with light pools
    [-1.9, -3.7, -5.5, -7.2].forEach((z) => [3.6, 5.6].forEach((x) => { cyl(.045, .05, .5, dark, x, 0, z, 10); cyl(.055, .055, .08, lanternM, x, .5, z, 10); halo(x, .56, z, .9); pool(x, .012, z, 1.2, '#ffb866', .4); }));
    nl(new THREE.PointLight('#ffc27a', 0, 9, 2), 5).position.set(4.6, .9, -4.2);
    // ground uplights washing the facade
    [[1.95, -.14], [7.2, 0]].forEach(([x, wz]) => {
      cyl(.09, .09, .08, dark, x, 0, -1.3, 12); halo(x, .12, -1.3, .7, '#ffd9a6', .6);
      const sp = nl(new THREE.SpotLight('#ffd6a0', 0, 9, .6, .85, 2), 50); sp.position.set(x, .1, -1.3); sp.target.position.set(x, 2.2, wz); scene.add(sp.target);
    });

    // ---- surroundings: tree uplights, garden and street lamps, lawn and driveway lights, moon, pergola string lights ----
    leafM.emissive.set('#6b5a28'); leafM.emissiveIntensity = 0;
    [[-3.5, -3, 1.1], [13.8, -2, 1.2], [-4.5, 6, 1.3], [14.5, 8, 1], [2, 15.5, 1.2], [8, 16, 1.1], [-5, 13, 1]].forEach(([x, z, k], i) => {
      cyl(.09, .09, .08, dark, x, 0, z - 1, 12); halo(x, .12, z - 1, .8, '#ffd9a6', .7); pool(x, .015, z - .4, 2.2 * k, '#ffc27a', .35);
      if (i < 2) { const sp = nl(new THREE.SpotLight('#ffd6a0', 0, 11, .75, .8, 2), 70); sp.position.set(x, .1, z - 1); sp.target.position.set(x, 2.8 * k, z); scene.add(sp.target); }
    });
    const post = (x, z, h, rad) => { cyl(.04, .05, h, dark, x, 0, z, 10); cyl(.12, .09, .22, lanternM, x, h, z, 12); halo(x, h + .1, z, rad * .9); pool(x, .015, z, rad, '#ffb866', .45); };
    [[3.2, -8.1], [6, -8.1]].forEach(([x, z]) => post(x, z, 1.1, 1.8));
    [[-2, -9], [12.2, -9]].forEach(([x, z]) => post(x, z, 3.8, 3.6));
    const stake = (x, z) => { cyl(.015, .015, .3, dark, x, 0, z, 6); cyl(.1, .06, .06, lanternM, x, .3, z, 12); halo(x, .36, z, .55); pool(x, .015, z, 1.2, '#ffb866', .35); };
    [[-1, 1.5], [-1, 5.5], [-1, 9.5], [11.4, 1.5], [11.4, 5.5], [11.4, 9.5], [1, 12.6], [5.2, 12.6], [9.4, 12.6]].forEach(([x, z]) => stake(x, z));
    [-2.4, -4.6, -6.8].forEach((z) => [7.2, 10.6].forEach((x) => { cyl(.04, .045, .4, dark, x, 0, z, 10); cyl(.05, .05, .07, lanternM, x, .4, z, 10); halo(x, .46, z, .7); pool(x, .015, z, 1, '#ffb866', .35); }));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(3.4, 32, 24), new THREE.MeshBasicMaterial({ color: '#f3f0e4', fog: false })); moon.position.set(14, 38, 88); moon.visible = false; scene.add(moon); nfx.push(moon);
    const mh = new THREE.Sprite(new THREE.SpriteMaterial({ map: gradT, color: '#b8c8ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5, fog: false })); mh.position.copy(moon.position); mh.scale.setScalar(28); mh.visible = false; scene.add(mh); nfx.push(mh);
    [1.4, 3.6].forEach((x) => { for (let z = .7; z < 3.95; z += .4) { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), lanternM); b.position.set(x, TOP + 2.38 - .22 * Math.sin(((z - .6) / 3.4) * Math.PI), z); roof.add(b); } });

    // ---- wider surroundings: boundary wall + gate pillar lights, roads with street lamps, lit neighbours, city glow ----
    const fh = (x, y, z, sz, c = '#ffc27a', o = .8, sy = sz) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gradT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); sp.position.set(x, y, z); sp.scale.set(sz, sy, 1); sp.visible = false; scene.add(sp); nfx.push(sp); };
    const fp = (x, z, rad, c = '#ffb866', o = .4) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rad, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gradT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); m.position.set(x, -.02, z); m.visible = false; scene.add(m); nfx.push(m); };
    { const g = new THREE.Mesh(new THREE.CircleGeometry(220, 48).rotateX(-Math.PI / 2), M('#44593a', 1)); g.position.set(5.2, -.09, 5.6); scene.add(g); }
    const plasterG = M('#d9d3c7', .9);
    const wseg = (cx, cz, lx, lz, front) => { box(lx, .9, lz, plasterG, cx, 0, cz); box(lx + .06, .06, lz + .06, white, cx, .9, cz); if (front) box(lx, .025, .04, cove, cx, .84, cz + .13); };
    wseg(-1.725, -10, 9.55, .22, true); wseg(6.5, -10, .7, .22, true); wseg(13.725, -10, 5.55, .22, true);
    wseg(-6.5, 4.25, .22, 28.5); wseg(16.5, 4.25, .22, 28.5); wseg(5, 18.5, 23, .22);
    [3.3, 5.9, 7.1, 10.7].forEach((x) => {
      box(.5, 1.9, .5, plasterG, x, 0, -10); box(.62, .1, .62, white, x, 1.9, -10); box(.3, .38, .3, lanternM, x, 2, -10); box(.4, .06, .4, white, x, 2.38, -10);
      fh(x, 2.2, -10.2, 1.8); fp(x, -10.8, 1.8, '#ffc27a', .4);
    });
    const asph = TM(tex('#3a3b3e', (g) => { for (let i = 0; i < 2500; i++) { g.fillStyle = `hsl(220,4%,${rnd(18, 34)}%)`; g.fillRect(rnd(0, 512), rnd(0, 512), 2, 2); } }, 4), .95);
    box(200, .03, 6, asph, 5.2, -.06, -17); box(200, .03, 6, asph, 5.2, -.06, 36);
    const street = (x, z, dir) => {
      cyl(.06, .08, 5, dark, x, 0, z, 8); box(.06, .06, 1.3, dark, x, 5, z + dir * .6); box(.5, .08, .25, lanternM, x, 4.95, z + dir * 1.2);
      fh(x, 4.85, z + dir * 1.2, 5, '#ffd9a6', .8); fp(x, z + dir * 1.2, 5.5, '#ffcf8a', .45);
      const bm = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd9a6', opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false })); bm.position.set(x, 2.5, z + dir * 1.2); bm.visible = false; scene.add(bm); nfx.push(bm);
    };
    for (let x = -48; x <= 60; x += 12) { street(x, -13.6, -1); street(x + 6, 32.6, 1); }
    [-9, -3.3, 13.7, 19].forEach((x) => street(x, -11.6, 1));
    // neighbouring houses beyond the back road, windows lit at night
    const winL = new THREE.MeshBasicMaterial({ color: '#a9bdd0', fog: false }), winD = new THREE.MeshBasicMaterial({ color: '#9fb4c8', fog: false }), tones = ['#8d8a84', '#a39b8d', '#7d848c', '#968b80'];
    [[-46, 52, 12, 9, 7], [-28, 50, 14, 8, 8], [-10, 53, 12, 9, 6], [8, 51, 16, 9, 8], [26, 52, 12, 8, 7], [44, 50, 14, 9, 7], [62, 53, 12, 9, 8]].forEach(([x, z, w, d, h], i) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(tones[i % 4], .9)); body.position.set(x, h / 2, z); scene.add(body);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + .6, .5, d + .6), M('#3a3a40', .9)); cap.position.set(x, h + .25, z); scene.add(cap);
      for (let c = 0; c < 3; c++) for (let r = 0; r < (h > 6.5 ? 2 : 1); r++) {
        const lit = Math.random() > .4, wx = x + (c - 1) * (w / 3.2), wy = 2.2 + r * 3, wz = z - d / 2 - .02;
        const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), lit ? winL : winD); wn.position.set(wx, wy, wz); wn.rotation.y = Math.PI; scene.add(wn);
        if (lit) fh(wx, wy, wz - .1, 3.4, '#ffc27a', .4);
      }
      fh(x + w / 2 - 1.5, 2.6, z - d / 2 - .3, 2.2, '#ffd9a6', .6);
    });
    // distant city glow on the horizon
    const cp = [], cc = [];
    for (let i = 0; i < 500; i++) { cp.push(rnd(-90, 100), rnd(1, 14), rnd(78, 98)); cc.push(...(Math.random() < .6 ? [1, .8, .5] : [.8, .9, 1])); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    const city = new THREE.Points(cg, new THREE.PointsMaterial({ map: gradT, size: 2.2, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); city.visible = false; scene.add(city); nfx.push(city);
    fh(5, 5, 97, 200, '#ff9a4a', .28, 36);

    // ---- morning / night ----
    const deck = [[2.6, 2.3], [8, 6]].map(([x, z]) => { const l = new THREE.PointLight('#ffc98a', 0, 8, 2); l.position.set(x, H + 2.2, z); scene.add(l); return l; });
    const starG = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 700 }, () => { const p = new THREE.Vector3().randomDirection().multiplyScalar(90); p.y = Math.abs(p.y) + 4; return p; }));
    const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: '#ffffff', size: .35, fog: false })); scene.add(stars);
    s.api.light = () => {
      const n = s.night;
      scene.background.set(n ? '#0a1226' : '#bcd7f0'); scene.fog.color.set(n ? '#0a1226' : '#d5e0ea');
      hemi.color.set(n ? '#4a5f94' : '#cfe2ff'); hemi.groundColor.set(n ? '#14100e' : '#8a6f52'); hemi.intensity = n ? .25 : .55;
      sun.color.set(n ? '#8fa8e0' : '#ffe2b8'); sun.intensity = n ? .35 : 2.5; sun.position.set(n ? -12 : 18, n ? 22 : 16, -12);
      lamps.forEach((l) => { l.intensity = n ? 9 : 2; }); deck.forEach((l) => { l.intensity = n ? 12 : 0; });
      glow.emissiveIntensity = n ? 2.4 : .35; glassM.emissive.set(n ? '#8a5a22' : '#000000'); stars.visible = n;
      cove.emissiveIntensity = n ? 3.2 : .5; trayM.emissiveIntensity = n ? .7 : .12; lanternM.emissiveIntensity = n ? 3.5 : .2;
      nlights.forEach((l) => { l.intensity = n ? l.userData.v : 0; }); nfx.forEach((o) => { o.visible = n; }); r.toneMappingExposure = n ? 1.15 : .95; leafM.emissiveIntensity = n ? .8 : 0; winL.color.set(n ? '#ffcf8a' : '#a9bdd0'); winD.color.set(n ? '#1b2436' : '#9fb4c8');
      scene.traverse((o) => [o.material].flat().forEach((m) => { if (m?.isMeshStandardMaterial) { m.userData.env ??= m.envMapIntensity; m.envMapIntensity = m.userData.env * (n ? .15 : 1); } }));
    };
    s.api.light();

    const curP = new THREE.Vector3(...WP[0][1]), curL = new THREE.Vector3(...WP[0][2]);
    const tp = new THREE.Vector3(), tl = new THREE.Vector3(), eul = new THREE.Euler(), dir = new THREE.Vector3(), n = WP.length;
    const range = () => { const b = sec.current; return Math.max(1, b.offsetHeight - innerHeight); };
    s.api.goto = (i) => scrollTo({ top: sec.current.getBoundingClientRect().top + scrollY + (i / (n - 1)) * range(), behavior: 'smooth' });
    s.api.set = () => {
      wallM.transparent = roofM.transparent = s.xray; wallM.opacity = s.xray ? .14 : 1; roofM.opacity = s.xray ? .08 : 1; wallM.depthWrite = roofM.depthWrite = !s.xray;
      wallM.needsUpdate = roofM.needsUpdate = true;
      oc.enabled = s.free; if (s.free) { cam.position.set(-6, 15, -12); oc.target.set(5.2, 1, 5.6); }
    };
    let down = false, lx = 0, ly = 0, shown = '';
    const pd = (e) => { down = true; lx = e.clientX; ly = e.clientY; }, pu = () => { down = false; };
    const pm = (e) => { if (!down || s.free) return; s.yaw -= (e.clientX - lx) * .004; s.pitch = Math.max(-.6, Math.min(.6, s.pitch - (e.clientY - ly) * .003)); lx = e.clientX; ly = e.clientY; };
    el.addEventListener('pointerdown', pd); addEventListener('pointerup', pu); el.addEventListener('pointermove', pm);
    const rs = () => { r.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(rs); ro.observe(el); rs();

    let raf, last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, .05); last = now;
      const bb = sec.current.getBoundingClientRect(); if (bb.bottom < 0 || bb.top > innerHeight) return;
      fans.forEach((g) => { g.rotation.y += dt * 3; });
      if (s.free) { roof.visible = !s.xray; oc.update(); r.render(scene, cam); return; }
      const p = Math.min(1, Math.max(0, -bb.top / range())) * (n - 1), i = Math.min(n - 2, Math.floor(p)), u = sm(p - i);
      tp.fromArray(WP[i][1]).lerp(new THREE.Vector3(...WP[i + 1][1]), u); tl.fromArray(WP[i][2]).lerp(new THREE.Vector3(...WP[i + 1][2]), u);
      const k = 1 - Math.exp(-dt * 6); curP.lerp(tp, k); curL.lerp(tl, k);
      cam.position.copy(curP); dir.copy(curL).sub(curP); eul.set(s.pitch, s.yaw, 0, 'YXZ'); dir.applyEuler(eul); cam.lookAt(curP.clone().add(dir));
      roof.visible = !s.xray && p < n - 1.6;
      const lb = WP[Math.round(p)][0]; if (lb !== shown) { shown = lb; setLabel(lb); }
      const hd = (Math.round((Math.atan2(dir.x, dir.z) * 180) / Math.PI) + 360) % 360;
      if (co.current) co.current.textContent = `${curP.x.toFixed(2)}, ${curP.z.toFixed(2)} m · eye ${curP.y.toFixed(2)} m · ${String(hd).padStart(3, '0')}°`;
      if (bar.current) bar.current.style.width = (p / (n - 1)) * 100 + '%';
      if (dot.current) dot.current.setAttribute('transform', `translate(${curP.x * S},${curP.z * S}) rotate(${180 - hd})`);
      r.render(scene, cam);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); el.removeEventListener('pointermove', pm); oc.dispose(); envRT.dispose(); pmrem.dispose(); scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); }); r.dispose(); el.removeChild(r.domElement); };
  }, []);

  const flip = (k, v, set) => { st.current[k] = v; set(v); st.current.api.set(); };
  const send = async (e) => {
    e.preventDefault();
    try { await submitEnquiry({ name: f.name, phone: f.phone, email: '', projectType: 'Site visit', message: `Preferred date: ${f.date}` }, CONTACT); setMsg('Request received. We will confirm within a day.'); }
    catch { setMsg('Could not send. Please call or email us directly.'); }
  };

  return (
    <section id="interior" className="tour" ref={sec} style={{ height: `${WP.length * 80 + 100}vh` }}>
      <div className="tour__stage">
        <div ref={mount} className="tour__gl" />
        <div className="tour__top">
          <span>Walk through the home <i>before it’s built</i></span>
          <div>
            <button aria-pressed={night} onClick={() => { st.current.night = !night; setNight(!night); st.current.api.light(); }}>{night ? '☀ Morning view' : '☾ Night view'}</button>
            <button className={xray ? 'on' : ''} onClick={() => flip('xray', !xray, setXray)}>X-ray</button>
            <button className={free ? 'on' : ''} onClick={() => flip('free', !free, setFree)}>{free ? 'Back to the tour' : 'Explore in 3D'}</button>
            <button className="gold" onClick={() => { setMsg(''); setOpen(true); }}>Book a visit</button>
          </div>
        </div>
        {!free && (<>
          <div className="tour__room"><small>{label === 'Make it yours' ? '07 — Yours' : 'Now viewing'}</small><h3>{label}</h3><code ref={co} /><p>Scroll to move. Drag to look around.</p></div>
          <svg className="tour__plan" viewBox={`-6 -6 ${W * S + 12} ${D * S + 12}`}>
            {ROOMS.map(([nm, x, z, w, d, wp]) => <g key={nm} onClick={() => st.current.api.goto(wp)}><rect x={x * S} y={z * S} width={w * S} height={d * S} /><text x={(x + w / 2) * S} y={(z + d / 2) * S}>{nm}</text></g>)}
            <g ref={dot}><circle r="5" /><path d="M0 0 L-9 -22 L9 -22Z" /></g>
          </svg>
          <div className="tour__bar"><i ref={bar} /></div>
        </>)}
        {open && (
          <div className="tour__modal" onClick={() => setOpen(false)}>
            <form onClick={(e) => e.stopPropagation()} onSubmit={send}>
              <h3>Book a walkthrough in person</h3>
              <input required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <input required placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
              <button className="gold">Request a visit</button>{msg && <p>{msg}</p>}
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
