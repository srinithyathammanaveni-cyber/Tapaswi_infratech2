import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const H = 2.8, T = 0.15;
const VIEWS = {
  Overview: { p: [6, 15, 17], t: [6, 0, 4.5] },
  'Living room': { p: [0.8, 2.2, 4.6], t: [4, 0.9, 1.5] },
  Kitchen: { p: [6.5, 2.2, 0.6], t: [9.5, 0.9, 2.5] },
  'Master bedroom': { p: [0.6, 2.2, 5.4], t: [3, 0.7, 7.5] },
  'Bedroom 2': { p: [11.4, 2.2, 4.6], t: [9.7, 0.7, 7] },
  Bathroom: { p: [5.3, 2.2, 5.3], t: [6.2, 0.6, 7.5] },
};

function label(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(15,27,45,.85)';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#c9a24b';
  g.font = '600 28px sans-serif';
  g.textAlign = 'center';
  g.fillText(text, 128, 42);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(2.4, 0.6, 1);
  return s;
}

export default function ApartmentInterior3D({ height = 560 }) {
  const mount = useRef(null);
  const api = useRef({});
  const [view, setView] = useState('Overview');

  useEffect(() => {
    const el = mount.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e9eef5');
    const cam = new THREE.PerspectiveCamera(55, el.clientWidth / height, 0.1, 100);
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.setSize(el.clientWidth, height);
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    el.appendChild(r.domElement);
    const ctl = new OrbitControls(cam, r.domElement);
    ctl.enableDamping = true;
    ctl.maxPolarAngle = Math.PI * 0.49;
    cam.position.set(...VIEWS.Overview.p);
    ctl.target.set(...VIEWS.Overview.t);

    scene.add(new THREE.HemisphereLight('#ffffff', '#b8a98a', 0.9));
    const sun = new THREE.DirectionalLight('#fff4dd', 0.8);
    sun.position.set(8, 16, 6);
    sun.castShadow = true;
    scene.add(sun);

    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
    const box = (w, h, d, x, y, z, c) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
      m.position.set(x, y + h / 2, z);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    const floor = (x1, z1, x2, z2, c) => box(x2 - x1, 0.05, z2 - z1, (x1 + x2) / 2, -0.05, (z1 + z2) / 2, c);

    // wall from (a) to (b) along one axis, optional door gap
    const wall = (x1, z1, x2, z2, door) => {
      const horiz = z1 === z2;
      const a = horiz ? x1 : z1, b = horiz ? x2 : z2, f = horiz ? z1 : x1;
      const seg = (s, e, h = H, y = 0) => {
        if (e - s < 0.01) return;
        const m = (s + e) / 2, len = e - s;
        horiz ? box(len, h, T, m, y, f, '#f4efe6') : box(T, h, len, f, y, m, '#f4efe6');
      };
      if (!door) return seg(a, b);
      const [dc, dw] = door;
      seg(a, dc - dw / 2);
      seg(dc + dw / 2, b);
      seg(dc - dw / 2, dc + dw / 2, H - 2.1, 2.1); // lintel
    };

    // floors
    floor(0, 0, 6, 5, '#c8a77a');      // living
    floor(6, 0, 12, 4, '#d9d4c7');     // kitchen
    floor(0, 5, 5, 9, '#b98f62');      // master
    floor(5, 5, 7.5, 9, '#9fc3cf');    // bath
    floor(7.5, 4, 12, 9, '#c8a77a');   // bedroom 2
    floor(6, 4, 7.5, 5, '#d9d4c7');    // passage
    floor(5, 4, 6, 5, '#c8a77a');

    // outer walls (main door on west wall)
    wall(0, 0, 12, 0); wall(0, 9, 12, 9); wall(12, 0, 12, 9);
    wall(0, 0, 0, 9, [2.5, 1.1]);
    // inner walls with doorways
    wall(6, 0, 6, 4, [2, 1.2]);
    wall(0, 5, 5, 5, [2.5, 1.1]);
    wall(5, 5, 5, 9, [7.5, 0.9]);
    wall(5, 5, 7.5, 5);
    wall(7.5, 5, 7.5, 9);
    wall(7.5, 4, 12, 4, [9.5, 1.1]);

    // Living room
    box(2.6, 0.45, 1, 2.2, 0, 4.1, '#3b5b7a'); box(2.6, 0.5, 0.25, 2.2, 0.45, 4.5, '#2f4a64'); // sofa
    box(1.2, 0.35, 0.7, 2.2, 0, 2.9, '#6b4a2f');                                              // coffee table
    box(2.4, 0.04, 1.6, 2.2, 0, 2.9, '#c9a24b').position.y = 0.03;                              // rug
    box(1.8, 0.5, 0.4, 2.2, 0, 0.35, '#4a3526'); box(1.3, 0.75, 0.06, 2.2, 0.8, 0.28, '#111'); // TV unit + TV
    box(1.5, 0.05, 0.9, 4.7, 0.72, 2.6, '#6b4a2f');                                            // dining top
    [[4.1, 2.25], [5.3, 2.25], [4.1, 2.95], [5.3, 2.95]].forEach(([x, z]) => box(0.4, 0.45, 0.4, x, 0, z, '#2f2f2f'));
    box(0.1, 0.72, 0.1, 4.1, 0, 2.3, '#6b4a2f'); box(0.1, 0.72, 0.1, 5.3, 0, 2.9, '#6b4a2f');

    // Kitchen
    box(5.4, 0.9, 0.6, 9, 0, 0.4, '#e8e2d4'); box(5.4, 0.05, 0.65, 9, 0.9, 0.4, '#3a3a3a');     // counter
    box(0.6, 0.9, 2.2, 11.6, 0, 1.6, '#e8e2d4'); box(0.65, 0.05, 2.2, 11.6, 0.9, 1.6, '#3a3a3a');
    box(5, 0.7, 0.35, 8.8, 1.5, 0.28, '#8a6a46');                                              // wall cabinets
    box(0.8, 1.8, 0.7, 6.7, 0, 0.5, '#cfd6dc');                                                 // fridge
    box(1.8, 0.9, 0.9, 9, 0, 2.5, '#8a6a46'); box(2, 0.05, 1, 9, 0.9, 2.5, '#f2f2f2');          // island
    // Master bedroom
    box(2, 0.4, 2.1, 2.4, 0, 7.8, '#f2efe8'); box(2, 0.9, 0.12, 2.4, 0, 8.9, '#6b4a2f');       // bed
    box(0.6, 0.15, 0.4, 1.8, 0.4, 8.5, '#ffffff'); box(0.6, 0.15, 0.4, 3, 0.4, 8.5, '#ffffff');
    box(0.5, 0.5, 0.5, 0.9, 0, 8.6, '#6b4a2f'); box(0.5, 0.5, 0.5, 3.9, 0, 8.6, '#6b4a2f');
    box(2.4, 2.2, 0.6, 3.6, 0, 5.45, '#8a6a46');                                                // wardrobe
    // Bedroom 2
    box(1.5, 0.4, 2, 11, 0, 8, '#e7d9c2'); box(1.5, 0.8, 0.1, 11, 0, 8.95, '#6b4a2f');
    box(1.4, 0.05, 0.7, 8.7, 0.72, 8.6, '#8a6a46'); box(0.45, 0.45, 0.45, 8.7, 0, 8.2, '#2f2f2f');
    box(1.5, 2.1, 0.55, 8.6, 0, 4.4, '#8a6a46');
    // Bathroom
    box(0.45, 0.4, 0.65, 6.2, 0, 8.6, '#ffffff'); box(0.45, 0.8, 0.2, 6.2, 0.4, 8.85, '#ffffff'); // toilet
    box(0.6, 0.15, 0.45, 5.4, 0.8, 5.3, '#ffffff'); box(0.5, 0.8, 0.3, 5.4, 0, 5.3, '#d6dde2');   // basin
    box(1, 0.08, 1.4, 6.9, 0, 6.3, '#8fb5c4'); box(1, 0.08, 1.4, 6.9, 0, 6.3, '#8fb5c4');         // shower tray
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2, 1.4), new THREE.MeshStandardMaterial({ color: '#bfe3f2', transparent: true, opacity: 0.35 }));
    glass.position.set(6.3, 1, 6.3); scene.add(glass);

    [['Living room', 3, 1], ['Kitchen', 9, 3.2], ['Master bedroom', 2.5, 6], ['Bathroom', 6.2, 5.9], ['Bedroom 2', 9.7, 5.2]].forEach(([t, x, z]) => {
      const s = label(t); s.position.set(x, 2.6, z); scene.add(s);
    });

    // animated camera moves
    let goal = null;
    api.current.go = (name) => {
      const v = VIEWS[name];
      goal = { p: new THREE.Vector3(...v.p), t: new THREE.Vector3(...v.t) };
    };

    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (goal) {
        cam.position.lerp(goal.p, 0.06);
        ctl.target.lerp(goal.t, 0.06);
        if (cam.position.distanceTo(goal.p) < 0.02) goal = null;
      }
      ctl.update();
      r.render(scene, cam);
    };
    loop();

    const onResize = () => {
      cam.aspect = el.clientWidth / height;
      cam.updateProjectionMatrix();
      r.setSize(el.clientWidth, height);
    };
    addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      ctl.dispose(); r.dispose();
      el.removeChild(r.domElement);
    };
  }, [height]);

  return (
    <div className="apt-wrap">
      <div className="apt-tabs">
        {Object.keys(VIEWS).map((n) => (
          <button key={n} className={n === view ? 'on' : ''} onClick={() => { setView(n); api.current.go(n); }}>{n}</button>
        ))}
      </div>
      <div ref={mount} className="apt-canvas" style={{ height }} />
      <p className="apt-hint">Drag to rotate, scroll to zoom, or pick a room above.</p>
    </div>
  );
}
