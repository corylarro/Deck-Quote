// Draws a sample backyard photo for the /photo demo, so builders can try it without uploading.
import * as T from 'three';
const W = 1536, H = 1024;
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(...rep); t.anisotropy = 8; return t; }
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function renderSample(kind) {
  seed = kind === 'old' ? 11 : 29;
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = kind === 'old' ? 0.95 : 1.1;
  const s = new T.Scene();
  s.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); if (kind === 'old') { gr.addColorStop(0, '#9aa6b2'); gr.addColorStop(1, '#d9dde0'); } else { gr.addColorStop(0, '#5f97d6'); gr.addColorStop(1, '#cfe3f3'); } g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  s.fog = new T.Fog(kind === 'old' ? 0xcfd4d8 : 0xcfe0ee, 60, 220);
  s.add(new T.HemisphereLight(0xffffff, 0x6f7f55, kind === 'old' ? 1.6 : 1.1));
  const sun = new T.DirectionalLight(0xfff1dc, kind === 'old' ? 0.9 : 2.6);
  sun.position.set(kind === 'old' ? -20 : 25, 40, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 150 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
  s.add(sun);
  const std = (o) => new T.MeshStandardMaterial({ roughness: 0.9, ...o });
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; s.add(m); return m; };
  // lawn
  const grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6a7d48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = 70 + rnd() * 70; g.fillStyle = `rgb(${v * 0.82 | 0},${v * 0.98 | 0},${v * 0.6 | 0})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 3); } }, [40, 40]);
  const lawn = new T.Mesh(new T.PlaneGeometry(400, 400), std({ map: grass, roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; s.add(lawn);
  // house
  const sidingColor = kind === 'old' ? '#8e959a' : '#d8ccb4';
  const siding = canvasTex(256, 256, (g, w, h) => { g.fillStyle = sidingColor; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + 14, w, 2); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y, w, 3); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.04})`; g.fillRect(rnd() * w, rnd() * h, 2, 1); } }, [8, 3]);
  const HW = 44, HH = kind === 'old' ? 13 : 20;
  add(new T.BoxGeometry(HW, HH, 26), std({ map: siding }), 0, HH / 2, -13);
  // roof
  const roofTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 2); for (let x = (y / 10 % 2) * 12; x < w; x += 24) g.fillRect(x, y, 2, 10); } for (let i = 0; i < 4000; i++) { const v = 50 + rnd() * 50; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); } }, [10, 4]);
  const roofM = std({ map: roofTex, roughness: 0.95 });
  const sh = new T.Shape(); sh.moveTo(-14.8, 0); sh.lineTo(14.8, 0); sh.lineTo(0, 8.5); sh.lineTo(-14.8, 0);
  const rg = new T.ExtrudeGeometry(sh, { depth: HW + 3, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-(HW + 3) / 2, 0, 0);
  add(rg, roofM, 0, HH, -13);
  add(new T.BoxGeometry(HW + 2.6, 0.9, 0.6), std({ color: 0xf2f2ee }), 0, HH + 0.1, 0.2);
  const trim = std({ color: 0xf4f3ef, roughness: 0.6 }), glass = std({ color: 0x6d7f8e, roughness: 0.15, metalness: 0.2 });
  const deckH = 3;
  const win = (x, y, w, h) => { add(new T.BoxGeometry(w + 0.5, h + 0.5, 0.25), trim, x, y, 0.1); add(new T.BoxGeometry(w, h, 0.3), glass, x, y, 0.12); add(new T.BoxGeometry(0.15, h, 0.32), trim, x, y, 0.14); };
  if (kind === 'old') {
    add(new T.BoxGeometry(7, 7.2, 0.25), trim, -3, deckH + 3.6, 0.1); add(new T.BoxGeometry(6.4, 6.8, 0.3), glass, -3, deckH + 3.5, 0.12); add(new T.BoxGeometry(0.2, 6.8, 0.34), trim, -3, deckH + 3.5, 0.15);
    win(9, 7.5, 5, 4); win(-15, 7.5, 4.5, 4); win(17, 7.5, 3, 4);
  } else {
    add(new T.BoxGeometry(3.6, 7.2, 0.25), trim, 2, 4.4, 0.1); add(new T.BoxGeometry(3.1, 6.8, 0.3), std({ color: 0x6b4c38 }), 2, 4.3, 0.12);
    add(new T.BoxGeometry(5, 0.4, 2.4), std({ color: 0xa9a59c }), 2, 0.2, 1.2); add(new T.BoxGeometry(5, 0.4, 1.4), std({ color: 0xa9a59c }), 2, 0.6, 0.7);
    win(-8, 6, 5, 4); win(12, 6, 5, 4); win(-8, 15, 4, 3.6); win(2, 15, 4, 3.6); win(12, 15, 4, 3.6); win(-17, 6, 3, 4);
    add(new T.BoxGeometry(1.2, 0.3, 0.6), std({ color: 0x777777 }), 2, 9, 0.4);
  }
  // fence
  const fenceM = std({ color: kind === 'old' ? 0x7a6a58 : 0x9a7a58 });
  for (let z = -2; z < 70; z += 0.55) add(new T.BoxGeometry(0.5, 6, 0.08), fenceM, -32, 3, z, Math.PI / 2);
  add(new T.BoxGeometry(0.2, 0.3, 72), fenceM, -31.8, 5, 34); add(new T.BoxGeometry(0.2, 0.3, 72), fenceM, -31.8, 1.5, 34);
  // shrubs
  const shrubM = [0x3f5f2c, 0x4a6b31, 0x355226].map((c) => std({ color: c, roughness: 1, flatShading: true }));
  const shrub = (x, z, sc) => { for (let i = 0; i < 6; i++) { const m = add(new T.IcosahedronGeometry(sc * (0.6 + rnd() * 0.5), 1), shrubM[i % 3], x + (rnd() - 0.5) * sc * 1.6, sc * (0.6 + rnd() * 0.5), z + (rnd() - 0.5) * sc); m.rotation.set(rnd(), rnd(), rnd()); } };
  if (kind === 'old') { shrub(-19, 1.8, 1.8); shrub(19, 2, 1.6); shrub(-28, 8, 2.4); } else { shrub(-14, 1.8, 1.7); shrub(16, 1.8, 1.7); shrub(-28, 10, 2.6); shrub(26, 4, 2); }
  // tree
  if (kind === 'yard') { add(new T.CylinderGeometry(0.6, 0.9, 12, 8), std({ color: 0x5b4632 }), 30, 6, 16); for (let i = 0; i < 9; i++) { const m = add(new T.IcosahedronGeometry(3 + rnd() * 2, 1), shrubM[i % 3], 30 + (rnd() - 0.5) * 6, 13 + rnd() * 5, 16 + (rnd() - 0.5) * 6); m.rotation.set(rnd(), rnd(), rnd()); } }
  // old deck
  if (kind === 'old') {
    const DW = 18, DD = 12, cx = -1;
    const woodTex = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#c4beb3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { const v = 120 + rnd() * 70; g.strokeStyle = `rgba(${v},${v - 4},${v - 10},.35)`; g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 6); g.stroke(); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(40,36,30,.35)'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 20, 2); } });
    for (let z = 0.25; z < DD; z += 0.5) { const v = 0.75 + rnd() * 0.3; const m = std({ map: woodTex, color: new T.Color(v, v * 0.98, v * 0.94) }); add(new T.BoxGeometry(DW, 0.12, 0.44), m, cx, deckH, z).rotation.z = (rnd() - 0.5) * 0.004; }
    const oldM = std({ map: woodTex, color: 0xd8d2c8 });
    add(new T.BoxGeometry(DW, 0.9, 0.15), oldM, cx, deckH - 0.5, DD); add(new T.BoxGeometry(0.15, 0.9, DD), oldM, cx - DW / 2, deckH - 0.5, DD / 2); add(new T.BoxGeometry(0.15, 0.9, DD), oldM, cx + DW / 2, deckH - 0.5, DD / 2);
    for (const x of [-DW / 2 + 0.5, 0, DW / 2 - 0.5]) add(new T.BoxGeometry(0.45, deckH - 0.6, 0.45), oldM, cx + x, (deckH - 0.6) / 2, DD - 0.8);
    // lattice skirt hint
    add(new T.BoxGeometry(DW, deckH - 0.9, 0.05), std({ color: 0x5a554e, transparent: true, opacity: 0.85 }), cx, (deckH - 0.9) / 2, DD - 0.3);
    // railing with a gap for steps
    const top = deckH + 3, sides = [[cx - DW / 2, DD, cx - 2, DD], [cx + 2, DD, cx + DW / 2, DD], [cx - DW / 2, 0.3, cx - DW / 2, DD], [cx + DW / 2, 0.3, cx + DW / 2, DD]];
    sides.forEach(([x1, z1, x2, z2]) => {
      const len = Math.hypot(x2 - x1, z2 - z1), along = z1 === z2, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      add(new T.BoxGeometry(along ? len : 0.35, 0.14, along ? 0.35 : len), oldM, mx, top, mz);
      add(new T.BoxGeometry(along ? len : 0.15, 0.15, along ? 0.15 : len), oldM, mx, deckH + 0.35, mz);
      const n = Math.max(1, Math.ceil(len / 6)); for (let i = 0; i <= n; i++) { const f = i / n; add(new T.BoxGeometry(0.35, 3.1, 0.35), oldM, x1 + (x2 - x1) * f, deckH + 1.5, z1 + (z2 - z1) * f); }
      const nb = Math.floor(len / 0.45); for (let i = 1; i < nb; i++) { const f = i / nb; const b = add(new T.BoxGeometry(0.13, 2.6, 0.13), oldM, x1 + (x2 - x1) * f, deckH + 1.65, z1 + (z2 - z1) * f); b.rotation.z = (rnd() - 0.5) * 0.03; }
    });
    for (let i = 0; i < 4; i++) { const y = deckH - (i + 1) * 0.75; add(new T.BoxGeometry(4, 0.12, 0.95), oldM, cx, y + 0.06, DD + 0.5 + i * 0.95); add(new T.BoxGeometry(0.15, y + 0.1, 0.95), oldM, cx - 2, (y + 0.1) / 2, DD + 0.5 + i * 0.95); add(new T.BoxGeometry(0.15, y + 0.1, 0.95), oldM, cx + 2, (y + 0.1) / 2, DD + 0.5 + i * 0.95); }
  }
  const cam = new T.PerspectiveCamera(46, W / H, 0.5, 500);
  if (kind === 'old') { cam.position.set(9, 6.5, 40); cam.lookAt(-1, 5, 2); } else { cam.position.set(-6, 6, 44); cam.lookAt(1, 7, 0); }
  r.render(s, cam);
  const url = r.domElement.toDataURL('image/jpeg', 0.88);
  s.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  r.dispose(); r.forceContextLoss();
  return url;
}
