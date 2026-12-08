// Toàn bộ phần tạc rồng (chạy trong Web Worker, xem worker.js).
// Toạ độ: x hướng mõm, y lên, z sang hai bên; đơn vị tuỳ ý (~1 = nửa chiều dài đầu).
import * as THREE from '../../floorplan/js/vendor/three.module.js';
import { Sculpt, MAT, ellipsoid, lens, local, polyDist } from './sdf.js';

// ---------- Hình học hỗ trợ ----------
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const A = (v) => [v.x, v.y, v.z];
const BODY = [
  { c: [-0.2, -0.08], s: [1.25, 0.85, 0.85] },  // sọ (vòm thấp, khỏi gồ u)
  { c: [-0.45, -0.75], s: [1.0, 0.75, 0.78] },  // má
  { c: [0.85, -0.45], s: [1.0, 0.42, 0.62] },   // hàm trên
];
function zAt(x, y) {
  let z = 0;
  for (const { c, s } of BODY) {
    const q = 1 - ((x - c[0]) / s[0]) ** 2 - ((y - c[1]) / s[1]) ** 2;
    if (q > 0) z = Math.max(z, s[2] * Math.sqrt(q));
  }
  return z;
}
function normalAt(x, y) {
  let best = null, bz = -1;
  for (const b of BODY) {
    const q = 1 - ((x - b.c[0]) / b.s[0]) ** 2 - ((y - b.c[1]) / b.s[1]) ** 2;
    if (q > 0 && b.s[2] * Math.sqrt(q) > bz) { bz = b.s[2] * Math.sqrt(q); best = b; }
  }
  const { c, s } = best;
  return V((x - c[0]) / s[0] ** 2, (y - c[1]) / s[1] ** 2, bz / s[2] ** 2).normalize();
}
const onSkin = (x, y, off = 0) => [x, y, zAt(x, y) + off];
const cone = (r0, pow = 0.8) => t => r0 * Math.pow(1 - t, pow) + 0.006;
const spindle = (rmax, pow = 0.6) => t => rmax * Math.pow(Math.sin(Math.PI * t), pow) + 0.006;
// Lấy mẫu đường cong Catmull-Rom thành dãy điểm cho chain
function curvePts(pts, n = 40) {
  return new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p)).getSpacedPoints(n).map(A);
}
function ellOp(S, c, s, k, mode = 'add', mirror = false) {
  const bb = [c[0] - s[0], c[1] - s[1], c[2] - s[2], c[0] + s[0], c[1] + s[1], c[2] + s[2]];
  S[mode](ellipsoid(c[0], c[1], c[2], ...s), bb, k, mirror);
}
// Hệ toạ độ cục bộ (vị trí + quaternion): ma trận nghịch đảo cho SDF, hàm đổi điểm ra thế giới
function frame(pos, quat) {
  const M = new THREE.Matrix4().compose(pos, quat, V(1, 1, 1));
  return { M, inv: M.clone().invert().elements, to: (x, y, z) => A(V(x, y, z).applyMatrix4(M)) };
}
// Hộp bao (thế giới) của một hộp cục bộ sau khi biến đổi
function bbOf(F, l) {
  const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let c = 0; c < 8; c++) {
    const p = F.to(c & 1 ? l[3] : l[0], c & 2 ? l[4] : l[1], c & 4 ? l[5] : l[2]);
    for (let a = 0; a < 3; a++) { bb[a] = Math.min(bb[a], p[a]); bb[a + 3] = Math.max(bb[a + 3], p[a]); }
  }
  return bb;
}


// Lọn bờm/râu kiểu rồng châu Á: thân cong chữ S, chóp cuộn ngược; dir = hướng rủ, curl = hướng cuộn của chóp
function lock(S, b, dir, curl, L, r, opt = {}) {
  const pts = curvePts([
    b,
    b.clone().addScaledVector(dir, L * 0.35).addScaledVector(curl, -L * 0.12),
    b.clone().addScaledVector(dir, L * 0.7).addScaledVector(curl, L * 0.05),
    b.clone().addScaledVector(dir, L * 0.92).addScaledVector(curl, L * 0.28),
    b.clone().addScaledVector(dir, L * 0.8).addScaledVector(curl, L * 0.45),
  ], 30);
  S.chain(pts, t => r * Math.pow(1 - t, 0.75) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(t * 1.6, 1))) + 0.008, { k: 0.04, ...opt });
}

