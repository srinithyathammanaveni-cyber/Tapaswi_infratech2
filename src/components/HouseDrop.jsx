import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Settings you can change
const DELAY = 0.5;     // seconds before the house starts falling
const START_Y = 26;    // how high it falls from
const GRAVITY = 42;    // higher = falls faster
const DUST = 90;       // number of smoke puffs on landing

function buildHouse() {
  const g = new THREE.Group();
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const white = M(0xeeece6), dark = M(0x262b31), wood = M(0x9b6b43), stone = M(0xb39b7e), leaf = M(0x4d7a4a), path = M(0x8d8c86), trunk = M(0x5a4430);
  const glass = M(0x6f93a8, { roughness: 0.15, metalness: 0.4, emissive: 0xffc77a, emissiveIntensity: 0.5 });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
  const ball = (r, m, x, y, z) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); };
  box(11.6, 0.2, 7.4, path, 0, 0.1, 0);          // plinth
  box(10.6, 3, 6.2, white, -0.4, 1.7, 0);        // ground floor
  box(11.4, 0.3, 7, dark, -0.2, 3.35, 0);        // slab
  box(7.8, 2.8, 5, dark, 2.2, 4.9, -0.2);        // upper volume
  box(9, 0.35, 5.8, white, 2.2, 6.45, -0.2);     // roof
  box(1.2, 3, 0.3, stone, -5.1, 1.7, 3.2);       // stone wall
  box(5.8, 2.1, 0.12, glass, -1.6, 1.75, 3.12);  // living room glass
  box(1.3, 2.3, 0.14, wood, 2.6, 1.3, 3.13);     // door
  box(1.5, 2.3, 0.12, wood, 4.1, 1.3, 3.13);     // wood panel
  box(6.4, 1.9, 0.12, glass, 2.2, 4.9, 2.34);    // upper glass
  [-4.6, -3.6, 5.2].forEach((x) => ball(0.55, leaf, x, 0.6, 4.1));
  [[-8.4, -1], [8.8, 1]].forEach(([x, z]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3, 8), trunk); t.position.set(x, 1.5, z); t.castShadow = true; g.add(t);
    ball(1.7, leaf, x, 4, z);
  });
  return g;
}

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  [[64, 64, 52], [44, 56, 34], [82, 52, 34], [60, 84, 36], [84, 80, 30]].forEach(([cx, cy, r]) => {
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  });
  return new THREE.CanvasTexture(c);
}

export default function HouseDrop() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, host = cv.parentElement;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    host.classList.add('hd'); // dims the photo a little so the 3D house stands out (see aethel.css)

    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 140);
    scene.add(new THREE.HemisphereLight(0xbfd2ff, 0x4a4a3a, 1.3));
    const sun = new THREE.DirectionalLight(0xffe2b8, 3);
    sun.position.set(-8, 16, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -6, far: 60 });
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShadowMaterial({ opacity: 0.38 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const house = buildHouse(); scene.add(house);
    const tex = puffTexture();

    const base = new THREE.Vector3();
    const size = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      if (w > 900) cam.setViewOffset(w, h, -w * 0.2, 0, w, h); else cam.clearViewOffset();
      base.set(0, 3.2, Math.max(22, 19.5 / cam.aspect));
      cam.position.copy(base); cam.lookAt(0, 4.3, 0); cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    };
    window.addEventListener('resize', size);

    let st, puffs = [], raf = 0, last = 0;
    const reset = () => {
      puffs.forEach((p) => { scene.remove(p.s); p.s.material.dispose(); }); puffs = [];
      st = { t: 0, vy: 0, sq: 0, sqv: 0, shake: 0, landed: false, bounced: 0, done: false };
      house.position.y = START_Y; house.scale.set(1, 1, 1);
    };
    const spawn = (n, power) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.random;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xd8d0c4, rotation: r() * 6 }));
        s.position.set(Math.cos(a) * (5.3 + r() * 1.3), 0.3 + r() * 0.6, Math.sin(a) * (3.5 + r()));
        scene.add(s);
        puffs.push({ s, age: 0, life: 2 + r() * 1.8, s0: 1 + r(), s1: 3.5 + r() * 4.5, a0: 0.35 + r() * 0.3, rv: (r() - 0.5) * 0.6,
          v: new THREE.Vector3(Math.cos(a) * (1.5 + r() * 4) * power, 0.6 + r() * 1.8, Math.sin(a) * (1 + r() * 3) * power) });
      }
    };
    const impact = (v) => { st.sqv += v * 0.035; st.shake = Math.min(1, v / 40); spawn(st.bounced === 0 ? DUST : Math.round(DUST / 3), v / 40); };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; st.t += dt;
      if (st.t > DELAY && !st.landed) {
        st.vy -= GRAVITY * dt; house.position.y += st.vy * dt;
        if (house.position.y <= 0) {
          house.position.y = 0; const v = -st.vy;
          if (v > 8 && st.bounced < 2) { impact(v); st.vy = v * 0.16; st.bounced++; } else { st.landed = true; st.vy = 0; }
        }
        const tilt = Math.min(1, house.position.y / START_Y);
        house.rotation.set(-0.1 * tilt, 0.1 * tilt, 0.05 * tilt);
      }
      st.sqv += (-180 * st.sq - 11 * st.sqv) * dt; st.sq += st.sqv * dt;
      house.scale.set(1 + st.sq * 0.5, 1 - st.sq, 1 + st.sq * 0.5);
      st.shake *= Math.exp(-6 * dt);
      cam.position.set(base.x + (Math.random() - 0.5) * st.shake * 0.5, base.y + (Math.random() - 0.5) * st.shake * 0.5, base.z);
      puffs = puffs.filter((p) => {
        p.age += dt; const k = p.age / p.life;
        if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); return false; }
        p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-1.7 * dt)); p.v.y += 0.5 * dt;
        const sz = p.s0 + (p.s1 - p.s0) * (1 - Math.exp(-p.age * 1.6)); p.s.scale.set(sz, sz, 1);
        p.s.material.opacity = p.a0 * Math.min(1, p.age * 8) * Math.pow(1 - k, 1.4); p.s.material.rotation += p.rv * dt;
        return true;
      });
      renderer.render(scene, cam);
      if (st.landed && !puffs.length && Math.abs(st.sq) < 0.001) { st.done = true; cam.position.copy(base); cam.lookAt(0, 4.3, 0); house.scale.set(1, 1, 1); renderer.render(scene, cam); return; }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { last = performance.now(); raf = requestAnimationFrame(frame); };

    reset(); size();
    if (reduce) { house.position.y = 0; house.rotation.set(0, 0, 0); st.done = true; renderer.render(scene, cam); } else start();

    let out = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio < 0.1) out = true;
      else if (e.intersectionRatio > 0.6 && out && st.done && !reduce) { out = false; cancelAnimationFrame(raf); reset(); start(); } // plays again when you scroll back up
    }, { threshold: [0, 0.1, 0.6] });
    io.observe(host);

    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener('resize', size); host.classList.remove('hd'); renderer.dispose(); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1, pointerEvents: 'none' }} />;
}