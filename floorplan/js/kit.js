/* Bộ dựng dùng chung cho từng phòng (ES module, three.js r160 tự host ở js/vendor/).
   Chạy qua http (live server / GitHub Pages), không mở bằng file://.
   Toạ độ theo mo-ta-mat-bang.md: mét, gốc ở góc trên-trái lưới trục, x sang phải, z xuống dưới bản vẽ, y lên trên. */
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const KIT = {};
export default KIT;

// Danh sách phòng của tầng; file = null là chưa dựng
KIT.ROOMS = [
  { name: 'Phòng ngủ 3', file: 'phong-ngu-3.html' },
  { name: 'WC chung', file: null },
  { name: 'Cầu thang', file: null },
  { name: 'Phòng ngủ 4', file: null },
  { name: 'Phòng thờ', file: null },
  { name: 'Phòng ngủ 5', file: null },
];

// ================= Tiện ích =================
// ngẫu nhiên có hạt giống: mỗi lần mở trông giống hệt nhau
function rng(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
KIT.rng = rng;

function canvasTex(draw, w = 1024, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function repeatTex(tex, rx, ry) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t;
}
KIT.canvasTex = canvasTex;

// ================= Texture tự vẽ =================
// Sàn ván: 1 ô = 1,2 × 1,2 m, 6 hàng ván rộng 20 cm, dài 0,6–1,2 m, so le
function planksTex(hue, sat, light, seed) {
  const R = rng(seed);
  return canvasTex((g, s) => {
    const rows = 6, h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = -R() * s * 0.8;
      while (x < s) {
        const w = s * (0.5 + R() * 0.5);
        const l = light + (R() - 0.5) * 9, hh = hue + (R() - 0.5) * 5;
        g.fillStyle = `hsl(${hh},${sat}%,${l}%)`;
        g.fillRect(x, r * h, w, h);
        for (let k = 0; k < 16; k++) {                       // vân gỗ
          g.strokeStyle = `hsla(${hh - 6},${sat + 8}%,${l - 15}%,${0.04 + R() * 0.12})`;
          g.lineWidth = 0.6 + R() * 1.8;
          const y0 = r * h + R() * h, a = (R() - 0.5) * h * 0.3;
          g.beginPath(); g.moveTo(x, y0);
          g.bezierCurveTo(x + w * 0.33, y0 + a, x + w * 0.66, y0 - a, x + w, y0 + (R() - 0.5) * 4);
          g.stroke();
        }
        if (R() < 0.3) {                                      // mắt gỗ
          const kx = x + R() * w, ky = r * h + h * (0.3 + R() * 0.4);
          g.fillStyle = `hsla(${hh - 8},${sat}%,${l - 22}%,.45)`;
          g.beginPath(); g.ellipse(kx, ky, 6 + R() * 8, 2 + R() * 3, 0, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = 'rgba(45,28,16,.55)'; g.fillRect(x, r * h, 2, h);   // khe đầu ván
        x += w;
      }
      g.fillStyle = 'rgba(45,28,16,.5)'; g.fillRect(0, r * h, s, 2);     // khe dọc ván
    }
  });
}
// Vân gỗ dọc cho cánh cửa, đồ gỗ
function veneerTex(hue, sat, light, seed) {
  const R = rng(seed);
  return canvasTex((g, s) => {
    g.fillStyle = `hsl(${hue},${sat}%,${light}%)`; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 140; k++) {
      g.strokeStyle = `hsla(${hue - 5},${sat + 6}%,${light - 12 - R() * 8}%,${0.05 + R() * 0.12})`;
      g.lineWidth = 0.5 + R() * 2.2;
      const x0 = R() * s, a = (R() - 0.5) * 30;
      g.beginPath(); g.moveTo(x0, 0); g.bezierCurveTo(x0 + a, s * 0.33, x0 - a, s * 0.66, x0 + (R() - 0.5) * 10, s); g.stroke();
    }
  }, 512);
}
// Vải: sợi ngang dọc + nhiễu nhẹ
function fabricTex(base, seed) {
  const R = rng(seed);
  return canvasTex((g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 3) {
      g.fillStyle = `rgba(0,0,0,${0.025 + R() * 0.03})`; g.fillRect(0, i, s, 1);
      g.fillStyle = `rgba(255,255,255,${0.02 + R() * 0.03})`; g.fillRect(i, 0, 1, s);
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.05})`; g.fillRect(R() * s, R() * s, 2, 2); }
  }, 256);
}
// Thảm: viền nhiều lớp + hoạ tiết thoi
function rugTex(c) {
  return canvasTex((g, w, h) => {
    g.fillStyle = c[0]; g.fillRect(0, 0, w, h);
    const band = (m, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(m, m, w - 2 * m, h - 2 * m); };
    band(18, c[1], 14); band(44, c[2], 5); band(62, c[1], 3);
    g.save(); g.beginPath(); g.rect(80, 80, w - 160, h - 160); g.clip();
    g.strokeStyle = c[2]; g.lineWidth = 2; g.globalAlpha = 0.55;
    const step = 64;
    for (let x = 80; x < w; x += step) for (let y = 80; y < h; y += step) {
      g.beginPath(); g.moveTo(x + step / 2, y); g.lineTo(x + step, y + step / 2); g.lineTo(x + step / 2, y + step); g.lineTo(x, y + step / 2); g.closePath(); g.stroke();
    }
    g.restore();
    const R = rng(5);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.06})`; g.fillRect(R() * w, R() * h, 2, 2); }
  }, 1024, 640);
}
// Tranh treo tường trừu tượng
function artTex(seed) {
  const R = rng(seed);
  return canvasTex((g, w, h) => {
    g.fillStyle = '#ece4d6'; g.fillRect(0, 0, w, h);
    const cols = ['#c27b5a', '#8fa58a', '#2f4858', '#d9b77e', '#b9a08a'];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.85;
      const x = R() * w, y = h * (0.3 + R() * 0.6), r = 60 + R() * 140;
      g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.lineTo(x + r, h); g.lineTo(x - r, h); g.fill();
    }
    g.globalAlpha = 1; g.fillStyle = '#c27b5a'; g.beginPath(); g.arc(w * 0.72, h * 0.25, 46, 0, Math.PI * 2); g.fill();
  }, 768, 512);
}

