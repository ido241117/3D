/* Bộ dựng dùng chung cho từng phòng (ES module, three.js r160 tự host ở js/vendor/).
   Chạy qua http (live server / GitHub Pages), không mở bằng file://.
   Toạ độ theo mo-ta-mat-bang.md: mét, gốc ở góc trên-trái lưới trục, x sang phải, z xuống dưới bản vẽ, y lên trên. */
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { perfGuard, blockPage } from './perf.js';

const KIT = {};
export default KIT;

// Danh sách phòng của tầng; file = null là chưa dựng
KIT.ROOMS = [
  { name: 'Phòng ngủ 3', file: 'phong-ngu-3.html' },
  { name: 'WC chung', file: 'wc-chung.html' },
  { name: 'Cầu thang – hành lang', file: 'cau-thang.html' },
  { name: 'Phòng ngủ 4', file: 'phong-ngu-4.html' },
  { name: 'Phòng thờ', file: 'phong-tho.html' },
  { name: 'Phòng ngủ 5', file: 'phong-ngu-5.html' },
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
  balcony: tileTex('#cdbda6', '#8f8069', 4, 0, 6),    // gạch ban công 30 × 30
  stone: tileTex('#dcd6cc', '#b3aa9c', 2, 0, 4),      // gạch hành lang 60 × 60
  wallTile: tileTex('#eef0ee', '#c9cfcc', 2, 4, 8),   // gạch ốp tường WC 60 × 30 (1 ô texture = 1,2 m)
};
// gạch: nx × ny viên trong 1 ô texture (ny = 0 thì vuông)
function tileTex(col, line, nx, ny, seed) {
  const R = rng(seed); ny = ny || nx;
  return canvasTex((g, s) => {
    const dx = s / nx, dy = s / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      g.fillStyle = col; g.fillRect(i * dx, j * dy, dx, dy);
      g.fillStyle = `rgba(${R() > 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.06})`; g.fillRect(i * dx, j * dy, dx, dy);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${R() * 0.04})`; g.fillRect(i * dx + R() * dx, j * dy + R() * dy, 3, 3); }
    }
    g.strokeStyle = line; g.lineWidth = 3;
    for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(i * dx, 0); g.lineTo(i * dx, s); g.stroke(); }
    for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(0, j * dy); g.lineTo(s, j * dy); g.stroke(); }
  }, 512);
}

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
  ceramic: M(0xf8f6f2, { roughness: 0.12, envMapIntensity: 1.2 }),
  mirror: M(0xdfe8ec, { metalness: 1, roughness: 0.04 }),
  water: M(0xa9d3e0, { roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }),
  stone: M(0xe4dfd6, { roughness: 0.3 }),
  concrete: M(0xe9e6e0, { roughness: 0.85 }),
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
  // xin GPU mạnh: laptop 2 card, vài trình duyệt sẽ chuyển sang card rời
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { blockPage({ noWebgl: true }); throw e; }        // không có WebGL: hiện hướng dẫn thay vì trang trắng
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
  // room.cam: giới hạn camera cho trang xem từ ngoài (khoảng cách, góc nghiêng, vùng kéo ngang, tự xoay)
  const cam = room.cam || {};
  if (cam.minDist) controls.minDistance = cam.minDist;
  if (cam.maxDist) controls.maxDistance = cam.maxDist;
  if (cam.minPolar != null) controls.minPolarAngle = cam.minPolar;
  if (cam.maxPolar != null) controls.maxPolarAngle = cam.maxPolar;
  if (cam.rotateSpeed) controls.rotateSpeed = cam.rotateSpeed;
  controls.dampingFactor = cam.damping ?? 0.08;
  controls.autoRotateSpeed = cam.autoRotateSpeed ?? 0.45;

  const hemi = new T.HemisphereLight(0xffffff, 0xa89b88, 0.6);
  const sun = new T.DirectionalLight(0xfff1dc, 3);
  const sd = room.sun || [-3, 9, 2];
  sun.position.set(cx + sd[0], sd[1], cz + sd[2]);
  sun.target.position.set(cx, 0, cz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(room.shadow || 2048, room.shadow || 2048);
  const r = span * 0.8 + 1;
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 40 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);

  const S = {
    renderer, scene, camera, controls, hemi, sun, room, cx, cz, span, H: room.H || 3.2, LOW: 1.0,
    walls: [], columns: [], doors: [], lamps: [], glow: [], ticks: [],
    ceiling: group(scene), wallMode: room.wallMode || 'auto', night: false, doorsOpen: true, fly: null,
    lite: !!room.lite,                                       // lite: không tạo đèn điểm cho đèn bàn (trang tổng, nhiều phòng)
  };

  // bay camera theo cung tròn quanh điểm nhìn (không cắt thẳng xuyên tường), có gia tốc mềm
  S.flyTo = (pos, tgt, dur = 1.5) => {
    const t0 = controls.target.clone(), t1 = new T.Vector3(...tgt);
    const o0 = new T.Spherical().setFromVector3(camera.position.clone().sub(t0));
    const o1 = new T.Spherical().setFromVector3(new T.Vector3(...pos).sub(t1));
    let dth = o1.theta - o0.theta;
    dth = ((((dth + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;   // đi đường vòng ngắn nhất
    S.fly = { t: 0, dur, t0, t1, o0, o1, dth };
  };
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const sph = new T.Spherical(), off = new T.Vector3();
  function stepFly(dt) {
    const f = S.fly; f.t = Math.min(1, f.t + dt / f.dur);
    const k = ease(f.t);
    controls.target.lerpVectors(f.t0, f.t1, k);
    sph.set(f.o0.radius * Math.pow(f.o1.radius / f.o0.radius, k), f.o0.phi + (f.o1.phi - f.o0.phi) * k, f.o0.theta + f.dth * k);
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    if (f.t >= 1) S.fly = null;
  }
  // tự xoay chậm khi người dùng để yên một lúc
  let idle = 0;
  controls.addEventListener('start', () => { S.fly = null; idle = 0; controls.autoRotate = false; });
  controls.addEventListener('end', () => { idle = 0; });
  const panMin = cam.panBox ? new T.Vector3(cam.panBox[0], cam.panBox[4] ?? -1, cam.panBox[2]) : null;
  const panMax = cam.panBox ? new T.Vector3(cam.panBox[1], cam.panBox[5] ?? 2, cam.panBox[3]) : null;
  const before = new T.Vector3();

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
    if (S.stopped) return;                                   // máy quá yếu: perfGuard đã dừng trang
    const dt = Math.min(clock.getDelta(), 0.05);
    if (S.fly) { stepFly(dt); idle = 0; }
    else if (cam.autoRotate) { idle += dt; if (idle > (cam.idle ?? 6)) controls.autoRotate = true; }
    controls.update();
    if (panMin) {                                            // giữ điểm nhìn trong vùng cho phép, dời camera theo
      before.copy(controls.target);
      controls.target.clamp(panMin, panMax);
      camera.position.add(before.subVectors(controls.target, before));
    }
    updateCut(); updateDoors(dt);
    S.ceiling.visible = camera.position.y < S.H - 0.05;      // trần và đèn trần chỉ hiện khi nhìn từ dưới trần
    for (const f of S.ticks) f(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  S.start = () => {
    // mở trang: camera từ xa, cao và lệch một góc, lượn vòng vào góc nhìn đầu tiên
    const v = room.views[0];
    controls.target.set(...v.tgt);
    const o = new T.Spherical().setFromVector3(new T.Vector3(...v.pos).sub(controls.target));
    o.radius *= room.introZoom ?? 1.6; o.theta -= room.introTurn ?? 0.9; o.phi = Math.max(0.15, o.phi * 0.6);
    camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(o));
    S.flyTo(v.pos, v.tgt, room.introDur ?? 2.4);
    updateDoors(10);
    tick();
    perfGuard(renderer, scene, camera, {
      lowQuality: () => {                                    // hạ chất lượng: độ phân giải 1×, bóng đổ nhỏ và rẻ hơn
        renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
        renderer.shadowMap.type = T.PCFShadowMap;
        sun.shadow.mapSize.set(1024, 1024);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      },
      stop: () => { S.stopped = true; },
    });
  };
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  return S;
};

// ================= Sàn, bản sàn, trần =================
// f.x, f.z: mép trong của phòng (sàn hoàn thiện)
// tuỳ chọn: kind (texture), y (cao độ), slab: false (không vẽ bản sàn), ceiling: false (không có trần)
KIT.floor = function (S, f) {
  const w = f.x[1] - f.x[0], d = f.z[1] - f.z[0], x = (f.x[0] + f.x[1]) / 2, z = (f.z[0] + f.z[1]) / 2;
  const y = f.y ?? 0;
  const t = repeatTex(TEX[f.kind || 'planks'], w / 1.2, d / 1.2);
  const fl = new T.Mesh(new T.PlaneGeometry(w, d), M(0xffffff, { map: t, roughness: f.rough ?? 0.42 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(x, y + 0.002, z); fl.receiveShadow = true;
  S.scene.add(fl);
  if (f.slab !== false) {                       // bản sàn BTCT bên dưới
    const b = f.slabBox || [S.room.x[0] - 0.12, S.room.x[1] + 0.12, S.room.z[0] - 0.12, S.room.z[1] + 0.12];
    box(b[1] - b[0], 0.3, b[3] - b[2], mat.slab, (b[0] + b[1]) / 2, y - 0.3, (b[2] + b[3]) / 2, S.scene);
  }
  if (f.ceiling !== false) {                    // trần: mặt quay xuống, chỉ thấy khi đứng trong phòng
    const c = new T.Mesh(new T.PlaneGeometry(w, d), mat.ceiling);
    c.rotation.x = Math.PI / 2; c.position.set(x, S.H, z); c.receiveShadow = true;
    S.ceiling.add(c);
  }
  return fl;
};

// khối lăng trụ đứng từ đa giác mặt bằng pts [[x,z],...], đáy ở y0, cao h
KIT.prism = function (S, pts, y0, h, m, parent = S.scene) {
  const sh = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
  const o = add(new T.Mesh(new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), m), parent);
  o.rotation.x = -Math.PI / 2; o.position.y = y0;
  return o;
};

// lan can kính theo đường gấp khúc pts [[x,z],...], đáy ở y
KIT.railing = function (S, pts, o = {}) {
  const y = o.y ?? 0, h = o.h ?? 0.95;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], len = Math.hypot(x2 - x1, z2 - z1);
    const g = group(S.scene, (x1 + x2) / 2, y, (z1 + z2) / 2, Math.atan2(-(z2 - z1), x2 - x1));
    box(len + 0.05, 0.05, 0.06, mat.alu, 0, h - 0.05, 0, g);                      // tay vịn
    box(len, h - 0.17, 0.012, mat.glass, 0, 0.08, 0, g).castShadow = false;       // tấm kính
    const n = Math.max(1, Math.round(len / 1.0));
    for (let k = 0; k <= n; k++) box(0.04, h - 0.05, 0.04, mat.alu, -len / 2 + (len * k) / n, 0, 0, g);
  }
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
  const t = w.t, ext = w.ext ?? t / 2, Y0 = w.y0 ?? 0;      // y0 < 0: tường kéo xuống dưới sàn (giếng thang)
  // w.tile: mặt trong ốp gạch kịch trần (texture theo kích thước thật của từng đoạn)
  const tileMats = (u0, y0, uw, hh) => {
    const tx = repeatTex(TEX[w.tile], uw / 1.2, hh / 1.2); tx.offset.set(u0 / 1.2, y0 / 1.2);
    const tm = M(0xffffff, { map: tx, roughness: 0.2 });
    return w.tileFace === 'out' ? [mat.wall, mat.wall, mat.cap, mat.wall, mat.wall, tm] : [mat.wall, mat.wall, mat.cap, mat.wall, tm, mat.wall];
  };

  const root = group(S.scene, ax, 0, az, Math.atan2(-dz, dx));
  const full = group(root), low = group(root), extra = group(root);   // extra: cánh cửa, rèm – chỉ hiện khi tường cao
  const ops = (w.ops || []).map((o) => ({ ...o, u0: Math.min(toU(o.from), toU(o.to)), u1: Math.max(toU(o.from), toU(o.to)) }))
    .sort((p, q) => p.u0 - q.u0);

  for (const [g, h] of [[full, w.h ?? S.H], [low, S.LOW]]) {
    const seg = (u0, u1, y0, y1, m = WALL_MATS, th = t, wc = 0) => {
      y1 = Math.min(y1, h);
      if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return null;
      if (m === WALL_MATS && w.tile) m = tileMats(u0, y0, u1 - u0, y1 - y0);
      const o = box(u1 - u0, y1 - y0, th, m, (u0 + u1) / 2, y0, wc, g);
      if (m === mat.glass) o.castShadow = false;
      return o;
    };
    const skirt = (u0, u1) => {
      if ((w.tile && w.tileFace !== 'out') || w.noSkirt) return;
      u0 = Math.max(u0, 0); u1 = Math.min(u1, len);
      if (u1 - u0 > 0.01) box(u1 - u0, 0.08, 0.012, mat.skirting, (u0 + u1) / 2, 0, t / 2 + 0.006, g);
    };
    let cur = -ext;
    for (const o of ops) {
      seg(cur, o.u0, Y0, h); skirt(cur, o.u0);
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
        seg(o.u0, o.u1, Y0, sill); seg(o.u0, o.u1, head, h);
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
    seg(cur, len + ext, Y0, h); skirt(cur, len + ext);
  }

  // cánh cửa, rèm
  for (const o of ops) {
    if (o.type === 'door') {
      // o.leaves: [{hinge, end}] cho cửa nhiều cánh; mặc định 1 cánh từ bản lề tới mép kia
      const edge = (u) => Math.abs(u - o.u0) < 0.02 ? o.u0 + 0.055 : Math.abs(u - o.u1) < 0.02 ? o.u1 - 0.055 : u;
      const leaves = o.leaves ? o.leaves.map((l) => [toU(l.hinge), toU(l.end)])
        : (() => { const hu = toU(o.hinge ?? o.from); const at0 = Math.abs(hu - o.u0) < Math.abs(hu - o.u1); return [[at0 ? o.u0 : o.u1, at0 ? o.u1 : o.u0]]; })();
      for (const [hu, eu] of leaves) {
      const dh = (o.h || 2.2) - 0.06;
      const pu = edge(hu), qu = edge(eu), s = qu > pu ? 1 : -1, L = Math.abs(qu - pu) - 0.004;
      const sw = o.swing === 'out' ? -1 : 1;
      const pivot = group(extra, pu, 0.008, sw * (t / 2 - 0.03));
      const leaf = group(pivot);
      box(L, dh, 0.04, mat.door, s * L / 2, 0, 0, leaf);
      for (const face of [-1, 1]) {                                  // ô pano hai mặt
        rbox(Math.max(0.1, L - 0.22), 0.78, 0.008, 0.003, mat.doorInset, s * L / 2, 0.18, face * 0.022, leaf);
        rbox(Math.max(0.1, L - 0.22), 0.86, 0.008, 0.003, mat.doorInset, s * L / 2, 1.1, face * 0.022, leaf);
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
    }
    if (o.type === 'window' && o.curtain) {
      const head = o.head ?? 2.2, rodY = head + 0.15, wz = t / 2 + 0.13;
      const r0 = o.u0 - 0.3, r1 = o.u1 + 0.3;
      const rod = cyl(0.012, 0.012, r1 - r0, mat.brass, 0, 0, 0, extra, 16);
      rod.rotation.z = Math.PI / 2; rod.position.set((r0 + r1) / 2, rodY, wz);
      for (const u of [r0 - 0.02, r1 + 0.02]) { const k = new T.Mesh(new T.SphereGeometry(0.025, 16, 12), mat.brass); k.position.set(u, rodY, wz); extra.add(k); }
      const curtainMat = o.curtainMat || fab('#9aa79a', 31, { side: T.DoubleSide });
      const cy0 = o.curtainTo ?? 0.01, ch = rodY - 0.03 - cy0;          // curtainTo: rèm ngắn tới cao độ này (vd. sau đầu giường)
      for (const [c0, c1] of [[r0, o.u0 + 0.2], [o.u1 - 0.2, r1]]) {       // hai tấm rèm dày kéo sang hai bên
        const m = add(new T.Mesh(drapeGeo(c1 - c0, ch, 5, 0.035), curtainMat), extra);
        m.position.set((c0 + c1) / 2, cy0 + ch / 2, wz);
      }
      const sh = add(new T.Mesh(drapeGeo(o.u1 - o.u0 + 0.2, ch, 9, 0.02), mat.sheer), extra);    // rèm voan
      sh.castShadow = false;
      sh.position.set((o.u0 + o.u1) / 2, cy0 + ch / 2, wz - 0.05);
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
  if (S.lite) return;
  const l = new T.PointLight(0xffc98a, 0, 5, 2); l.position.set(x, y + 0.45, z);
  parent.add(l); S.lamps.push({ light: l, on: 1.6 });
};

// Dựng một phòng trong cảnh chung (trang tổng): tường/sàn của phòng lấy "bên trong" theo tâm phòng đó
KIT.sub = function (S, x, z) {
  const R = Object.create(S);
  R.cx = (x[0] + x[1]) / 2; R.cz = (z[0] + z[1]) / 2; R.room = { ...S.room, x, z };
  return R;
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
  if (o.y) r.position.y += o.y;
  return r;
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

// ================= Đồ đặt theo khối mặt bằng =================
// Khối [x1,x2] × [z1,z2], mặt trước quay về face ('+z' | '-z' | '+x' | '-x').
// Trả về group đặt ở tâm khối: +x cục bộ chạy dọc mặt trước, +z cục bộ là phía trước; W rộng, D sâu.
function block(S, o) {
  const [x1, x2] = o.x, [z1, z2] = o.z, f = o.face || '+z';
  const rot = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[f];
  const alongX = f === '+z' || f === '-z';
  const g = group(S.scene, (x1 + x2) / 2, o.y || 0, (z1 + z2) / 2, rot);
  return { g, W: alongX ? x2 - x1 : z2 - z1, D: alongX ? z2 - z1 : x2 - x1 };
}

// Tủ áo âm tường, cánh mở về phía face
KIT.wardrobe = function (S, o) {
  const { g, W, D } = block(S, o), h = o.h ?? 2.4;
  box(W, 0.08, D - 0.03, mat.dark, 0, 0, -0.015, g);                              // chân tủ
  box(W, h - 0.08, D - 0.03, mat.woodL, 0, 0.08, -0.015, g);
  const n = Math.max(2, Math.round(W / 0.5)), dw = W / n;
  for (let i = 0; i < n; i++) {
    const u = -W / 2 + dw * (i + 0.5);
    rbox(dw - 0.006, h - 0.1, 0.02, 0.004, mat.woodL, u, 0.09, D / 2 - 0.02, g);
    const hx = u + (i % 2 ? -1 : 1) * (dw / 2 - 0.05);                             // tay nắm dọc ở mép giữa hai cánh
    box(0.015, 0.4, 0.02, mat.brass, hx, 1.0, D / 2 + 0.005, g);
  }
  return g;
};

// Kệ tivi thấp + tivi treo tường phía sau kệ
KIT.tvUnit = function (S, o) {
  const { g, W, D } = block(S, o);
  for (const sx of [-1, 1]) box(0.04, 0.1, D - 0.06, mat.dark, sx * (W / 2 - 0.1), 0, 0, g);
  rbox(W, 0.36, D, 0.012, mat.woodM, 0, 0.1, 0, g);
  const n = Math.max(2, Math.round(W / 0.7));
  for (let i = 1; i < n; i++) box(0.004, 0.32, 0.004, mat.dark, -W / 2 + (W * i) / n, 0.12, D / 2 + 0.001, g);
  const tw = o.tv ?? 1.23, tx = o.tvX ?? 0;                                        // tivi 55", tvX: lệch dọc kệ (cục bộ)
  rbox(tw, tw * 0.575, 0.035, 0.006, mat.dark, tx, 0.95, -D / 2 + 0.03, g);
  const scr = new T.Mesh(new T.PlaneGeometry(tw - 0.02, tw * 0.575 - 0.02), M(0x0b0d10, { roughness: 0.15, metalness: 0.3 }));
  scr.position.set(tx, 0.95 + tw * 0.2875, -D / 2 + 0.048); g.add(scr);
  KIT.vase(S, g, W / 2 - 0.25, 0.46, 0);
  return g;
};
KIT.vase = function (S, parent, x, y, z) {
  const prof = [[0, 0], [0.05, 0], [0.07, 0.06], [0.06, 0.16], [0.03, 0.22], [0.035, 0.26], [0, 0.26]].map(([a, b]) => new T.Vector2(a, b));
  const v = add(new T.Mesh(new T.LatheGeometry(prof, 28), M(0xc9b9a3, { roughness: 0.4 })), parent); v.position.set(x, y, z);
  for (let i = 0; i < 3; i++) {
    const st = cyl(0.003, 0.003, 0.35, mat.leaf, x + (i - 1) * 0.02, y + 0.25, z, parent, 6); st.rotation.z = (i - 1) * 0.25;
  }
};

// Ghế bành: mặt ngồi hướng +z cục bộ
KIT.armchair = function (S, o) {
  const g = group(S.scene, o.x, 0, o.z, o.rot || 0), f = o.fab || fab('#8fa38c', 51);
  const W = o.w ?? 0.72, D = o.d ?? 0.72;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.018, 0.012, 0.12, mat.woodD, sx * (W / 2 - 0.07), 0, sz * (D / 2 - 0.07), g, 10);
  rbox(W, 0.22, D, 0.05, f, 0, 0.12, 0, g);
  rbox(W - 0.26, 0.12, D - 0.2, 0.05, f, 0, 0.32, 0.07, g);
  rbox(W, 0.42, 0.17, 0.07, f, 0, 0.32, -D / 2 + 0.085, g);
  for (const sx of [-1, 1]) rbox(0.13, 0.27, D, 0.06, f, sx * (W / 2 - 0.065), 0.32, 0, g);
  const p = rbox(0.36, 0.3, 0.1, 0.045, o.pillow || fab('#e8dfcf', 52), 0, 0.42, -D / 2 + 0.22, g); p.rotation.x = -0.25;
  return g;
};

// Ghế đôn tròn bọc nệm
KIT.pouf = function (S, o) {
  const f = o.fab || fab('#c9a98e', 53);
  const c = cyl(o.r ?? 0.24, o.r ?? 0.24, 0.42, f, o.x, 0, o.z, S.scene, 40);
  cyl((o.r ?? 0.24) - 0.02, (o.r ?? 0.24), 0.03, f, o.x, 0.42, o.z, S.scene, 40);
  return c;
};

// ================= Thiết bị vệ sinh =================
// Bồn cầu: két nước áp tường ở -z cục bộ, mặt bồn hướng +z
KIT.toilet = function (S, o) {
  const g = group(S.scene, o.x, 0, o.z, o.rot || 0);
  rbox(0.4, 0.36, 0.17, 0.03, mat.ceramic, 0, 0.42, -0.25, g, 4);
  rbox(0.42, 0.03, 0.19, 0.012, mat.ceramic, 0, 0.78, -0.25, g);
  cyl(0.02, 0.02, 0.01, mat.chrome, 0, 0.81, -0.25, g, 16);
  const ped = cyl(0.11, 0.14, 0.28, mat.ceramic, 0, 0, -0.04, g, 32); ped.scale.z = 1.5;
  const bowl = cyl(0.2, 0.15, 0.15, mat.ceramic, 0, 0.26, 0.04, g, 40); bowl.scale.z = 1.38;
  const seat = add(new T.Mesh(new T.TorusGeometry(0.155, 0.03, 12, 40), mat.white), g);
  seat.rotation.x = Math.PI / 2; seat.scale.set(1, 1.35, 1); seat.position.set(0, 0.425, 0.05);
  const lid = cyl(0.19, 0.19, 0.02, mat.white, 0, 0.45, 0.05, g, 40); lid.scale.z = 1.36;
  return g;
};

// Bàn đá + chậu đặt nổi + tủ treo + gương; lưng áp tường ở -z cục bộ, (x, z) là tâm mặt bàn
KIT.vanity = function (S, o) {
  const w = o.w ?? 0.8, d = o.d ?? 0.5, bx = o.bx ?? 0;
  const g = group(S.scene, o.x, 0, o.z, o.rot || 0);
  if (o.cabinet !== false) {
    rbox(w - 0.04, 0.45, d - 0.05, 0.01, mat.woodM, 0, 0.37, -0.02, g);
    box(0.004, 0.41, 0.004, mat.dark, 0, 0.39, d / 2 - 0.044, g);
  }
  rbox(w, 0.04, d, 0.008, mat.stone, 0, 0.82, 0, g);
  const basin = cyl(0.21, 0.16, 0.13, mat.ceramic, bx, 0.86, 0.03, g, 48); basin.scale.z = 0.72;
  const water = cyl(0.19, 0.19, 0.004, M(0xdfe9ec, { roughness: 0.05 }), bx, 0.975, 0.03, g, 48); water.scale.z = 0.72;
  cyl(0.016, 0.02, 0.24, mat.chrome, bx, 0.86, -d / 2 + 0.07, g, 16);                  // vòi cổ cao
  box(0.022, 0.02, 0.13, mat.chrome, bx, 1.08, -d / 2 + 0.125, g);
  box(0.012, 0.05, 0.012, mat.chrome, bx + 0.04, 1.06, -d / 2 + 0.07, g);
  if (o.mirror !== false) {
    rbox(Math.min(w * 0.85, 0.9), 0.8, 0.02, 0.01, mat.woodD, 0, 1.15, -d / 2 + 0.01, g);
    rbox(Math.min(w * 0.85, 0.9) - 0.04, 0.76, 0.006, 0.004, mat.mirror, 0, 1.17, -d / 2 + 0.022, g);
  }
  return g;
};

// Khu tắm đứng: khay theo đa giác tray, vách kính theo các cạnh glass, bát sen ở head [x, z], bộ trộn ở mixer {x, z, rot}
KIT.shower = function (S, o) {
  KIT.prism(S, o.tray, 0, 0.025, mat.stone).castShadow = false;
  for (const [x1, z1, x2, z2] of o.glass) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const g = group(S.scene, (x1 + x2) / 2, 0, (z1 + z2) / 2, Math.atan2(-(z2 - z1), x2 - x1));
    box(len - 0.02, 1.95, 0.01, mat.glass, 0, 0.05, 0, g).castShadow = false;
    box(len, 0.02, 0.025, mat.chrome, 0, 2.0, 0, g);
    for (const sx of [-1, 1]) box(0.02, 1.95, 0.025, mat.chrome, sx * (len / 2 - 0.01), 0.05, 0, g);
    box(0.012, 0.25, 0.04, mat.chrome, len / 2 - 0.08, 0.95, 0, g);                   // tay nắm
  }
  const [hx, hz] = o.head;
  cyl(0.011, 0.011, S.H - 2.17, mat.chrome, hx, 2.17, hz, S.scene, 12);            // ống sen âm trần
  cyl(0.13, 0.13, 0.015, mat.chrome, hx, 2.15, hz, S.scene, 40);                   // bát sen tròn
  if (o.mixer) {
    const g = group(S.scene, o.mixer.x, 0, o.mixer.z, o.mixer.rot || 0);
    const pl = cyl(0.08, 0.08, 0.012, mat.chrome, 0, 0, 0, g, 32); pl.rotation.x = Math.PI / 2; pl.position.set(0, 1.1, 0.006);
    box(0.02, 0.02, 0.09, mat.chrome, 0, 1.1, 0.05, g);
    cyl(0.012, 0.012, 0.9, mat.chrome, 0.25, 0.95, 0.03, g, 12);                    // thanh trượt sen tay
    const hs = cyl(0.035, 0.02, 0.22, mat.chrome, 0.25, 1.55, 0.06, g, 16); hs.rotation.x = 0.25;
  }
};

// Bồn tắm xây ốp: khối x × z, lòng bồn sứ, nước, vòi ở đầu faucet ('x0' | 'x1')
KIT.bathtub = function (S, o) {
  const [x1, x2] = o.x, [z1, z2] = o.z, w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const H = 0.55, rim = 0.1;
  box(w, H - 0.04, rim, mat.ceramic, cx, 0, z1 + rim / 2, S.scene); box(w, H - 0.04, rim, mat.ceramic, cx, 0, z2 - rim / 2, S.scene);
  box(rim, H - 0.04, d - 2 * rim, mat.ceramic, x1 + rim / 2, 0, cz, S.scene); box(rim, H - 0.04, d - 2 * rim, mat.ceramic, x2 - rim / 2, 0, cz, S.scene);
  // mặt đá viền miệng bồn
  box(w, 0.04, rim, mat.stone, cx, H - 0.04, z1 + rim / 2, S.scene); box(w, 0.04, rim, mat.stone, cx, H - 0.04, z2 - rim / 2, S.scene);
  box(rim, 0.04, d - 2 * rim, mat.stone, x1 + rim / 2, H - 0.04, cz, S.scene); box(rim, 0.04, d - 2 * rim, mat.stone, x2 - rim / 2, H - 0.04, cz, S.scene);
  rbox(w - 2 * rim, 0.06, d - 2 * rim, 0.03, mat.ceramic, cx, 0.02, cz, S.scene);
  box(w - 2 * rim - 0.01, 0.005, d - 2 * rim - 0.01, mat.water, cx, 0.4, cz, S.scene).castShadow = false;
  const fx = o.faucet === 'x1' ? x2 - rim / 2 : x1 + rim / 2, dir = o.faucet === 'x1' ? -1 : 1;
  cyl(0.018, 0.022, 0.12, mat.chrome, fx, H, cz, S.scene, 16);
  box(0.12, 0.022, 0.025, mat.chrome, fx + dir * 0.06, H + 0.11, cz, S.scene);
  const dr = cyl(0.025, 0.025, 0.004, mat.chrome, fx + dir * 0.18, 0.05, cz, S.scene, 16); dr.castShadow = false;   // lỗ thoát
};

// Thanh treo khăn (mặt quay +z cục bộ) có khăn vắt
KIT.towelBar = function (S, o) {
  const g = group(S.scene, o.x, o.y ?? 1.2, o.z, o.rot || 0), w = o.w ?? 0.6;
  for (const sx of [-1, 1]) box(0.02, 0.02, 0.08, mat.chrome, sx * w / 2, 0, 0.04, g);
  const bar = cyl(0.01, 0.01, w, mat.chrome, 0, 0, 0, g, 12); bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.01, 0.08);
  rbox(w * 0.7, 0.5, 0.03, 0.01, o.fab || fab('#dfe7e9', 61), 0, -0.48, 0.08, g);
};

// Quạt hút trần
KIT.exhaustFan = function (S, x, z) {
  box(0.25, 0.015, 0.25, mat.white, x, S.H - 0.015, z, S.ceiling);
  for (let i = -3; i <= 3; i++) box(0.2, 0.004, 0.008, M(0xcfcfcf), x, S.H - 0.019, z + i * 0.025, S.ceiling).castShadow = false;
};

// ================= Xem bản vẽ phóng to =================
// Ảnh x4 (5120×3200) phóng bằng Real-ESRGAN từ ảnh gốc 1280×800; toạ độ vẫn tính theo px của ảnh gốc.
// Lăn chuột / chụm 2 ngón để zoom, kéo để di, bấm đúp để zoom tại chỗ, Esc để đóng.
KIT.refViewer = function (box = [0, 0, 1280, 800]) {
  const IW = 1280, IH = 800, MAX = 10;
  let el = document.getElementById('refBox');
  if (!el) {
    el = document.createElement('div'); el.id = 'refBox';
    el.innerHTML = `<div class="stage"><img alt="Mặt bằng tầng +4.600" draggable="false"><div class="mark"></div></div>
      <div class="bar"><button data-a="room" class="alt">Vùng phòng</button><button data-a="all" class="alt">Cả bản vẽ</button>
      <button data-a="in" class="alt" title="Phóng to">+</button><button data-a="out" class="alt" title="Thu nhỏ">−</button>
      <button data-a="close" title="Đóng (Esc)">✕</button></div>
      <div class="tip">Lăn chuột hoặc chụm 2 ngón để zoom · kéo để di chuyển · bấm đúp để phóng tại chỗ</div>`;
    document.body.appendChild(el);
  }
  const stage = el.querySelector('.stage'), img = stage.querySelector('img'), mark = stage.querySelector('.mark');
  if (!img.src) img.src = new URL('../ref/mat-bang-tang-4600-x4.webp', import.meta.url).href;
  let s = 1, tx = 0, ty = 0;
  const minS = () => Math.min(innerWidth / IW, innerHeight / IH) * 0.5;
  const apply = () => {
    stage.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    mark.style.borderWidth = `${2 / s}px`;
  };
  const fit = ([x0, y0, x1, y1], pad = 0.88) => {
    s = Math.min(MAX, Math.min(innerWidth / (x1 - x0), innerHeight / (y1 - y0)) * pad);
    tx = innerWidth / 2 - (x0 + x1) / 2 * s; ty = innerHeight / 2 - (y0 + y1) / 2 * s; apply();
  };
  const zoomAt = (f, cx, cy) => {
    const ns = Math.max(minS(), Math.min(MAX, s * f)); f = ns / s;
    tx = cx - (cx - tx) * f; ty = cy - (cy - ty) * f; s = ns; apply();
  };
  const full = box[0] === 0 && box[1] === 0 && box[2] === IW && box[3] === IH;
  Object.assign(mark.style, { left: box[0] + 'px', top: box[1] + 'px', width: box[2] - box[0] + 'px', height: box[3] - box[1] + 'px', display: full ? 'none' : '' });
  el.querySelector('[data-a=room]').style.display = full ? 'none' : '';

  // chỉ gắn sự kiện một lần; trạng thái của lần mở hiện tại giữ trong el._v
  el._v = { box, fit, zoomAt, get s() { return s; }, pan(dx, dy) { tx += dx; ty += dy; apply(); } };
  if (!el._bound) {
    el._bound = true;
    const V = () => el._v, close = () => el.classList.remove('open');
    el.querySelector('.bar').onclick = (e) => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'close') close();
      else if (a === 'room') V().fit(V().box);
      else if (a === 'all') V().fit([0, 0, IW, IH], 0.96);
      else V().zoomAt(a === 'in' ? 1.5 : 1 / 1.5, innerWidth / 2, innerHeight / 2);
    };
    el.addEventListener('wheel', (e) => { e.preventDefault(); V().zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), e.clientX, e.clientY); }, { passive: false });
    el.addEventListener('dblclick', (e) => { if (!e.target.closest('.bar')) V().zoomAt(2, e.clientX, e.clientY); });
    const pts = new Map(); let pinch = 0;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.bar')) return;
      el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) pinch = dist();
      el.classList.add('drag');
    });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) V().pan(e.clientX - p.x, e.clientY - p.y);
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) {
        const d = dist(), [a, b] = [...pts.values()];
        if (pinch) V().zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
        pinch = d;
      }
    });
    const up = (e) => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) el.classList.remove('drag'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    addEventListener('keydown', (e) => {
      if (!el.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === '+' || e.key === '=') V().zoomAt(1.5, innerWidth / 2, innerHeight / 2);
      else if (e.key === '-') V().zoomAt(1 / 1.5, innerWidth / 2, innerHeight / 2);
      else return;
      e.stopImmediatePropagation();
    }, true);
  }
  el.classList.add('open');
  full ? fit(box, 0.96) : fit(box);
};

// ================= Bảng điều khiển =================
KIT.ui = function (S) {
  const R = S.room, hud = document.getElementById('hud');
  const fmt = (v) => v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  const btn = (label, cls = 'alt') => { const b = document.createElement('button'); b.className = cls; b.textContent = label; return b; };
  const row = (title) => { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = `<span class="lbl">${title}</span>`; return d; };

  hud.innerHTML = `
    <div class="top">${R.back === false ? '<span></span>' : `<a class="back" href="${R.back ? R.back[0] : 'index.html'}">${R.back ? R.back[1] : '← Mặt bằng tổng'}</a>`}<button id="hudToggle" class="alt" title="Thu gọn">–</button></div>
    <h1>${R.name}</h1>
    <div class="meta">${R.meta || `Tầng ${R.level} · ${fmt(R.x[1] - R.x[0])} × ${fmt(R.z[1] - R.z[0])} m theo trục · trần ${fmt(S.H)} m (đề xuất)`}</div>
    <div id="hudBody"></div>`;
  const body = hud.querySelector('#hudBody');

  const rv = row('Góc nhìn');
  R.views.forEach((v, i) => { const b = btn(`${i + 1}. ${v.name}`); b.onclick = () => S.flyTo(v.pos, v.tgt); rv.appendChild(b); });
  body.appendChild(rv);

  const rw = row('Tường');
  const modes = [['auto', 'Tự cắt'], ['full', 'Đầy đủ'], ['low', 'Thấp']];
  const mb = modes.map(([k, label]) => { const b = btn(label); b.onclick = () => { S.wallMode = k; mb.forEach((x) => x.classList.toggle('on', x === b)); }; rw.appendChild(b); return b; });
  mb[modes.findIndex(([k]) => k === S.wallMode)].classList.add('on');
  body.appendChild(rw);

  const ro = row('Khác');
  const bn = btn('🌙 Đêm'); bn.onclick = () => { S.setNight(!S.night); bn.textContent = S.night ? '☀️ Ngày' : '🌙 Đêm'; bn.classList.toggle('on', S.night); };
  const bd = btn('🚪 Đóng cửa'); bd.onclick = () => { S.doorsOpen = !S.doorsOpen; bd.textContent = S.doorsOpen ? '🚪 Đóng cửa' : '🚪 Mở cửa'; };
  ro.append(bn, bd);
  body.appendChild(ro);
  // nút riêng của từng trang: S.button('Nhãn', (btn) => {...})
  S.button = (label, fn) => { const b = btn(label); b.onclick = () => fn(b); ro.appendChild(b); return b; };

  if (R.ref) {                                  // vùng tương ứng trên ảnh bản vẽ gốc
    const W = 250, k = W / (R.ref[2] - R.ref[0]);
    const det = document.createElement('details'); det.open = true;
    det.innerHTML = `<summary>Đối chiếu bản vẽ</summary><div class="ref" title="Bấm để phóng to" style="width:${W}px;height:${Math.round((R.ref[3] - R.ref[1]) * k)}px;background-size:${Math.round(1280 * k)}px ${Math.round(800 * k)}px;background-position:${-Math.round(R.ref[0] * k)}px ${-Math.round(R.ref[1] * k)}px"></div><div class="refHint">Bấm vào ảnh để phóng to</div>`;
    det.querySelector('.ref').onclick = () => KIT.refViewer(R.ref);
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
