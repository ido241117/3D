/* Nội thất từng phòng, dùng chung cho trang phòng và trang mặt bằng tổng.
   Chỉ gồm đồ đạc, đèn, lan can, bậc thang. Tường và sàn mỗi trang tự khai (trang tổng khai tường cả tầng một lần). */
import * as T from 'three';
import KIT from './kit.js';

const { box, cyl, mat, M } = KIT;

// ---------- Phòng ngủ 3 ----------
export function furnishPN3(S) {
  KIT.bed(S, { x: 1.93, z: 0.1 + 1.08, w: 1.6, l: 2.0 });
  KIT.nightstand(S, { x: 0.8, z: 0.32 });
  KIT.nightstand(S, { x: 3.06, z: 0.32 });
  KIT.rug(S, { x: 1.93, z: 1.95, w: 2.4, d: 1.7 });
  KIT.art(S, { x: 1.93, y: 1.75, z: 0.1, w: 1.1, h: 0.7, seed: 4 });
  KIT.ac(S, { x: 1.9, z: 3.45, rot: Math.PI });
  KIT.switchPlate(S, { x: 3.77, z: 2.12, rot: -Math.PI / 2 });
  KIT.plant(S, { x: 0.38, z: 3.12, s: 1.1, seed: 8 });
  KIT.ceilingLight(S, 1.91, 1.78);
}

// ---------- WC chung ----------
export function furnishWC(S) {
  KIT.shower(S, {
    tray: [[3.87, 0.1], [4.9, 0.1], [4.9, 0.7], [4.39, 1.21], [3.87, 1.21]],
    glass: [[4.9, 0.19, 4.9, 0.7], [4.9, 0.7, 4.39, 1.21]],
    head: [4.12, 0.4],
    mixer: { x: 3.87, z: 0.78, rot: Math.PI / 2 },
  });
  KIT.toilet(S, { x: 3.87 + 0.335, z: 1.69, rot: Math.PI / 2 });
  KIT.vanity(S, { x: 5.45, z: 0.375, w: 0.68, d: 0.55, bx: -0.06 });
  KIT.towelBar(S, { x: 5.79, z: 1.25, rot: -Math.PI / 2, y: 1.3, w: 0.5 });
  KIT.exhaustFan(S, 4.4, 0.6);
  KIT.ceilingLight(S, 5.0, 1.35);
}

// ---------- Phòng ngủ 4 + ban công ----------
export function furnishPN4(S) {
  KIT.bed(S, { x: 12.46, z: 0.1 + 1.08, w: 1.6, l: 2.0, cover: KIT.fab('#e6e1d6', 71), accent: KIT.fab('#7c8f6a', 72) });
  KIT.nightstand(S, { x: 11.36, z: 0.32 });
  KIT.nightstand(S, { x: 13.56, z: 0.32 });
  KIT.wardrobe(S, { x: [13.05, 14.9], z: [3.55, 3.88], face: '-z', h: 2.4 });
  box(1.95, S.H - 2.4, 0.43, mat.wall, 13.975, 2.4, 3.715, S.scene);   // bít phần trên tủ tới trần
  KIT.rug(S, { x: 12.46, z: 1.95, w: 2.4, d: 1.7, colors: ['#ddd3c0', '#5f6f55', '#a3a58a'] });
  KIT.ac(S, { x: 11.5, z: 3.45, rot: Math.PI });
  KIT.switchPlate(S, { x: 10.05, z: 2.15, rot: Math.PI / 2 });
  KIT.plant(S, { x: 14.6, z: 0.42, s: 1.0, seed: 12 });
  KIT.ceilingLight(S, 12.5, 1.75);
}
export function balconyPN4(S) {
  KIT.floor(S, { x: [15.1, 16.15], z: [0.45, 3.45], kind: 'balcony', y: -0.03, rough: 0.5, slabBox: [15.1, 16.2, 0.4, 3.5], ceiling: false });
  KIT.railing(S, [[15.1, 0.45], [16.15, 0.45], [16.15, 3.45], [15.1, 3.45]], { y: -0.03 });
  KIT.plant(S, { x: 15.65, z: 0.85, s: 1.15, seed: 13 });
  KIT.plant(S, { x: 15.65, z: 1.6, s: 0.9, seed: 14 });
}