const TEX = KIT.TEX = {
  planks: planksTex(30, 36, 54, 7),
  planksDark: planksTex(22, 40, 34, 9),
  tile: canvasTex((g, s) => {
    const n = 4, d = s / n, R = rng(3);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = '#e8ecef'; g.fillRect(i * d, j * d, d, d);
      g.fillStyle = `rgba(${R() > 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.05})`; g.fillRect(i * d, j * d, d, d);
    }
    g.strokeStyle = '#b8c1c8'; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * d, 0); g.lineTo(i * d, s); g.stroke(); g.beginPath(); g.moveTo(0, i * d); g.lineTo(s, i * d); g.stroke(); }
  }, 512),
};

// ================= Vật liệu =================
const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, ...o });
KIT.M = M;
const fab = (hex, seed, o = {}) => M(0xffffff, { map: repeatTex(fabricTex(hex, seed), 3, 3), roughness: 1, ...o });
KIT.fab = fab;
const mat = (KIT.mat = {
  wall: M(0xf2eee6, { roughness: 0.92 }),
  cap: M(0x3d4248, { roughness: 0.9 }),            // mặt cắt đỉnh tường, như nét tô đậm trong bản vẽ
  slab: M(0xb7bbbd, { roughness: 0.95 }),
  ceiling: M(0xfbf9f5, { roughness: 0.95 }),
  skirting: M(0xe6e0d4, { roughness: 0.45 }),
  casing: M(0xf4f1ea, { roughness: 0.4 }),
  glass: new T.MeshPhysicalMaterial({ color: 0xcfe6ef, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, depthWrite: false }),
  sheer: M(0xffffff, { transparent: true, opacity: 0.42, roughness: 1, side: T.DoubleSide, depthWrite: false }),
  alu: M(0x3b4045, { metalness: 0.6, roughness: 0.35 }),
  sill: M(0xe9e5de, { roughness: 0.25 }),
  chrome: M(0xdedede, { metalness: 1, roughness: 0.16 }),
  brass: M(0xc9a24a, { metalness: 1, roughness: 0.3 }),
  door: M(0xffffff, { map: veneerTex(28, 34, 46, 11), roughness: 0.5 }),
  doorInset: M(0xffffff, { map: veneerTex(26, 36, 40, 12), roughness: 0.5 }),
  woodL: M(0xffffff, { map: veneerTex(34, 40, 64, 13), roughness: 0.55 }),
  woodM: M(0xffffff, { map: veneerTex(27, 38, 42, 14), roughness: 0.5 }),
  woodD: M(0xffffff, { map: veneerTex(22, 35, 26, 15), roughness: 0.45 }),
  ceramic: M(0xf8f6f2, { roughness: 0.18 }),
  white: M(0xf7f7f5, { roughness: 0.45 }),
  dark: M(0x24272b, { roughness: 0.4 }),
  sheet: fab('#f6f3ec', 21),
  pillow: fab('#fbfaf6', 22),
  leaf: M(0x3f6e34, { roughness: 0.75 }),
  leafEdge: M(0xb8b25a, { roughness: 0.75 }),
  pot: M(0xd8d2c6, { roughness: 0.6 }),
  soil: M(0x3b2b20, { roughness: 1 }),
});
const WALL_MATS = [mat.wall, mat.wall, mat.cap, mat.wall, mat.wall, mat.wall];

