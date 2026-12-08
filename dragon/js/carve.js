// Toàn bộ phần tạc rồng (chạy trong Web Worker, xem worker.js).
// Toạ độ: x hướng mõm, y lên, z sang hai bên; đơn vị tuỳ ý (~1 = nửa chiều dài đầu).
import * as THREE from '../../floorplan/js/vendor/three.module.js';
import { Sculpt, MAT, ellipsoid, lens, local, polyDist } from './sdf.js';

// ---------- Hình học hỗ trợ ----------
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const A = (v) => [v.x, v.y, v.z];
const BODY = [
  { c: [-0.2, 0.05], s: [1.25, 1.05, 0.85] },   // sọ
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

  // Lòng miệng: khoét dưới hàm trên
  S.mat = MAT.skin; S.cut = MAT.mouth;
  ellOp(S, [0.6, -0.95, 0], [0.95, 0.14, 0.42], 0.05, 'sub');
  S.cut = -1;
  // Răng trên + nanh
  teeth(S, 0.9, -0.82, 0.78, 0.46, 13, 1.9, -0.17, 0.055);
  S.mat = MAT.tooth;
  S.chain(curvePts([[0.45, -0.8, 0.46], [0.47, -1.0, 0.46], [0.52, -1.22, 0.45]], 12), cone(0.07), { k: 0.02, mirror: true });

  // ----- Hai bên (đối xứng) -----
  // Mắt
  const ex = 0.25, ey = -0.28;
  const E = frame(V(...onSkin(ex, ey, -0.06)), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), normalAt(ex, ey).lerp(V(0, 0, 1), 0.5).normalize()));
  const ell = (c, s) => local(E.inv, ellipsoid(...c, ...s));
  S.mat = MAT.eye;
  S.add(ell([0, 0, 0], [0.46, 0.46, 0.24]), bbOf(E, [-0.46, -0.46, -0.24, 0.46, 0.46, 0.24]), 0.05, true);
  S.mat = MAT.crest;
  S.chain(Array.from({ length: 31 }, (_, i) => { const a = -0.05 + i / 30 * Math.PI * 1.1; return E.to(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.03); }),
    spindle(0.085, 0.4), { k: 0.05, mirror: true });                                     // mí trên
  S.chain(Array.from({ length: 49 }, (_, i) => { const a = i / 48 * Math.PI * 2; return E.to(Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0.15); }),
    0.022, { sub: true, k: 0.012, mirror: true });                                       // rãnh viền tròng
  S.mat = MAT.iris;
  S.add(ell([0, 0, 0.155], [0.27, 0.28, 0.1]), bbOf(E, [-0.27, -0.28, 0.05, 0.27, 0.28, 0.26]), 0.02, true);   // tròng
  S.cut = MAT.pupil;
  S.sub(ell([0, 0, 0.325], [0.12, 0.13, 0.12]), bbOf(E, [-0.12, -0.13, 0.2, 0.12, 0.13, 0.45]), 0.015, true); // con ngươi khoét
  S.cut = -1; S.mat = MAT.crest;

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
  // sừng dài: mọc từ khoé miệng, đi trước mắt, vút lên hai bên chùm xoắn, chóp hơi ngả ra sau và ra ngoài
  const C = curvePts([[0.42, -0.72, zAt(0.42, -0.72) - 0.02], [0.78, -0.1, 0.56], [0.88, 0.8, 0.62], [0.7, 1.75, 0.68], [0.38, 2.45, 0.78]], 56);
  S.chain(C, t => 0.24 * (1 - t) ** 0.8 + 0.015, { k: 0.08, mirror: true });
  // gai sau đầu chĩa ngược ra sau
  S.mat = MAT.crest;
  for (const [p0, p1, p2, r] of [
    [[-0.45, 0.8, 0.32], [-0.95, 1.4, 0.42], [-1.55, 1.95, 0.5], 0.13],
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

// ---------- Hàm dưới (xoay quanh khớp ở má) ----------
export const PIVOT = V(-0.45, -0.85, 0);
export function carveJaw() {
  const S = new Sculpt();
  ellOp(S, [0.5, -1.04, 0], [1.05, 0.22, 0.55], 0);
  S.chain(curvePts([[0.0, -1.1, 0], [1.0, -1.25, 0], [1.6, -1.12, 0], [1.92, -0.86, 0]], 40), cone(0.21, 0.9), { k: 0.12 });
  S.cut = MAT.mouth;
  ellOp(S, [0.55, -0.86, 0], [0.85, 0.1, 0.4], 0.04, 'sub');
  S.cut = -1; S.mat = MAT.mouth;
  ellOp(S, [0.6, -0.93, 0], [0.62, 0.075, 0.26], 0.03);       // lưỡi
  S.mat = MAT.skin;
  teeth(S, 0.85, -0.93, 0.66, 0.38, 11, 1.8, 0.15, 0.048);
  S.mat = MAT.tooth;   // nanh dưới lớn
  S.chain(curvePts([[0.55, -0.95, 0.36], [0.55, -0.8, 0.37], [0.58, -0.66, 0.36]], 12), cone(0.06), { k: 0.02, mirror: true });
  S.mat = MAT.skin;
  return S;
}

// ---------- Cổ dựng đứng uốn chữ S (theo ảnh mẫu): bụng phía trước, vây răng cưa sau lưng ----------
// Hướng lưng = (tg.y, −tg.x) theo tiếp tuyến đi từ đầu xuống đất, bụng ngược lại; không đổi phía dọc thân nên không bị xoắn.
export const GROUND = -5.9;   // mặt đất (toạ độ cục bộ), cổ cắm xuống dưới mức này
export const neckR = t => 0.64 - 0.12 * t;
const NECK = new THREE.CatmullRomCurve3([V(-0.4, -0.55), V(-1.15, -1.25), V(-1.7, -2.3), V(-1.6, -3.4), V(-1.05, -4.4), V(-0.85, -5.4), V(-0.9, -6.4)]);
const backOf = tg => V(tg.y, -tg.x, 0);
export function carveNeck() {
  const S = new Sculpt();
  const curve = NECK;
  S.chain(curve.getSpacedPoints(90).map(A), neckR, { k: 0 });
  // gờ sống liền
  const ridge = [];
  for (let i = 0; i <= 70; i++) {
    const t = 0.03 + i / 70 * 0.85, p = curve.getPointAt(t);
    ridge.push(A(p.clone().addScaledVector(backOf(curve.getTangentAt(t)), neckR(t) * 1.02)));
  }
  S.mat = MAT.crest;
  S.chain(ridge, 0.1, { k: 0.05 });
  // hàng gai răng cưa, ngả về phía đầu
  for (let i = 0; i < 26; i++) {
    const t = 0.04 + i * 0.032, p = curve.getPointAt(t), tg = curve.getTangentAt(t), back = backOf(tg);
    const r = neckR(t), h = 0.5 - t * 0.18;
    const base = p.clone().addScaledVector(back, r * 0.85);
    const tip = base.clone().addScaledVector(back, h).addScaledVector(tg, -h * 0.55);
    const mid = base.clone().lerp(tip, 0.5).addScaledVector(tg, h * 0.15);
    S.chain(curvePts([base, mid, tip], 16), cone(0.13, 0.75), { k: 0.05 });
  }
  S.mat = MAT.skin;
  // vảy bụng: rãnh nửa vòng phía trước
  for (let i = 0; i < 34; i++) {
    const t = 0.03 + i * 0.026, p = curve.getPointAt(t), tg = curve.getTangentAt(t), r = neckR(t);
    const belly = backOf(tg).negate(), pts = [];
    for (let j = 0; j <= 16; j++) {
      const a = -1.25 + 2.5 * j / 16;
      pts.push(A(p.clone().addScaledVector(belly, Math.cos(a) * r).add(V(0, 0, Math.sin(a) * r)).addScaledVector(tg, Math.abs(Math.sin(a)) * 0.07)));
    }
    S.chain(pts, 0.017, { sub: true, k: 0.01 });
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

// Bụng: đỉnh da nằm ở nửa dưới so với trục cổ (cổ) hoặc mặt quay xuống (hàm dưới) đổi sang mat belly
function markBelly(m, part) {
  const P = m.position, N = m.normal, M = m.mat;
  const pts = part === 'neck' ? NECK.getSpacedPoints(240) : null;
  const q = V(), d = V();
  for (let i = 0; i < M.length; i++) {
    if (M[i] !== MAT.skin) continue;
    q.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    let s;
    if (pts) {
      let bi = 0, bd = 1e9;
      for (let j = 0; j < pts.length; j++) { const dd = pts[j].distanceToSquared(q); if (dd < bd) { bd = dd; bi = j; } }
      const t = bi / (pts.length - 1);
      if (Math.sqrt(bd) > neckR(t) * 1.25) continue;
      s = d.subVectors(q, pts[bi]).normalize().dot(backOf(NECK.getTangentAt(t)).negate());
    } else s = -N[i * 3 + 1];
    if (s > 0.55) M[i] = MAT.belly;
  }
  return m;
}

// Tạc một phần, trả về mảng số (position, normal, color = AO, mat = số hiệu chất liệu, index)
export function buildPart(part, cell) {
  if (part === 'head') return carveHead().build(cell).mesh();
  if (part === 'jaw') return markBelly(carveJaw().build(cell).mesh(), 'jaw');
  if (part === 'tail') return carveTail().build(cell * 1.2).mesh();
  return markBelly(carveNeck().build(cell * 1.4).mesh(), 'neck');
}