// ---------- Phòng ngủ 5 + WC master + khu thay đồ ----------
export function furnishPN5(S) {
  KIT.bed(S, { x: 11.43, z: 3.55 + 1.08, w: 1.6, l: 2.0, cover: KIT.fab('#efe9df', 81), accent: KIT.fab('#a2655a', 82), headFab: KIT.fab('#8d8478', 83) });
  KIT.nightstand(S, { x: 10.38, z: 3.77 });
  KIT.nightstand(S, { x: 12.5, z: 3.77 });
  KIT.armchair(S, { x: 8.54, z: 7.55, rot: Math.PI, w: 0.66, d: 0.66 });
  KIT.armchair(S, { x: 9.22, z: 7.55, rot: Math.PI, w: 0.66, d: 0.66 });
  KIT.tvUnit(S, { x: [10.05, 12.85], z: [7.42, 7.9], face: '-z', tvX: -0.3 });
  // khu thay đồ
  KIT.wardrobe(S, { x: [13.0, 14.6], z: [7.42, 7.9], face: '-z', h: 2.4 });
  box(0.25, S.H, 0.25, mat.wall, 14.775, 0, 7.53, S.scene);         // hộp kỹ thuật
  KIT.pouf(S, { x: 14.45, z: 7.0, r: 0.25 });
  // WC master
  KIT.bathtub(S, { x: [13.0, 14.9], z: [3.98, 5.15], faucet: 'x0' });
  KIT.vanity(S, { x: 13.0 + 0.21, z: 5.73, rot: Math.PI / 2, w: 0.6, d: 0.42 });
  KIT.toilet(S, { x: 14.9 - 0.335, z: 5.83, rot: -Math.PI / 2 });
  KIT.towelBar(S, { x: 14.9, z: 5.3, rot: -Math.PI / 2, y: 1.35, w: 0.5 });
  KIT.exhaustFan(S, 14.0, 5.6);
  // thêm cho đủ
  KIT.art(S, { x: 11.43, y: 1.8, z: 3.55, w: 1.2, h: 0.75, seed: 9 });
  KIT.rug(S, { x: 11.43, z: 5.35, w: 2.4, d: 1.8, colors: ['#e2d6c6', '#8a4e45', '#b48c78'] });
  KIT.ac(S, { x: 8.1, z: 5.5, rot: Math.PI / 2 });
  KIT.switchPlate(S, { x: 9.65, z: 3.55, rot: 0 });
  KIT.plant(S, { x: 9.75, z: 7.6, s: 1.05, seed: 15 });
  KIT.ceilingLight(S, 11.45, 5.9);
  KIT.ceilingLight(S, 13.95, 5.0);
}

// ---------- Phòng thờ (TẠM – chờ người dùng trả lời về lối vào và bàn thờ) ----------
export function furnishThoTam(S) {
  const red = M(0x7a1a12, { roughness: 0.35 }), gold = M(0xd4a63a, { metalness: 1, roughness: 0.3 });
  const g = KIT.group(S.scene, 2.3, 0, 3.87);                       // tủ thờ áp tường trên
  box(2.2, 0.9, 0.6, red, 0, 0, 0, g);
  box(2.22, 0.04, 0.62, gold, 0, 0.9, 0, g);
  box(1.4, 0.5, 0.4, red, 0, 0.94, -0.08, g);
  box(1.42, 0.03, 0.42, gold, 0, 1.44, -0.08, g);
  cyl(0.12, 0.09, 0.14, gold, 0, 1.47, 0, g);                         // bát hương
  for (const dx of [-0.55, 0.55]) { cyl(0.03, 0.05, 0.12, gold, dx, 1.47, 0, g); }
  box(0.45, 0.55, 0.03, mat.woodD, -0.3, 1.6, -0.25, g); box(0.45, 0.55, 0.03, mat.woodD, 0.3, 1.6, -0.25, g);
  KIT.rug(S, { x: 2.3, z: 5.9, w: 3.0, d: 2.0, colors: ['#c9b48a', '#8b2e22', '#a8794f'] });
  KIT.armchair(S, { x: 2.3, z: 7.3, rot: Math.PI, w: 2.0, d: 0.85, fab: KIT.fab('#d9d2c5', 91) });   // sofa 3 chỗ
  KIT.armchair(S, { x: 0.85, z: 5.9, rot: Math.PI / 2, fab: KIT.fab('#d9d2c5', 92) });
  KIT.armchair(S, { x: 3.75, z: 5.9, rot: -Math.PI / 2, fab: KIT.fab('#d9d2c5', 93) });
  KIT.rbox(1.1, 0.42, 0.65, 0.02, mat.woodD, 2.3, 0, 5.95, S.scene);   // bàn trà
  for (const x of [0.95, 3.65]) { cyl(0.22, 0.22, 0.55, mat.woodD, x, 0, 7.4, S.scene); KIT.tableLamp(S, S.scene, x, 0.55, 7.4); }
  KIT.ceilingLight(S, 2.5, 5.75);
}