// Hàng răng nhọn xếp theo cung elip quanh tâm (cx, 0); dy < 0 răng chĩa xuống, > 0 chĩa lên
function teeth(S, cx, y, rx, rz, n, span, dy, r0) {
  const m0 = S.mat; S.mat = MAT.tooth;
  for (let i = 0; i < n; i++) {
    const f = -span + 2 * span * i / (n - 1), x = cx + rx * Math.cos(f), z = rz * Math.sin(f);
    const front = 1 - 0.35 * Math.abs(f) / span;          // răng cửa dài hơn răng hàm
    S.chain([[x, y, z], [x + 0.01 * Math.cos(f), y + dy * 0.55 * front, z * 1.01], [x + 0.02 * Math.cos(f), y + dy * front, z * 1.02]],
      [r0, r0 * 0.7, 0.012], { k: 0.025 });
  }
  S.mat = m0;
}

// ---------- Tạc phần đầu (không gồm hàm dưới) ----------
export function carveHead() {
  const S = new Sculpt();
  for (const { c, s } of BODY) ellOp(S, [c[0], c[1], 0], s, 0.18);

  // Chùm xoắn trên mũi (theo ảnh mẫu): các bầu chồng lên nhau, so le trước/sau, nhỏ dần lên chóp
  const BULBS = [
    { c: [1.55, -0.25], r: 0.42, z: 0.5 },  { c: [1.3, 0.45], r: 0.5, z: 0.48 },  { c: [1.48, 1.12], r: 0.44, z: 0.42 },
    { c: [1.25, 1.7], r: 0.37, z: 0.36 },   { c: [1.42, 2.22], r: 0.29, z: 0.29 }, { c: [1.28, 2.64], r: 0.21, z: 0.21 },
    { c: [1.38, 2.96], r: 0.15, z: 0.15 },
  ];
  S.mat = MAT.crest;
  for (const b of BULBS) ellOp(S, [b.c[0], b.c[1], 0], [b.r, b.r, b.z], 0.12);
  // chóp nhọn cong ra trước
  S.chain(curvePts([[1.36, 3.0, 0], [1.4, 3.35, 0], [1.6, 3.7, 0], [1.9, 3.95, 0]], 24), cone(0.14, 0.9), { k: 0.06 });
  // gờ cuộn chữ C ôm mép trước mỗi bầu (như nét xoắn trong ảnh)
  BULBS.slice(1).forEach((b, k) => {
    const s0 = k % 2 ? 1 : -1, pts = [];
    for (let i = 0; i <= 20; i++) {
      const a = -1.2 + 2.4 * i / 20;
      pts.push([b.c[0] + s0 * Math.cos(a) * b.r * 0.92, b.c[1] + Math.sin(a) * b.r * 0.92, 0]);
    }
    S.chain(pts, t => b.r * 0.16 * Math.sin(Math.PI * t) ** 0.5 + 0.01, { k: 0.04 });
  });

  // Cánh mũi phồng hai bên chóp mõm, lỗ mũi khoét
  S.mat = MAT.skin;
  ellOp(S, [1.72, -0.42, 0.28], [0.22, 0.16, 0.16], 0.08, 'add', true);
  S.cut = MAT.mouth;
  ellOp(S, [1.86, -0.4, 0.3], [0.07, 0.06, 0.07], 0.02, 'sub', true);
  S.cut = -1;
  // Lòng miệng: khoét dưới hàm trên
  S.mat = MAT.skin; S.cut = MAT.mouth;
  ellOp(S, [0.6, -0.95, 0], [0.95, 0.14, 0.42], 0.05, 'sub');
  S.cut = -1;
  // Răng trên + nanh
  teeth(S, 0.9, -0.82, 0.78, 0.46, 13, 1.9, -0.17, 0.055);
  S.mat = MAT.tooth;

  // ----- Hai bên (đối xứng) -----
  // Mắt
  const ex = 0.25, ey = -0.28;
  const E = frame(V(...onSkin(ex, ey, -0.06)), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), normalAt(ex, ey).lerp(V(0, 0, 1), 0.5).normalize()));
  const ell = (c, s) => local(E.inv, ellipsoid(...c, ...s));
  // vòng elip trong hệ mắt: tâm lệch (dx, dy), bán trục (rx, ry), nhô ra z; a0 → a1; fy(a) nâng/hạ thêm
  const ring = (rx, ry, z, a0, a1, n, fy = () => 0) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n; return E.to(Math.cos(a) * rx, Math.sin(a) * ry + fy(a), z);
  });
  // Gò má dưới-sau mắt và gờ xương mày đè lên mắt (mày hạ thấp về phía mõm cho mặt dữ)
  S.mat = MAT.skin;
  { const c = [-0.05, -0.62]; ellOp(S, [c[0], c[1], zAt(...c) - 0.22], [0.5, 0.3, 0.3], 0.16, 'add', true); }
  S.chain(ring(0.64, 0.5, 0.1, 0.1, 2.95, 40, a => 0.06 - 0.12 * Math.cos(a)), spindle(0.17, 0.5), { k: 0.1, mirror: true });
  // Nhãn cầu hình hạnh nhân
  S.mat = MAT.eye;
  S.add(ell([0, 0, 0], [0.44, 0.36, 0.24]), bbOf(E, [-0.44, -0.36, -0.24, 0.44, 0.36, 0.24]), 0.05, true);
  S.mat = MAT.crest;
  S.chain(ring(0.47, 0.38, 0.07, -0.2, Math.PI + 0.2, 40), spindle(0.075, 0.45), { k: 0.04, mirror: true });          // mí trên
  S.chain(ring(0.46, 0.37, 0.05, Math.PI + 0.25, 2 * Math.PI - 0.25, 30), spindle(0.045, 0.5), { k: 0.03, mirror: true }); // mí dưới
  S.chain(ring(0.34, 0.31, 0.15, 0, 2 * Math.PI, 48), 0.02, { sub: true, k: 0.012, mirror: true });                 // rãnh viền tròng
  S.mat = MAT.iris;
  S.add(ell([0, 0, 0.155], [0.25, 0.25, 0.1]), bbOf(E, [-0.25, -0.25, 0.05, 0.25, 0.25, 0.26]), 0.02, true);   // tròng
  S.cut = MAT.pupil;
  S.sub(ell([0, 0, 0.32], [0.11, 0.12, 0.12]), bbOf(E, [-0.11, -0.12, 0.2, 0.11, 0.12, 0.45]), 0.015, true);  // con ngươi khoét
  S.cut = -1; S.mat = MAT.crest;
  // Lông mày lửa: các lọn mọc từ gờ mày, vuốt ngược lên-ra sau, chóp cuộn
  [[0.55, 0.62, 0.14], [1.1, 0.78, 0.15], [1.65, 0.8, 0.14], [2.2, 0.62, 0.12]].forEach(([a, L, r], i) => {
    const b = V(...E.to(Math.cos(a) * 0.6, Math.sin(a) * 0.5 + 0.06 - 0.12 * Math.cos(a), 0.16));
    lock(S, b, V(-0.9, 0.55 + i * 0.05, 0.3).normalize(), V(0.2, 1, 0.1).normalize(), L, r, { mirror: true });
  });
  // Môi trên cuộn dày ôm hàm răng, cong hếch lên ở chóp mõm
  S.mat = MAT.skin;
  S.chain(Array.from({ length: 41 }, (_, i) => { const f = 0.06 + i / 40 * 1.9;
    return [0.9 + 0.88 * Math.cos(f), -0.76 + 0.09 * (1 - f / 1.96) ** 2, 0.5 * Math.sin(f)]; }),
    t => 0.07 + 0.025 * Math.sin(Math.PI * t), { k: 0.06, mirror: true });
  S.chain(curvePts([[1.76, -0.69, 0.06], [1.92, -0.6, 0.08], [1.97, -0.47, 0.07]], 12), cone(0.07, 0.6), { k: 0.05, mirror: true });
  ellOp(S, [0.42, -0.82, 0.5], [0.13, 0.11, 0.1], 0.06, 'add', true);   // nếp khoé miệng
  // Nếp da nổi trên má, từ khoé miệng cuộn lên dưới mắt
  [[[0.55, -0.6], [0.25, -0.75], [-0.1, -0.72], [-0.3, -0.5], [-0.2, -0.38]],
   [[0.75, -0.45], [0.55, -0.5], [0.4, -0.62]]].forEach((pts, i) => {
    S.chain(curvePts(pts.map(([x, y]) => onSkin(x, y, 0.08)), 30), cone(0.045 - i * 0.01, 0.5), { k: 0.04, mirror: true });
  });
  S.mat = MAT.crest;

  // Mày lửa
  [
    [[0.05, 0.22], [-0.3, 0.32], [-0.6, 0.2], [-0.95, 0.42], [-1.15, 0.62]],
    [[0.0, 0.05], [-0.35, 0.1], [-0.7, -0.02], [-1.05, 0.12]],
    [[-0.05, -0.12], [-0.35, -0.12], [-0.6, -0.25], [-0.85, -0.18]],
  ].forEach((pts, i) => {
    const P = curvePts(pts.map(([x, y]) => onSkin(x, y, 0.01)), 40).map(([x, y]) => onSkin(x, y, 0.01));
    S.chain(P, cone(0.1 - i * 0.017, 0.65), { k: 0.04, mirror: true });
  });
  // Sừng lưỡi liềm trước mắt
  S.mat = MAT.horn;
  // ngà dài: chân cắm trong lợi hàm trên, thò ra dưới khoé môi, cong ra ngoài rồi vút lên trước mắt, chóp ngả ra sau
  const C = curvePts([[0.55, -0.8, 0.3], [0.56, -0.92, 0.5], [0.72, -0.82, 0.74], [0.9, -0.2, 0.84], [0.9, 0.7, 0.8], [0.72, 1.55, 0.78], [0.42, 2.2, 0.85]], 64);
  S.chain(C, t => 0.17 * (1 - t) ** 0.8 + 0.015, { k: 0.03, mirror: true });
  // gai sau đầu chĩa ngược ra sau
  S.mat = MAT.crest;
  for (const [p0, p1, p2, r] of [
    [[-0.45, 0.6, 0.32], [-0.95, 1.2, 0.42], [-1.55, 1.75, 0.5], 0.13],
    [[-0.85, 0.45, 0.42], [-1.4, 0.85, 0.52], [-2.0, 1.25, 0.6], 0.1],
  ]) S.chain(curvePts([p0, p1, p2], 24), cone(r, 0.8), { k: 0.06, mirror: true });

  // Tai vây có gân
  S.mat = MAT.crest;
  const P0 = [-0.85, 0.3];
  const EA = frame(V(P0[0], P0[1], zAt(...P0) - 0.25), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.45));
  const L = (x, y) => [x - P0[0], y - P0[1]];
  const ear = [L(-0.75, 0.75)];
  const top = new THREE.QuadraticBezierCurve(V(...L(-0.75, 0.75)), V(...L(-1.7, 0.72)), V(...L(-2.55, 1.15)));
  for (let i = 1; i <= 16; i++) { const p = top.getPoint(i / 16); ear.push([p.x, p.y]); }
  const edge = new THREE.QuadraticBezierCurve(V(-2.55, 1.15), V(-1.6, 0.15), V(-0.8, -0.25));
  const ribs = [];
  for (let i = 1; i <= 8; i++) {
    const p = edge.getPoint(i / 8), tg = edge.getTangent(i / 8);
    const o = i % 2 ? 0.1 : -0.03;
    const q = L(p.x + tg.y * o, p.y - tg.x * o);
    ear.push(q);
    if (i % 2 && i < 8) ribs.push(q);
  }
  ear.push(L(-0.55, 0.2));
  const earHalf = (x, y) => 0.03 + 0.3 * Math.min(Math.max(-polyDist(x, y, ear), 0), 0.15);
  S.add(local(EA.inv, lens(ear, 0.03, 0.3, 0.15)), bbOf(EA, [-1.9, -0.75, -0.08, 0.35, 0.95, 0.08]), 0.08, true);
  const hub = L(-1.05, 0.65);
  for (const q of ribs) {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = q[0] + (hub[0] - q[0]) * t * 0.6, y = q[1] + (hub[1] - q[1]) * t * 0.6;
      pts.push(EA.to(x, y, earHalf(x, y) + 0.005));
    }
    S.chain(pts, t => 0.032 * (1 - t * 0.6), { k: 0.02, mirror: true });
  }

  // Rãnh xoáy trên các bầu mũi
  BULBS.forEach((b, k) => {
    const d0 = V(0.35, 0.1, 1).normalize(), pts = [];
    for (let i = 0; i <= 50; i++) {
      const th = i / 50 * Math.PI * 2.6 + k, rho = 0.72 * (1 - i / 58);
      const d = d0.clone().add(V(Math.cos(th) * rho, Math.sin(th) * rho, 0)).normalize();
      pts.push([b.c[0] + d.x * b.r, b.c[1] + d.y * b.r, d.z * b.z]);
    }
    S.chain(pts, t => b.r * 0.085 * (1 - t * 0.5), { sub: true, k: 0.015, mirror: true });
  });
  return S;
}

