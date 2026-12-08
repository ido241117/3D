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

// ---------- Phòng thờ ----------
// Bàn thờ áp tường trên (z = 3,5), cùng trục với khung chữ U, bàn trà và sofa (x ≈ 2,3). Vào từ hành lang mở rộng ở cạnh phải.
const THO_X = 2.3;
function textTex(lines, o = {}) {                                    // bảng chữ vàng trên nền đỏ (hoành phi, câu đối)
  return KIT.canvasTex((g, w, h) => {
    g.fillStyle = '#6e140d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9ad48'; g.lineWidth = Math.min(w, h) * 0.05; g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
    g.fillStyle = '#e6bd5a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${o.size || 90}px Georgia, serif`;
    lines.forEach((t, i) => g.fillText(t, w / 2, (h * (i + 0.5)) / lines.length));
  }, o.w || 1024, o.h || 256);
}
export function furnishTho(S) {
  const X = THO_X, Z = 3.55;                                         // mặt tường trên
  const red = M(0x5c1a10, { roughness: 0.38 }), gold = M(0xd4a63a, { metalness: 1, roughness: 0.28 });
  const ceramic = M(0xf1ead8, { roughness: 0.2 });
  // vách ốp gỗ sau bàn thờ, hoành phi, đôi câu đối
  box(2.4, 2.8, 0.04, red, X, 0, Z + 0.02, S.scene);
  for (const dx of [-1.2, 1.2]) box(0.04, 2.8, 0.06, gold, X + dx, 0, Z + 0.03, S.scene);
  box(2.44, 0.04, 0.06, gold, X, 2.8, Z + 0.03, S.scene);
  const face = (tex) => [red, red, red, red, M(0xffffff, { map: tex, roughness: 0.45 }), red];
  box(1.5, 0.42, 0.04, face(textTex(['ĐỨC LƯU QUANG'])), X, 2.2, Z + 0.06, S.scene);
  for (const [dx, t] of [[-1.0, 'PHÚC'], [1.0, 'ĐỨC']]) box(0.22, 1.5, 0.03, face(textTex([t], { w: 128, h: 896, size: 46 })), X + dx, 0.55, Z + 0.055, S.scene);
  // tủ thờ 1,75 × 0,61 × 1,27 m
  const g = KIT.group(S.scene, X, 0, Z + 0.04 + 0.305);
  box(1.7, 0.1, 0.56, mat.dark, 0, 0, 0, g);                         // chân tủ
  box(1.75, 1.07, 0.61, red, 0, 0.1, 0, g);
  box(1.87, 0.08, 0.69, red, 0, 1.19, 0, g);                         // mặt tủ đua ra
  for (const dx of [-0.9, 0.9]) box(0.07, 0.05, 0.69, red, dx, 1.27, 0, g);   // hai đầu vểnh
  box(1.89, 0.012, 0.71, gold, 0, 1.18, 0, g);
  for (const dx of [-0.44, 0.44]) {                                  // hai cánh tủ có viền vàng, ngăn kéo phía trên
    box(0.78, 0.6, 0.012, gold, dx, 0.2, 0.306, g);
    box(0.74, 0.56, 0.014, red, dx, 0.22, 0.307, g);
    box(0.78, 0.2, 0.012, gold, dx, 0.88, 0.306, g);
    box(0.74, 0.16, 0.014, red, dx, 0.9, 0.307, g);
    box(0.08, 0.02, 0.02, gold, dx, 0.97, 0.32, g);
    box(0.02, 0.1, 0.02, gold, dx - Math.sign(dx) * 0.33, 0.45, 0.32, g);
  }
  // đồ thờ trên mặt tủ (y = 1,27); +z cục bộ là phía trước
  const Y = 1.27;
  box(1.1, 0.12, 0.24, red, 0, Y, -0.17, g); box(0.7, 0.12, 0.18, red, 0, Y + 0.12, -0.2, g);   // kỷ hai tầng
  for (const dx of [-0.18, 0.18]) {                                  // ảnh thờ
    box(0.2, 0.26, 0.025, gold, dx, Y + 0.24, -0.22, g);
    box(0.16, 0.2, 0.01, M(0x8a8173, { roughness: 0.6 }), dx, Y + 0.27, -0.205, g);
  }
  cyl(0.11, 0.085, 0.13, ceramic, 0, Y, 0.06, g, 32);               // bát hương
  cyl(0.112, 0.112, 0.02, M(0x2f4d8a, { roughness: 0.3 }), 0, Y + 0.07, 0.06, g, 32);
  cyl(0.1, 0.1, 0.005, M(0x9a9286, { roughness: 1 }), 0, Y + 0.125, 0.06, g, 24);              // tro
  const ember = M(0xff6a2a, { emissive: 0xff4a10, emissiveIntensity: 0.6 });
  S.glow.push({ m: ember, on: 2.5, off: 0.6 });
  for (const dx of [-0.03, 0, 0.03]) {
    const st = cyl(0.002, 0.002, 0.24, M(0xb2342a), dx, Y + 0.13, 0.06, g, 6); st.rotation.z = dx * 3;
    const tip = new T.Mesh(new T.SphereGeometry(0.004, 8, 6), ember); tip.position.set(dx - dx * 0.7, Y + 0.37, 0.06); g.add(tip);
  }
  for (const s of [-1, 1]) {
    // đèn thờ
    cyl(0.05, 0.06, 0.03, gold, s * 0.55, Y, 0.05, g, 24);
    cyl(0.012, 0.012, 0.16, gold, s * 0.55, Y + 0.03, 0.05, g, 12);
    const fl = M(0xffd29a, { emissive: 0xff8a3a, emissiveIntensity: 0.8, roughness: 0.4 });
    S.glow.push({ m: fl, on: 2.6, off: 0.8 });
    const b = new T.Mesh(new T.SphereGeometry(0.045, 20, 14), fl); b.scale.y = 1.4; b.position.set(s * 0.55, Y + 0.24, 0.05); g.add(b);
    // lọ hoa
    KIT.vase(S, g, s * 0.74, Y, -0.08);
    for (let i = 0; i < 5; i++) {
      const f = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), M(i % 2 ? 0xe9b52c : 0xc8281e, { roughness: 0.8 }));
      f.position.set(s * 0.74 + Math.cos(i * 1.3) * 0.06, Y + 0.52 + (i % 3) * 0.04, -0.08 + Math.sin(i * 1.3) * 0.05); g.add(f);
    }
  }
  // mâm ngũ quả, chén nước
  cyl(0.16, 0.12, 0.05, gold, -0.28, Y, 0.12, g, 32);
  const fruit = [0xe0a21c, 0x7aa53b, 0xc8402a, 0xe8d36a, 0x9c2a3a];
  fruit.forEach((c, i) => {
    const f = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), M(c, { roughness: 0.5 }));
    f.position.set(-0.28 + (i < 4 ? Math.cos(i * 1.57) * 0.07 : 0), Y + 0.1 + (i < 4 ? 0 : 0.07), 0.12 + (i < 4 ? Math.sin(i * 1.57) * 0.07 : 0)); g.add(f);
  });
  for (const dx of [0.2, 0.28, 0.36]) cyl(0.022, 0.016, 0.04, ceramic, dx, Y, 0.18, g, 16);
  // tấm chắn khói trên trần
  box(1.5, 0.03, 0.75, red, X, S.H - 0.2, Z + 0.42, S.ceiling);
  box(1.54, 0.01, 0.79, gold, X, S.H - 0.21, Z + 0.42, S.ceiling);
  for (const dx of [-0.65, 0.65]) for (const dz of [0.1, 0.72]) cyl(0.01, 0.01, 0.17, gold, X + dx, S.H - 0.17, Z + dz, S.ceiling, 8);
  if (!S.lite) { const l = new T.PointLight(0xffa060, 0, 3.5, 2); l.position.set(X, 1.85, Z + 0.5); S.scene.add(l); S.lamps.push({ light: l, on: 1.2 }); }
  KIT.rug(S, { x: X, z: 4.42, w: 1.6, d: 0.6, colors: ['#a3342a', '#5c1a10', '#d4a63a'] });   // chiếu lễ trước bàn thờ

  // bộ ghế theo nét vẽ: khung chữ U (thảm viền) x 0,8 → 3,8, z 4,9 → 6,9
  KIT.rug(S, { x: X, z: 5.9, w: 3.0, d: 2.0, colors: ['#c9b48a', '#8b2e22', '#a8794f'] });
  KIT.rbox(1.2, 0.42, 0.7, 0.02, mat.woodD, 2.31, 0, 6.03, S.scene);                            // bàn trà
  KIT.armchair(S, { x: 2.32, z: 7.23, rot: Math.PI, w: 2.15, d: 0.78, fab: KIT.fab('#d9d2c5', 91) });   // sofa 3 chỗ
  KIT.armchair(S, { x: 0.73, z: 6.3, rot: (3 * Math.PI) / 4, fab: KIT.fab('#d9d2c5', 92) });     // ghế bành quay chéo về bàn thờ
  KIT.armchair(S, { x: 3.92, z: 6.3, rot: (-3 * Math.PI) / 4, fab: KIT.fab('#d9d2c5', 93) });
  for (const x of [0.87, 3.75]) { cyl(0.2, 0.2, 0.55, mat.woodD, x, 0, 7.29, S.scene); KIT.tableLamp(S, S.scene, x, 0.55, 7.29); }
  KIT.plant(S, { x: 0.4, z: 7.55, s: 1.1, seed: 24 });
  KIT.ceilingLight(S, X, 5.9);
}