// ---------- Cầu thang chữ U 21 bậc ----------
const FLOOR_BELOW = -4.6, UP = 3.5, N = 21;
const XR = [8.95, 9.95], XL = [5.89, 6.9], ZT = [0.1, 1.11];
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const TREADS = [
  null,
  rect(...XR, 1.86, 2.12), rect(...XR, 1.62, 1.86), rect(...XR, 1.37, 1.62), rect(...XR, 1.11, 1.37),   // 1–4
  [[8.95, 1.11], [9.95, 1.11], [9.95, 0.1]],                                                          // 5 rẽ quạt
  [[8.95, 1.11], [9.95, 0.1], [8.95, 0.1]],                                                           // 6 rẽ quạt
  ...[[8.71, 8.95], [8.45, 8.71], [8.18, 8.45], [7.93, 8.18], [7.7, 7.93], [7.42, 7.7], [7.16, 7.42], [6.9, 7.16]]
    .map(([a, b]) => rect(a, b, ...ZT)),                                                               // 7–14
  [[6.9, 1.11], [6.9, 0.1], [5.89, 0.1]],                                                             // 15 rẽ quạt
  [[6.9, 1.11], [5.89, 0.1], [5.89, 1.11]],                                                           // 16 rẽ quạt
  rect(...XL, 1.11, 1.37), rect(...XL, 1.37, 1.62), rect(...XL, 1.62, 1.86), rect(...XL, 1.86, 2.12),  // 17–20
];
const INNER = [null,
  [8.95, 1.99], [8.95, 1.74], [8.95, 1.49], [8.95, 1.24], [8.95, 1.11], [8.95, 1.11],
  [8.83, 1.11], [8.58, 1.11], [8.31, 1.11], [8.05, 1.11], [7.81, 1.11], [7.56, 1.11], [7.29, 1.11], [7.03, 1.11],
  [6.9, 1.11], [6.9, 1.11], [6.9, 1.24], [6.9, 1.49], [6.9, 1.74], [6.9, 1.99],
];

// Trả về { lower, upCut, upFull }: vế dưới, vế lên tới nét cắt, vế lên đủ (ẩn sẵn)
export function stairs(S, o = {}) {
  const tread = M(0xffffff, { map: mat.woodM.map, roughness: 0.45 });
  function flight(base, rise, upto, parent) {
    for (let n = 1; n <= upto; n++) {
      const top = base + n * rise;
      KIT.prism(S, TREADS[n], top - 0.03, 0.03, tread, parent);
      const bottom = base === FLOOR_BELOW && n <= 4 ? FLOOR_BELOW : top - 0.25;   // 4 bậc đầu vế dưới đặc tới sàn
      KIT.prism(S, TREADS[n], bottom, top - 0.03 - bottom, mat.concrete, parent);
    }
    const pts = [];
    for (let n = 1; n <= upto; n++) {
      let y = base + n * rise;
      if (n === 5 || n === 15) continue;                       // góc rẽ quạt: 1 điểm ở giữa hai bậc
      if (n === 6 || n === 16) y -= rise / 2;
      const [x, z] = INNER[n];
      pts.push(new T.Vector3(x, y + 0.9, z));
      box(0.025, 0.9, 0.025, mat.alu, x, y, z, parent);
    }
    if (pts.length > 1) {
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), pts.length * 12, 0.025, 10, false), mat.woodD);
      tube.castShadow = true; parent.add(tube);
    }
  }
  const lower = new T.Group(), upCut = new T.Group(), upFull = new T.Group();
  S.scene.add(lower, upCut, upFull);
  flight(FLOOR_BELOW, -FLOOR_BELOW / N, 20, lower);
  flight(0, UP / N, 11, upCut);
  flight(0, UP / N, 20, upFull);
  upFull.visible = false;
  KIT.railing(S, [[6.9, 2.12], [8.95, 2.12]]);                       // lan can mép hành lang trên giếng thang
  if (o.pendant !== false) {                                          // đèn thả xuyên giếng thang
    cyl(0.004, 0.004, S.H + 1.5, mat.dark, 7.92, -1.5, 1.6, S.scene, 6);
    const g = M(0xffffff, { emissive: 0xffe2b0, emissiveIntensity: 0 });
    const ball = new T.Mesh(new T.SphereGeometry(0.22, 32, 20), g);
    ball.position.set(7.92, -1.7, 1.6); S.scene.add(ball);
    S.glow.push({ m: g, on: 1.6 });
    const l = new T.PointLight(0xffd9a0, 0, 12, 2); l.position.set(7.92, -1.7, 1.6);
    S.scene.add(l); S.lamps.push({ light: l, on: 9 });
  }
  return { lower, upCut, upFull };
}
export const STAIR = { FLOOR_BELOW };