// ---------- Râu dài + bờm (phần riêng để lưới của đầu khỏi phình to) ----------
export function carveHair() {
  const S = new Sculpt();
  S.mat = MAT.horn;
  // râu rồng: mọc ở cánh mũi, vươn ra hai bên rồi uốn sóng về sau, mảnh dần
  S.chain(curvePts([[1.7, -0.5, 0.36], [2.0, -0.55, 0.75], [1.85, -0.95, 1.25], [1.2, -1.2, 1.6], [0.4, -0.95, 1.85], [-0.4, -1.3, 2.0], [-1.0, -1.05, 2.15]], 90),
    t => 0.065 * Math.pow(1 - t, 0.7) + 0.008, { k: 0.03, mirror: true });
  // râu phụ ngắn hơn, ngay dưới
  S.chain(curvePts([[1.55, -0.62, 0.4], [1.75, -0.85, 0.72], [1.4, -1.25, 1.0], [0.85, -1.5, 1.15], [0.45, -1.4, 1.3]], 60),
    t => 0.045 * Math.pow(1 - t, 0.7) + 0.007, { k: 0.03, mirror: true });
  // bờm: ba lớp lọn lửa toả ra sau từ gáy và má, lớp ngoài dài hơn
  S.mat = MAT.crest;
  const back = V(-1, -0.35, 0);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45, y = -0.7 + row * 0.42 + i * 0.05;
      const b = V(-0.55 - row * 0.15, y, 0.5 * Math.cos(a * 0.4) + 0.12);
      const dir = back.clone().add(V(0, -0.25 * i / 4, 0.35 + 0.1 * row)).normalize();
      lock(S, b, dir, V(0, 1, 0.3).normalize(), 1.1 + row * 0.35 + (i % 2) * 0.2, 0.17 - row * 0.02, { mirror: true });
    }
  }
  return S;
}