// ---------- Cầu thang chữ U 21 bậc ----------
const FLOOR_BELOW = -4.6, N = 21;   // một vế duy nhất: tầng 1 (±0,000) → tầng 2 (+4,600), không có tầng 3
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

// Thang một vế từ tầng 1 lên: bậc 1 ở góc dưới-phải (sàn tầng 1), bậc 20 ở góc dưới-trái, bậc 21 là sàn hành lang tầng 2.
// Phía trên thang là trần tầng 2 (không có vế lên tầng 3). Trả về group của vế thang.
export function stairs(S, o = {}) {
  const tread = M(0xffffff, { map: mat.woodM.map, roughness: 0.45 });
  const rise = -FLOOR_BELOW / N;
  const flight = new T.Group(); S.scene.add(flight);
  for (let n = 1; n < N; n++) {
    const top = FLOOR_BELOW + n * rise;
    KIT.prism(S, TREADS[n], top - 0.03, 0.03, tread, flight);
    const bottom = n <= 4 ? FLOOR_BELOW : top - 0.25;              // 4 bậc đầu đặc tới sàn, còn lại là bản thang dày 0,25
    KIT.prism(S, TREADS[n], bottom, top - 0.03 - bottom, mat.concrete, flight);
  }
  // tay vịn gỗ theo mép trong (phía giếng thang), con tiện nhôm mỗi bậc
  const pts = [];
  for (let n = 1; n < N; n++) {
    if (n === 5 || n === 15) continue;                             // góc rẽ quạt: 1 điểm ở giữa hai bậc
    let y = FLOOR_BELOW + n * rise;
    if (n === 6 || n === 16) y -= rise / 2;
    const [x, z] = INNER[n];
    pts.push(new T.Vector3(x, y + 0.9, z));
    box(0.025, 0.9, 0.025, mat.alu, x, y, z, flight);
  }
  pts.push(new T.Vector3(6.9, 0.95, 2.12));                         // nối vào lan can mép hành lang
  const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), pts.length * 12, 0.025, 10, false), mat.woodD);
  tube.castShadow = true; flight.add(tube);
  // lan can kính mép hành lang: chắn cả trên giếng thang lẫn trên vế đầu (x 8,95 → 9,95), chừa lối ra ở bậc 21
  KIT.railing(S, [[6.9, 2.12], [9.95, 2.12]]);
  if (o.pendant !== false) {                                        // đèn thả từ trần tầng 2 xuống giếng thang
    cyl(0.004, 0.004, S.H + 1.5, mat.dark, 7.92, -1.5, 1.6, S.scene, 6);
    const g = M(0xffffff, { emissive: 0xffe2b0, emissiveIntensity: 0 });
    const ball = new T.Mesh(new T.SphereGeometry(0.22, 32, 20), g);
    ball.position.set(7.92, -1.7, 1.6); S.scene.add(ball);
    S.glow.push({ m: g, on: 1.6 });
    const l = new T.PointLight(0xffd9a0, 0, 12, 2); l.position.set(7.92, -1.7, 1.6);
    S.scene.add(l); S.lamps.push({ light: l, on: 9 });
  }
  return flight;
}