// ================= Hình khối =================
function add(o, parent) { o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
// hộp đặt theo đáy: (x, z) là tâm, y là cao độ đáy
function box(w, h, d, m, x, y, z, parent) {
  const o = add(new T.Mesh(new T.BoxGeometry(w, h, d), m), parent); o.position.set(x, y + h / 2, z); return o;
}
function rbox(w, h, d, r, m, x, y, z, parent, seg = 3) {
  r = Math.min(r, Math.min(w, h, d) / 2 - 0.0005);
  const o = add(new T.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), m), parent); o.position.set(x, y + h / 2, z); return o;
}
function cyl(rt, rb, h, m, x, y, z, parent, seg = 32) {
  const o = add(new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m), parent); o.position.set(x, y + h / 2, z); return o;
}
function group(parent, x = 0, y = 0, z = 0, rotY = 0) {
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g); return g;
}
// rèm: tấm phẳng uốn sóng theo chiều ngang
function drapeGeo(w, h, folds, amp) {
  const geo = new T.PlaneGeometry(w, h, Math.max(12, folds * 12), 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * folds * Math.PI * 2) * amp);
  geo.computeVertexNormals();
  return geo;
}
Object.assign(KIT, { box, rbox, cyl, group, add, drapeGeo });

// ================= Sân khấu: renderer, camera, đèn, vòng lặp =================
KIT.stage = function (room) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const BG = { day: new T.Color(0xe6e9ed), night: new T.Color(0x151920) };
  scene.background = BG.day.clone();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const cx = (room.x[0] + room.x[1]) / 2, cz = (room.z[0] + room.z[1]) / 2;
  const span = Math.max(room.x[1] - room.x[0], room.z[1] - room.z[0]);
  const camera = new T.PerspectiveCamera(45, innerWidth / innerHeight, 0.03, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 0.3; controls.maxDistance = span * 6;

  const hemi = new T.HemisphereLight(0xffffff, 0xa89b88, 0.6);
  const sun = new T.DirectionalLight(0xfff1dc, 3);
  const sd = room.sun || [-3, 9, 2];
  sun.position.set(cx + sd[0], sd[1], cz + sd[2]);
  sun.target.position.set(cx, 0, cz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const r = span * 0.8 + 1;
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 40 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);

  const S = {
    renderer, scene, camera, controls, hemi, sun, room, cx, cz, span, H: room.H || 3.2, LOW: 1.0,
    walls: [], columns: [], doors: [], lamps: [], glow: [], ticks: [],
    ceiling: group(scene), wallMode: 'auto', night: false, doorsOpen: true, fly: null,
  };

  S.flyTo = (pos, tgt) => { S.fly = { pos: new T.Vector3(...pos), tgt: new T.Vector3(...tgt) }; };
  controls.addEventListener('start', () => { S.fly = null; });

  // đêm: tắt nắng, bật đèn; lưu envMapIntensity gốc để trả lại
  let envBase = null;
  S.setNight = (on) => {
    S.night = on;
    if (!envBase) { envBase = new Map(); scene.traverse((o) => { if (o.material && o.material.envMapIntensity != null) envBase.set(o.material, o.material.envMapIntensity); }); }
    sun.intensity = on ? 0 : 3;
    hemi.intensity = on ? 0.03 : 0.6;
    for (const l of S.lamps) l.light.intensity = on ? l.on : 0;
    for (const g of S.glow) g.m.emissiveIntensity = on ? g.on : g.off || 0;
    for (const [m, v] of envBase) m.envMapIntensity = on ? v * 0.08 : v;
    scene.background.copy(on ? BG.night : BG.day);
    renderer.toneMappingExposure = on ? 1.15 : 1;
  };

  function updateCut() {
    const c = camera.position;
    for (const w of S.walls) {
      const outside = (c.x - w.cx) * w.nx + (c.z - w.cz) * w.nz > 0.05;
      w.cut = S.wallMode === 'low' || (S.wallMode === 'auto' && outside);
      w.full.visible = w.extra.visible = !w.cut; w.low.visible = w.cut;
    }
    for (const col of S.columns) {
      const cut = S.wallMode === 'low' || col.walls.some((i) => S.walls[i].cut);
      col.full.visible = !cut; col.low.visible = cut;
    }
  }
  function updateDoors(dt) {
    const k = 1 - Math.pow(0.004, dt);
    for (const d of S.doors) {
      d.cur += ((S.doorsOpen ? d.open : 0) - d.cur) * k;
      d.pivot.rotation.y = -d.s * d.sw * T.MathUtils.degToRad(d.cur);
    }
  }
  const clock = new T.Clock();
  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (S.fly) {
      const k = 1 - Math.pow(0.015, dt);
      camera.position.lerp(S.fly.pos, k); controls.target.lerp(S.fly.tgt, k);
      if (camera.position.distanceTo(S.fly.pos) < 0.005) S.fly = null;
    }
    controls.update();
    updateCut(); updateDoors(dt);
    S.ceiling.visible = camera.position.y < S.H - 0.05;      // trần và đèn trần chỉ hiện khi nhìn từ dưới trần
    for (const f of S.ticks) f(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  S.start = () => {
    const v = room.views[0];
    camera.position.set(v.pos[0] + 3, v.pos[1] + 4, v.pos[2] + 4);
    controls.target.set(...v.tgt);
    S.flyTo(v.pos, v.tgt);
    updateDoors(10);
    tick();
  };
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  return S;
};

// ================= Sàn, bản sàn, trần =================
// f.x, f.z: mép trong của phòng (sàn hoàn thiện)
KIT.floor = function (S, f) {
  const w = f.x[1] - f.x[0], d = f.z[1] - f.z[0], x = (f.x[0] + f.x[1]) / 2, z = (f.z[0] + f.z[1]) / 2;
  const t = repeatTex(TEX[f.kind || 'planks'], w / 1.2, d / 1.2);
  const fl = new T.Mesh(new T.PlaneGeometry(w, d), M(0xffffff, { map: t, roughness: f.rough ?? 0.42 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(x, 0.002, z); fl.receiveShadow = true;
  S.scene.add(fl);
  // bản sàn BTCT bên dưới, rộng ra tới mép ngoài tường
  const R = S.room, pad = 0.12;
  box(R.x[1] - R.x[0] + pad * 2, 0.3, R.z[1] - R.z[0] + pad * 2, mat.slab, S.cx, -0.3, S.cz, S.scene);
  // trần: mặt quay xuống, chỉ thấy khi đứng trong phòng
  const c = new T.Mesh(new T.PlaneGeometry(w, d), mat.ceiling);
  c.rotation.x = Math.PI / 2; c.position.set(x, S.H, z); c.receiveShadow = true;
  S.ceiling.add(c);
};

// ================= Tường có ô cửa =================
// w: { a:[x,z], b:[x,z], t: dày, ops: [...] }
// op: { type:'door'|'window', from, to (toạ độ tuyệt đối dọc trục tường),
//       door: hinge (toạ độ bản lề), swing:'in'|'out', open (độ), h
//       window: sill, head, curtain:true }
KIT.walls = function (S, list) { for (const w of list) buildWall(S, w); };

function buildWall(S, w) {
  let [ax, az] = w.a, [bx, bz] = w.b;
  const horiz = Math.abs(az - bz) < 1e-6;
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const inside = w.inside || [S.cx, S.cz];
  let len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
  // hệ toạ độ riêng của tường: +x dọc tường, +z hướng vào phòng → đổi chiều a/b nếu cần
  if ((inside[0] - mx) * -dz + (inside[1] - mz) * dx < 0) { [ax, az, bx, bz] = [bx, bz, ax, az]; dx = -dx; dz = -dz; }
  const toU = (c) => (horiz ? Math.abs(c - ax) : Math.abs(c - az));
  const t = w.t, ext = w.ext ?? t / 2;

  const root = group(S.scene, ax, 0, az, Math.atan2(-dz, dx));
  const full = group(root), low = group(root), extra = group(root);   // extra: cánh cửa, rèm – chỉ hiện khi tường cao
  const ops = (w.ops || []).map((o) => ({ ...o, u0: Math.min(toU(o.from), toU(o.to)), u1: Math.max(toU(o.from), toU(o.to)) }))
    .sort((p, q) => p.u0 - q.u0);

  for (const [g, h] of [[full, S.H], [low, S.LOW]]) {
    const seg = (u0, u1, y0, y1, m = WALL_MATS, th = t, wc = 0) => {
      y1 = Math.min(y1, h);
      if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return null;
      const o = box(u1 - u0, y1 - y0, th, m, (u0 + u1) / 2, y0, wc, g);
      if (m === mat.glass) o.castShadow = false;
      return o;
    };
    const skirt = (u0, u1) => {
      u0 = Math.max(u0, 0); u1 = Math.min(u1, len);
      if (u1 - u0 > 0.01) box(u1 - u0, 0.08, 0.012, mat.skirting, (u0 + u1) / 2, 0, t / 2 + 0.006, g);
    };
    let cur = -ext;
    for (const o of ops) {
      seg(cur, o.u0, 0, h); skirt(cur, o.u0);
      const uc = (o.u0 + o.u1) / 2, ow = o.u1 - o.u0;
      if (o.type === 'door') {
        const dh = o.h || 2.2;
        seg(o.u0, o.u1, dh, h);
        // khuôn cửa nhô ra hai mặt tường
        seg(o.u0, o.u0 + 0.05, 0, dh, mat.casing, t + 0.03);
        seg(o.u1 - 0.05, o.u1, 0, dh, mat.casing, t + 0.03);
        seg(o.u0, o.u1, dh - 0.05, dh, mat.casing, t + 0.03);
      }
      if (o.type === 'window') {
        const sill = o.sill ?? 0.9, head = o.head ?? 2.2;
        seg(o.u0, o.u1, 0, sill); seg(o.u0, o.u1, head, h);
        skirt(o.u0, o.u1);
        seg(o.u0, o.u0 + 0.05, sill, head, mat.alu, 0.07);
        seg(o.u1 - 0.05, o.u1, sill, head, mat.alu, 0.07);
        seg(o.u0, o.u1, sill, sill + 0.05, mat.alu, 0.07);
        seg(o.u0, o.u1, head - 0.05, head, mat.alu, 0.07);
        seg(uc - 0.02, uc + 0.02, sill, head, mat.alu, 0.06);
        seg(o.u0 + 0.05, o.u1 - 0.05, sill + 0.05, head - 0.05, mat.glass, 0.01);
        if (h > sill) {
          box(ow + 0.08, 0.025, 0.08, mat.sill, uc, sill - 0.025, t / 2 + 0.03, g);    // bệ cửa trong
          box(ow + 0.08, 0.025, 0.06, mat.sill, uc, sill - 0.04, -t / 2 - 0.02, g);   // bệ cửa ngoài
        }
      }
      cur = o.u1;
    }
    seg(cur, len + ext, 0, h); skirt(cur, len + ext);
  }

  // cánh cửa, rèm
  for (const o of ops) {
    if (o.type === 'door') {
      const dh = (o.h || 2.2) - 0.06, L = o.u1 - o.u0 - 0.11;
      const hu = toU(o.hinge ?? o.from);
      const atStart = Math.abs(hu - o.u0) < Math.abs(hu - o.u1);
      const s = atStart ? 1 : -1, sw = o.swing === 'out' ? -1 : 1;
      const pivot = group(extra, atStart ? o.u0 + 0.055 : o.u1 - 0.055, 0.008, sw * (t / 2 - 0.03));
      const leaf = group(pivot);
      box(L, dh, 0.04, mat.door, s * L / 2, 0, 0, leaf);
      for (const face of [-1, 1]) {                                  // ô pano hai mặt
        rbox(L - 0.22, 0.78, 0.008, 0.003, mat.doorInset, s * L / 2, 0.18, face * 0.022, leaf);
        rbox(L - 0.22, 0.86, 0.008, 0.003, mat.doorInset, s * L / 2, 1.1, face * 0.022, leaf);
        const hx = s * (L - 0.07);                                   // tay nắm gạt
        cyl(0.025, 0.025, 0.012, mat.chrome, 0, 0, 0, leaf, 20).position.set(hx, 1.0, face * 0.026);
        leaf.children[leaf.children.length - 1].rotation.x = Math.PI / 2;
        const lever = box(0.12, 0.018, 0.018, mat.chrome, hx - s * 0.06, 0.991, face * 0.05, leaf);
        box(0.012, 0.012, 0.03, mat.chrome, hx, 0.994, face * 0.035, leaf);
        lever.castShadow = false;
      }
      for (const y of [0.25, 1.0, 1.8]) box(0.012, 0.1, 0.03, mat.brass, 0, y, 0, pivot);   // bản lề
      S.doors.push({ pivot, s, sw, open: o.open ?? 80, cur: o.open ?? 80 });
    }
    if (o.type === 'window' && o.curtain) {
      const head = o.head ?? 2.2, rodY = head + 0.15, wz = t / 2 + 0.13;
      const r0 = o.u0 - 0.3, r1 = o.u1 + 0.3;
      const rod = cyl(0.012, 0.012, r1 - r0, mat.brass, 0, 0, 0, extra, 16);
      rod.rotation.z = Math.PI / 2; rod.position.set((r0 + r1) / 2, rodY, wz);
      for (const u of [r0 - 0.02, r1 + 0.02]) { const k = new T.Mesh(new T.SphereGeometry(0.025, 16, 12), mat.brass); k.position.set(u, rodY, wz); extra.add(k); }
      const curtainMat = o.curtainMat || fab('#9aa79a', 31, { side: T.DoubleSide });
      const ch = rodY - 0.03;
      for (const [c0, c1] of [[r0, o.u0 + 0.2], [o.u1 - 0.2, r1]]) {       // hai tấm rèm dày kéo sang hai bên
        const m = add(new T.Mesh(drapeGeo(c1 - c0, ch, 5, 0.035), curtainMat), extra);
        m.position.set((c0 + c1) / 2, ch / 2 + 0.01, wz);
      }
      const sh = add(new T.Mesh(drapeGeo(o.u1 - o.u0 + 0.2, ch, 9, 0.02), mat.sheer), extra);    // rèm voan
      sh.castShadow = false;
      sh.position.set((o.u0 + o.u1) / 2, ch / 2 + 0.01, wz - 0.05);
    }
  }
  S.walls.push({ full, low, extra, cx: mx, cz: mz, nx: dz, nz: -dx, a: [ax, az], b: [bx, bz], cut: false });
}

// cột vuông ở giao trục; tự cắt thấp theo tường kề
KIT.columns = function (S, list) {
  for (const [x, z, s = 0.22] of list) {
    const full = group(S.scene), low = group(S.scene);
    box(s, S.H, s, WALL_MATS, x, 0, z, full);
    box(s, S.LOW, s, WALL_MATS, x, 0, z, low);
    const near = [];
    S.walls.forEach((w, i) => {
      const [x1, z1] = w.a, [x2, z2] = w.b;
      const px = Math.max(Math.min(x1, x2), Math.min(Math.max(x1, x2), x)), pz = Math.max(Math.min(z1, z2), Math.min(Math.max(z1, z2), z));
      if (Math.hypot(px - x, pz - z) < 0.2) near.push(i);
    });
    S.columns.push({ full, low, walls: near });
  }
};

// ================= Đèn =================
function glowMat(color, emissive, on, o = {}) {
  const m = M(color, { emissive, emissiveIntensity: 0, ...o });
  return { m, on };
}
KIT.ceilingLight = function (S, x, z) {
  const g = glowMat(0xffffff, 0xfff0d6, 2.2, { roughness: 0.3 });
  cyl(0.24, 0.26, 0.05, mat.white, x, S.H - 0.05, z, S.ceiling, 48);
  cyl(0.21, 0.21, 0.012, g.m, x, S.H - 0.062, z, S.ceiling, 48).castShadow = false;
  S.glow.push(g);
  const l = new T.PointLight(0xfff0d6, 0, 9, 2); l.position.set(x, S.H - 0.25, z);
  S.scene.add(l); S.lamps.push({ light: l, on: 7 });
};
KIT.tableLamp = function (S, parent, x, y, z) {
  const prof = [[0, 0], [0.07, 0], [0.085, 0.04], [0.09, 0.1], [0.075, 0.17], [0.03, 0.22], [0.018, 0.25], [0, 0.25]].map(([a, b]) => new T.Vector2(a, b));
  const base = add(new T.Mesh(new T.LatheGeometry(prof, 32), M(0x6f8f8a, { roughness: 0.25 })), parent);
  base.position.set(x, y, z);
  cyl(0.008, 0.008, 0.16, mat.brass, x, y + 0.25, z, parent, 12);
  const sh = glowMat(0xf4e8d2, 0xffcf8a, 0.9, { side: T.DoubleSide, roughness: 0.95 });
  const shade = cyl(0.11, 0.16, 0.2, sh.m, x, y + 0.36, z, parent, 40);
  shade.geometry = new T.CylinderGeometry(0.11, 0.16, 0.2, 40, 1, true);
  shade.castShadow = false;
  const bulb = glowMat(0xffffff, 0xffe2b0, 3);
  const b = add(new T.Mesh(new T.SphereGeometry(0.03, 16, 12), bulb.m), parent); b.position.set(x, y + 0.42, z); b.castShadow = false;
  S.glow.push(sh, bulb);
  const l = new T.PointLight(0xffc98a, 0, 5, 2); l.position.set(x, y + 0.45, z);
  parent.add(l); S.lamps.push({ light: l, on: 1.6 });
};

// ================= Nội thất =================
// Giường: tâm (x, z), đầu giường ở phía -z cục bộ. w, l: kích thước nệm.
KIT.bed = function (S, o) {
  const g = group(S.scene, o.x, 0, o.z, o.rot || 0);
  const W = o.w ?? 1.6, L = o.l ?? 2.0, FW = W + 0.08, FL = L + 0.06, HB = 0.1;
  const total = HB + FL, z0 = -total / 2;                     // z0: mặt sau đầu giường
  const head = o.headFab || fab('#b9ab98', 41), cover = o.cover || fab('#e9e4da', 42), accent = o.accent || fab('#5f7d8c', 43);
  const zc = z0 + HB + FL / 2;                                 // tâm khung nệm
  // đầu giường bọc nệm, chia múi dọc
  rbox(FW + 0.08, 1.15, HB, 0.03, head, 0, 0, z0 + HB / 2, g);
  const n = 6, pw = (FW - 0.04) / n;
  for (let i = 0; i < n; i++) rbox(pw - 0.012, 0.72, 0.05, 0.022, head, -FW / 2 + 0.02 + pw * (i + 0.5), 0.36, z0 + HB + 0.02, g);
  // chân + khung bọc
  for (const sx of [-1, 1]) for (const sz of [0.12, FL - 0.1]) cyl(0.022, 0.016, 0.1, mat.woodD, sx * (FW / 2 - 0.08), 0, z0 + HB + sz, g, 12);
  rbox(FW, 0.24, FL, 0.03, head, 0, 0.1, zc, g);
  // nệm
  rbox(W, 0.24, L, 0.06, mat.sheet, 0, 0.32, zc, g, 4);
  const top = 0.56;
  // chăn: phủ từ 0,55 m sau đầu nệm tới chân, buông hai bên
  const c0 = z0 + HB + 0.03 + 0.55, c1 = z0 + HB + FL + 0.03, cl = c1 - c0, ccz = (c0 + c1) / 2;
  rbox(W + 0.06, 0.07, cl, 0.03, cover, 0, top - 0.03, ccz, g, 4);
  for (const sx of [-1, 1]) rbox(0.025, 0.3, cl, 0.01, cover, sx * (W / 2 + 0.03), top - 0.29, ccz, g);
  rbox(W + 0.06, 0.3, 0.025, 0.01, cover, 0, top - 0.29, c1, g);
  rbox(W + 0.08, 0.08, 0.26, 0.035, mat.sheet, 0, top - 0.02, c0 + 0.12, g, 4);               // mép chăn gấp lại
  // khăn trang trí ngang chân giường
  rbox(W + 0.1, 0.075, 0.45, 0.02, accent, 0, top + 0.005, c1 - 0.42, g);
  for (const sx of [-1, 1]) rbox(0.02, 0.36, 0.45, 0.008, accent, sx * (W / 2 + 0.05), top - 0.3, c1 - 0.42, g);
  // gối ngủ dựa đầu giường + 2 gối trang trí đặt chéo (ký hiệu hình nơ trên bản vẽ)
  const zp = z0 + HB + 0.28;
  for (const sx of [-1, 1]) {
    const p = rbox(0.66, 0.16, 0.44, 0.075, mat.pillow, sx * W * 0.24, top - 0.04, zp, g, 4);
    p.rotation.x = -0.35;
  }
  for (const sx of [-1, 1]) {
    const c = rbox(0.44, 0.44, 0.13, 0.06, accent, sx * 0.16, top - 0.06, zp + 0.24, g, 4);
    c.rotation.set(-0.3, sx * 0.18, sx * 0.12);
  }
  return g;
};

// Tab đầu giường có ngăn kéo + đèn bàn
KIT.nightstand = function (S, o) {
  const g = group(S.scene, o.x, 0, o.z, o.rot || 0);
  const w = o.w ?? 0.46, d = o.d ?? 0.4, h = o.h ?? 0.52;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.015, 0.01, 0.12, mat.woodD, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04), g, 10);
  rbox(w, h - 0.14, d, 0.012, mat.woodM, 0, 0.12, 0, g);
  rbox(w + 0.02, 0.025, d + 0.02, 0.008, mat.woodL, 0, h - 0.025, 0, g);
  box(w - 0.04, 0.004, 0.003, mat.dark, 0, 0.12 + (h - 0.14) / 2, d / 2 + 0.001, g);       // khe ngăn kéo
  for (const y of [0.12 + (h - 0.14) * 0.25, 0.12 + (h - 0.14) * 0.75]) box(0.1, 0.012, 0.015, mat.brass, 0, y, d / 2 + 0.008, g);
  if (o.lamp !== false) KIT.tableLamp(S, g, 0.04, h, -0.04);
  return g;
};

// Thảm
KIT.rug = function (S, o) {
  const m = M(0xffffff, { map: rugTex(o.colors || ['#d9cdb8', '#7d5a44', '#a88b6e']), roughness: 1 });
  const r = rbox(o.w, 0.012, o.d, 0.005, m, o.x, 0.003, o.z, S.scene);
  r.rotation.y = o.rot || 0; r.castShadow = false;
};

// Máy lạnh treo tường: mặt sau áp tường ở phía -z cục bộ
KIT.ac = function (S, o) {
  const g = group(S.scene, o.x, o.y ?? 2.45, o.z, o.rot || 0);
  rbox(0.82, 0.28, 0.2, 0.05, mat.white, 0, 0, 0.1, g, 4);
  for (let i = 0; i < 9; i++) box(0.7, 0.004, 0.01, M(0xd0d0d0), 0, 0.03 + i * 0.006, 0.2, g).castShadow = false;
  box(0.74, 0.02, 0.06, M(0xe2e2e2), 0, 0.02, 0.17, g);
  const led = glowMat(0x7fd1ff, 0x55c8ff, 1.5); S.glow.push({ ...led, off: 0.8 }); led.m.emissiveIntensity = 0.8;
  box(0.012, 0.012, 0.004, led.m, 0.3, 0.06, 0.2, g);
  return g;
};

// Tranh treo tường: mặt tranh quay về +z cục bộ
KIT.art = function (S, o) {
  const g = group(S.scene, o.x, o.y, o.z, o.rot || 0);
  box(o.w + 0.05, o.h + 0.05, 0.03, mat.woodD, 0, -(o.h + 0.05) / 2, 0.015, g);
  const p = new T.Mesh(new T.PlaneGeometry(o.w, o.h), M(0xffffff, { map: artTex(o.seed || 1), roughness: 0.8 }));
  p.position.set(0, 0, 0.031); g.add(p);
  return g;
};

// Chậu cây lưỡi hổ
KIT.plant = function (S, o) {
  const R = rng(o.seed || 3), s = o.s ?? 1;
  const g = group(S.scene, o.x, 0, o.z);
  const prof = [[0, 0], [0.12, 0], [0.15, 0.03], [0.17, 0.3], [0.165, 0.32], [0, 0.32]].map(([a, b]) => new T.Vector2(a * s, b * s));
  add(new T.Mesh(new T.LatheGeometry(prof, 32), mat.pot), g);
  cyl(0.158 * s, 0.158 * s, 0.01, mat.soil, 0, 0.3 * s, 0, g, 24);
  for (let i = 0; i < 14; i++) {
    const hgt = (0.45 + R() * 0.5) * s;
    const leaf = add(new T.Mesh(new T.ConeGeometry(0.035 * s, hgt, 8), i % 4 ? mat.leaf : mat.leafEdge), g);
    leaf.scale.z = 0.22;
    const a = R() * Math.PI * 2, rr = R() * 0.08 * s;
    leaf.position.set(Math.cos(a) * rr, 0.3 * s + hgt / 2, Math.sin(a) * rr);
    leaf.rotation.set((R() - 0.5) * 0.35, a, (R() - 0.5) * 0.35);
  }
  return g;
};

// Công tắc đèn: mặt quay về +z cục bộ
KIT.switchPlate = function (S, o) {
  const g = group(S.scene, o.x, o.y ?? 1.3, o.z, o.rot || 0);
  rbox(0.08, 0.12, 0.012, 0.004, mat.white, 0, -0.06, 0.006, g);
  box(0.03, 0.05, 0.006, M(0xe8e8e8), 0, -0.025, 0.014, g);
};

// ================= Bảng điều khiển =================
KIT.ui = function (S) {
  const R = S.room, hud = document.getElementById('hud');
  const fmt = (v) => v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  const btn = (label, cls = 'alt') => { const b = document.createElement('button'); b.className = cls; b.textContent = label; return b; };
  const row = (title) => { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = `<span class="lbl">${title}</span>`; return d; };

  hud.innerHTML = `
    <div class="top"><a class="back" href="index.html">← Mặt bằng tổng</a><button id="hudToggle" class="alt" title="Thu gọn">–</button></div>
    <h1>${R.name}</h1>
    <div class="meta">Tầng ${R.level} · ${fmt(R.x[1] - R.x[0])} × ${fmt(R.z[1] - R.z[0])} m theo trục · trần ${fmt(S.H)} m (đề xuất)</div>
    <div id="hudBody"></div>`;
  const body = hud.querySelector('#hudBody');

  const rv = row('Góc nhìn');
  R.views.forEach((v, i) => { const b = btn(`${i + 1}. ${v.name}`); b.onclick = () => S.flyTo(v.pos, v.tgt); rv.appendChild(b); });
  body.appendChild(rv);

  const rw = row('Tường');
  const modes = [['auto', 'Tự cắt'], ['full', 'Đầy đủ'], ['low', 'Thấp']];
  const mb = modes.map(([k, label]) => { const b = btn(label); b.onclick = () => { S.wallMode = k; mb.forEach((x) => x.classList.toggle('on', x === b)); }; rw.appendChild(b); return b; });
  mb[0].classList.add('on');
  body.appendChild(rw);

  const ro = row('Khác');
  const bn = btn('🌙 Đêm'); bn.onclick = () => { S.setNight(!S.night); bn.textContent = S.night ? '☀️ Ngày' : '🌙 Đêm'; bn.classList.toggle('on', S.night); };
  const bd = btn('🚪 Đóng cửa'); bd.onclick = () => { S.doorsOpen = !S.doorsOpen; bd.textContent = S.doorsOpen ? '🚪 Đóng cửa' : '🚪 Mở cửa'; };
  ro.append(bn, bd);
  body.appendChild(ro);

  if (R.ref) {                                  // vùng tương ứng trên ảnh bản vẽ gốc
    const W = 250, k = W / (R.ref[2] - R.ref[0]);
    const det = document.createElement('details'); det.open = true;
    det.innerHTML = `<summary>Đối chiếu bản vẽ</summary><div class="ref" style="width:${W}px;height:${Math.round((R.ref[3] - R.ref[1]) * k)}px;background-size:${Math.round(1280 * k)}px ${Math.round(800 * k)}px;background-position:${-Math.round(R.ref[0] * k)}px ${-Math.round(R.ref[1] * k)}px"></div>`;
    body.appendChild(det);
  }
  if (R.notes) {
    const det = document.createElement('details');
    det.innerHTML = `<summary>Ghi chú</summary>` + R.notes.map(([t, items]) => `<b>${t}</b><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`).join('');
    body.appendChild(det);
  }
  const nav = document.createElement('div'); nav.className = 'nav';
  nav.innerHTML = KIT.ROOMS.map((r) => r.name === R.name ? `<span class="cur">${r.name}</span>`
    : r.file ? `<a href="${r.file}">${r.name}</a>` : `<span class="todo" title="Chưa dựng">${r.name}</span>`).join('');
  body.appendChild(nav);

  hud.querySelector('#hudToggle').onclick = (e) => { const c = hud.classList.toggle('mini'); e.target.textContent = c ? '+' : '–'; };
  if (innerWidth < 640) hud.querySelector('#hudToggle').click();
  addEventListener('keydown', (e) => { const v = R.views[+e.key - 1]; if (v) S.flyTo(v.pos, v.tgt); });
};