// ---------- Hàm dưới (xoay quanh khớp ở má) ----------
export const PIVOT = V(-0.45, -0.85, 0);
export function carveJaw() {
  const S = new Sculpt();
  ellOp(S, [0.5, -1.08, 0], [1.08, 0.3, 0.58], 0);
  S.chain(curvePts([[0.0, -1.15, 0], [1.0, -1.3, 0], [1.6, -1.16, 0], [1.92, -0.88, 0]], 40), cone(0.26, 0.9), { k: 0.14 });
  S.cut = MAT.mouth;
  ellOp(S, [0.55, -0.86, 0], [0.85, 0.1, 0.4], 0.04, 'sub');
  S.cut = -1; S.mat = MAT.mouth;
  ellOp(S, [0.6, -0.93, 0], [0.62, 0.075, 0.26], 0.03);       // lưỡi
  S.mat = MAT.skin;
  // môi dưới cuộn
  S.chain(Array.from({ length: 33 }, (_, i) => { const f = 0.06 + i / 32 * 1.85;
    return [0.85 + 0.76 * Math.cos(f), -0.9 - 0.04 * (1 - f / 1.9), 0.5 * Math.sin(f)]; }),
    t => 0.06 + 0.02 * Math.sin(Math.PI * t), { k: 0.05, mirror: true });
  teeth(S, 0.85, -0.93, 0.66, 0.38, 11, 1.8, 0.15, 0.048);
  S.mat = MAT.tooth;   // nanh dưới lớn
  S.chain(curvePts([[0.55, -0.95, 0.36], [0.55, -0.8, 0.37], [0.58, -0.66, 0.36]], 12), cone(0.06), { k: 0.02, mirror: true });
  // râu cằm: các lọn uốn lửa rủ xuống dưới hàm, cong về phía cổ
  S.mat = MAT.crest;
  [[1.25, 0.0, 0.62, 0.11], [1.0, 0.22, 0.55, 0.1], [0.72, 0.36, 0.5, 0.09], [0.42, 0.45, 0.42, 0.08], [1.1, -0.22, 0.58, 0.1], [0.82, -0.38, 0.5, 0.09]]
    .forEach(([x, z, L, r]) => lock(S, V(x, -1.3, z), V(-0.55, -1, z * 0.6).normalize(), V(-1, 0.2, 0), L, r));
  S.mat = MAT.skin;
  return S;
}