// ---------- Hành lang mở rộng ra thông tầng ----------
// Dải gạch chéo trên bản vẽ (x 5 → 7,9, z 3,5 → 4,85): hành lang nhô ra trên thông tầng, đi thẳng từ đầu thang
// sang cạnh phải của phòng thờ. Mặc định sàn kính cường lực trên khung thép; trả về { glass, solid } để trang đổi qua lại.
export const EXT = { x: [5.05, 7.9], z: [3.6, 4.85] };
export function corridorExt(S) {
  const [x0, x1] = EXT.x, [z0, z1] = EXT.z, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // dải gạch dọc mép dầm (nối hành lang với dải kính) và ngạch vào phòng thờ: luôn có
  KIT.floor(S, { x: [4.95, x1], z: [3.45, z0], kind: 'stone', rough: 0.3, slab: false, ceiling: false });
  KIT.floor(S, { x: [4.95, x0], z: [z0, z1], kind: 'stone', rough: 0.3, slab: false, ceiling: false });
  box(x1 - 4.95, 0.3, 0.2, mat.slab, (4.95 + x1) / 2, -0.3, 3.5, S.scene);                 // dầm mép hành lang
  const glass = new T.Group(), solid = new T.Group(); S.scene.add(glass, solid);
  // kính: tấm kính dán dày 4 cm, khung thép viền + 2 dầm phụ chạy theo z
  const gm = new T.MeshPhysicalMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.32, roughness: 0.04, depthWrite: false });
  box(w, 0.04, d, gm, cx, -0.04, cz, glass).castShadow = false;
  const steel = M(0x4a4f55, { metalness: 0.5, roughness: 0.4 });
  for (const z of [z0 + 0.03, z1 - 0.03]) box(w, 0.18, 0.06, steel, cx, -0.22, z, glass);
  for (const x of [x0 + 0.03, x0 + w / 3, x0 + (2 * w) / 3, x1 - 0.03]) box(0.06, 0.18, d, steel, x, -0.22, cz, glass);
  for (const z of [z0, z1]) box(w, 0.015, 0.03, mat.alu, cx, -0.005, z, glass);           // nẹp viền mặt kính
  // gạch: cùng loại với hành lang, bản sàn bê tông bên dưới
  solid.add(KIT.floor(S, { x: [x0, x1], z: [z0, z1], kind: 'stone', rough: 0.3, slab: false, ceiling: false }));
  box(w, 0.3, d, mat.slab, cx, -0.3, cz, solid);
  solid.visible = false;
  // lan can kính quanh thông tầng: mép dải hành lang (z 4,85) và cạnh phòng thờ (x = 5)
  KIT.railing(S, [[5, 7.9], [5, z1], [7.9, z1]]);
  return { glass, solid };
}
export const STAIR = { FLOOR_BELOW };