// ---------- Cổ dựng đứng uốn chữ S (theo ảnh mẫu): bụng phía trước, vây răng cưa sau lưng ----------
// Hướng lưng = (tg.y, −tg.x) theo tiếp tuyến đi từ đầu xuống đất, bụng ngược lại; không đổi phía dọc thân nên không bị xoắn.
export const GROUND = -5.9;   // mặt đất (toạ độ cục bộ), cổ cắm xuống dưới mức này
export const neckR = t => 0.64 - 0.12 * t;
const NECK = new THREE.CatmullRomCurve3([V(-0.4, -0.55), V(-1.15, -1.25), V(-1.7, -2.3), V(-1.6, -3.4), V(-1.05, -4.4), V(-0.85, -5.4), V(-0.9, -6.4)]);
const backOf = tg => V(tg.y, -tg.x, 0);
// Bảng tra điểm/tiếp tuyến theo độ dài cung, để tính toạ độ vảy (u dọc thân, góc a quanh thân) cho từng ô lưới
const NL = 400, NECK_P = [], NECK_T = [];
for (let i = 0; i <= NL; i++) { NECK_P.push(NECK.getPointAt(i / NL)); NECK_T.push(NECK.getTangentAt(i / NL)); }
const NECK_LEN = NECK.getLength();
const sstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const fract = x => x - Math.floor(x);
const BELLY_A = 2.05;   // |góc| lớn hơn mức này (tính từ sống lưng) là bụng
// Vảy cổ: trả về { h: độ nổi, tint: 0..1 (mép sau vảy ngả đỏ), belly }
function neckScale(x, y, z, t) {
  const f = Math.min(Math.max(t, 0), 1) * NL, i = Math.min(f | 0, NL - 1), w = f - i;
  const p = NECK_P[i].clone().lerp(NECK_P[i + 1], w), tg = NECK_T[i].clone().lerp(NECK_T[i + 1], w).normalize();
  const qx = x - p.x, qy = y - p.y, qz = z - p.z;
  const a = Math.atan2(qz, qx * tg.y - qy * tg.x), r = neckR(t);
  const u = t * NECK_LEN, aa = Math.abs(a);
  const bw = sstep(BELLY_A - 0.12, BELLY_A + 0.12, aa);
  // vảy hình thoi chồng lên nhau, mép tự do quay về phía đuôi (u tăng); nhỏ dần về phía đầu và sát sống lưng
  const sz = 1.3 + 0.6 * Math.min(t * 2, 1);
  const A = u / (0.15 * sz) + a * r / (0.17 * sz), B = u / (0.15 * sz) - a * r / (0.17 * sz);
  const fa = fract(A), fb = fract(B), along = (fa + fb) / 2, side = fa - fb;
  let hs = 0.026 * sz * Math.pow(along, 1.4) * (1 - 0.45 * side * side);
  hs *= 0.55 + 0.45 * sstep(0, 0.1, 1 - Math.max(fa, fb));    // bo tròn mép sau cho khỏi răng cưa
  // tấm bụng nằm ngang, mép dưới chờm lên tấm sau
  const fp = fract(u / 0.24), hp = 0.045 * Math.pow(fp, 1.2) * (0.5 + 0.5 * sstep(0, 0.08, 1 - fp)) * (1 - 0.6 * ((aa - Math.PI) / 1.1) ** 2);
  return { h: hs * (1 - bw) + Math.max(hp, 0) * bw, tint: along * (1 - bw), belly: aa > BELLY_A };
}
export function carveNeck() {
  const S = new Sculpt();
  const curve = NECK;
  S.mat = MAT.scale;
  S.chain(curve.getSpacedPoints(90).map(A), neckR, { k: 0, track: true });
  S.displace((x, y, z, t) => neckScale(x, y, z, t).h, [-3, -7, -1, 0.5, 0, 1], 0.1);
  // gờ sống liền
  const ridge = [];
  for (let i = 0; i <= 70; i++) {
    const t = 0.03 + i / 70 * 0.85, p = curve.getPointAt(t);
    ridge.push(A(p.clone().addScaledVector(backOf(curve.getTangentAt(t)), neckR(t) * 1.0)));
  }
  S.mat = MAT.crest;
  S.chain(ridge, 0.07, { k: 0.05 });
  // vây lưng: màng mỏng căng giữa các nan gai, mép lượn sóng; cổ nằm trong mặt z = 0 nên vẽ màng bằng đa giác 2D
  const N = 24, base = [], tips = [], vals = [];
  for (let i = 0; i < N; i++) {
    const t = 0.04 + i * 0.034, p = curve.getPointAt(t), tg = curve.getTangentAt(t), back = backOf(tg), r = neckR(t);
    const h = (1.0 - t * 0.45) * (0.85 + 0.15 * Math.sin(i * 1.7));
    const b = p.clone().addScaledVector(back, r * 0.55);
    const tip = p.clone().addScaledVector(back, r + h).addScaledVector(tg, -h * 0.45);
    base.push(b); tips.push({ b, tip, tg, back });
    if (i) { const pv = tips[i - 1].tip.clone().lerp(tip, 0.5), q = p.clone().lerp(curve.getPointAt(t - 0.017), 0.5);
      vals.push(q.addScaledVector(back, r + h * 0.58).addScaledVector(tg, -h * 0.25).lerp(pv, 0.1)); }
  }
  const poly = base.map(v => [v.x, v.y]);
  for (let i = N - 1; i >= 0; i--) { poly.push([tips[i].tip.x, tips[i].tip.y]); if (i) poly.push([vals[i - 1].x, vals[i - 1].y]); }
  const bb = [1e9, 1e9, -0.12, -1e9, -1e9, 0.12];
  for (const [x, y] of poly) { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[3] = Math.max(bb[3], x); bb[4] = Math.max(bb[4], y); }
  S.add(lens(poly, 0.022, 0.25, 0.12), bb, 0.03);
  // nan gai nổi trên màng, cong về phía đầu
  for (const { b, tip, tg } of tips) {
    const mid = b.clone().lerp(tip, 0.55).addScaledVector(tg, 0.06);
    S.chain(curvePts([b, mid, tip], 16), cone(0.07, 0.7), { k: 0.03 });
  }
  return S;
}

// ---------- Đuôi trồi lên phía trước, chóp có vây lửa ----------
const TAIL = new THREE.CatmullRomCurve3([V(1.0, -6.4, -0.9), V(1.3, -5.3, -0.95), V(1.9, -4.55, -1.0), V(2.6, -4.35, -1.0), V(3.05, -4.6, -0.95)]);
export function carveTail() {
  const S = new Sculpt();
  S.chain(TAIL.getSpacedPoints(50).map(A), t => 0.36 * (1 - t) ** 0.6 + 0.04, { k: 0 });
  S.mat = MAT.crest;
  // vây lửa: các lưỡi cong toả ra từ chóp đuôi, ngả lên và ra sau
  [[0.0, 1.05, 0.0], [0.3, 0.95, 0.1], [-0.35, 0.9, -0.1], [0.62, 0.7, 0.15], [0.85, 0.35, 0.1]].forEach(([dx, dy, dz], i) => {
    const b = TAIL.getPointAt(0.72 + i * 0.05);
    const tip = b.clone().add(V(dx * 1.2 - 0.35, dy * 1.3, dz));
    const mid = b.clone().lerp(tip, 0.5).add(V(0.25, -0.08, 0));
    S.chain(curvePts([b, mid, tip], 18), cone(0.17, 0.75), { k: 0.08 });
  });
  // gai lưng đuôi
  for (let i = 0; i < 7; i++) {
    const t = 0.15 + i * 0.08, p = TAIL.getPointAt(t), tg = TAIL.getTangentAt(t);
    const up = V(-tg.y, tg.x, 0); if (up.y < 0) up.negate();
    const base = p.clone().addScaledVector(up, 0.3 * (1 - t) ** 0.6);
    S.chain(curvePts([base, base.clone().addScaledVector(up, 0.25).addScaledVector(tg, -0.15)], 8), cone(0.08), { k: 0.04 });
  }
  return S;
}

// Bụng + ngả màu: cổ tính lại toạ độ vảy cho từng đỉnh (kênh màu 1 = tint), hàm dưới lấy mặt quay xuống làm bụng
function markBelly(m, part) {
  const P = m.position, N = m.normal, M = m.mat, C = m.color;
  const q = V();
  for (let i = 0; i < M.length; i++) {
    if (M[i] !== MAT.skin && M[i] !== MAT.scale) continue;
    if (part === 'neck') {
      q.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      let bi = 0, bd = 1e9;
      for (let j = 0; j <= NL; j += 2) { const dd = NECK_P[j].distanceToSquared(q); if (dd < bd) { bd = dd; bi = j; } }
      const t = bi / NL;
      if (Math.sqrt(bd) > neckR(t) * 1.3) continue;
      const s = neckScale(q.x, q.y, q.z, t);
      if (s.belly) M[i] = MAT.belly; else C[i * 3 + 1] = s.tint;
    } else if (-N[i * 3 + 1] > 0.55) M[i] = MAT.belly;
  }
  return m;
}

// Tạc một phần, trả về mảng số (position, normal, color = AO, mat = số hiệu chất liệu, index)
export function buildPart(part, cell) {
  if (part === 'head') return carveHead().build(cell).mesh();
  if (part === 'jaw') return markBelly(carveJaw().build(cell).mesh(), 'jaw');
  if (part === 'hair') return carveHair().build(cell).mesh();
  if (part === 'tail') return carveTail().build(cell * 1.2).mesh();
  return markBelly(carveNeck().build(cell).mesh(), 'neck');
}
