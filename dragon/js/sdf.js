// Tạc khối bằng trường khoảng cách (SDF) rồi lấy mặt bằng Surface Nets.
// Không phụ thuộc three.js: trả về mảng số để trang tự dựng BufferGeometry.

const FAR = 0.6;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function smin(a, b, k) {
  if (k <= 0) return a < b ? a : b;
  const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
}

// ---------- Các hàm khoảng cách cơ bản ----------
export function ellipsoid(cx, cy, cz, rx, ry, rz) {
  return (x, y, z) => {
    const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
    const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rx, py / ry, pz / rz);
    return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
  };
}
// Khoảng cách có dấu tới đa giác 2D (Inigo Quilez)
export function polyDist(px, py, P) {
  let d = (px - P[0][0]) ** 2 + (py - P[0][1]) ** 2, s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i, i++) {
    const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = px - P[i][0], wy = py - P[i][1];
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    const bx = wx - ex * t, by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
    const c1 = py >= P[i][1], c2 = py < P[j][1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}
// Bản dẹt hình đa giác, mặt cắt hình thấu kính: mỏng ở mép, dày dần vào trong
export function lens(P, t0, t1, tc) {
  return (x, y, z) => {
    const d2 = polyDist(x, y, P);
    const half = t0 + t1 * clamp(-d2, 0, tc);
    return smin(-d2, -(Math.abs(z) - half) * 1.0, 0.02) * -1;
  };
}
export function roundBox(hx, hy, hz, r) {
  return (x, y, z) => {
    const qx = Math.abs(x) - hx + r, qy = Math.abs(y) - hy + r, qz = Math.abs(z) - hz + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}
// Bọc hàm khoảng cách theo ma trận nghịch đảo (mảng 16 phần tử kiểu three.js, cột trước)
export function local(e, f) {
  return (x, y, z) => f(e[0] * x + e[4] * y + e[8] * z + e[12],
                        e[1] * x + e[5] * y + e[9] * z + e[13],
                        e[2] * x + e[6] * y + e[10] * z + e[14]);
}

// ---------- Bộ tạc ----------
// Chất liệu: mỗi thao tác mang số hiệu mat (S.mat lúc thêm). Khối đắp nào trội ở ô nào thì ô đó mang mat của nó;
// khối khoét chỉ đổi mat khi có S.cut (vd. lòng miệng), còn rãnh trang trí giữ mat của bề mặt.
export const MAT = { skin: 0, crest: 1, horn: 2, tooth: 3, eye: 4, iris: 5, pupil: 6, mouth: 7, belly: 8, scale: 9 };
export class Sculpt {
  constructor() { this.ops = []; this.mat = MAT.skin; this.cut = -1; }
  // bb = [x0, y0, z0, x1, y1, z1]; k = độ hoà mềm; mirror = nhân đôi đối xứng qua mặt z = 0
  add(dist, bb, k = 0, mirror = false) { this.ops.push({ dist, bb, k, sub: false, mirror, mat: this.mat }); return this; }
  sub(dist, bb, k = 0, mirror = false) { this.ops.push({ dist, bb, k, sub: true, mirror, mat: this.cut }); return this; }
  // Chuỗi nón tròn nối các điểm; rad là số, mảng hoặc hàm r(t)
  chain(pts, rad, { k = 0, sub = false, mirror = false, track = false } = {}) {
    const n = pts.length;
    const rads = pts.map((_, i) => typeof rad === 'function' ? rad(i / (n - 1)) : Array.isArray(rad) ? rad[i] : rad);
    const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    pts.forEach((p, i) => { for (let a = 0; a < 3; a++) { bb[a] = Math.min(bb[a], p[a] - rads[i]); bb[a + 3] = Math.max(bb[a + 3], p[a] + rads[i]); } });
    this.ops.push({ pts, rads, bb, k, sub, mirror, track, mat: sub ? this.cut : this.mat });
    return this;
  }
  // Đắp nổi bề mặt: f -= fn(x, y, z, t) trong dải |f| < band quanh mặt; t = tham số dọc chain có track gần nhất
  displace(fn, bb, band = 0.12) { this.ops.push({ disp: fn, bb, band, k: 0 }); return this; }

  build(cell, pad = 0.12) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const o of this.ops) {
      if (o.sub) continue;
      for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a], o.bb[a]); hi[a] = Math.max(hi[a], o.bb[a + 3]);
        if (o.mirror && a === 2) { lo[2] = Math.min(lo[2], -o.bb[5]); hi[2] = Math.max(hi[2], -o.bb[2]); }
      }
    }
    const G = new Grid(lo.map(v => v - pad), hi.map(v => v + pad), cell);
    for (const o of this.ops) {
      G.run(o, 1);
      if (o.mirror) G.run(o, -1);
    }
    return G;
  }
}

export class Grid {
  constructor(lo, hi, cell) {
    this.cell = cell; this.lo = lo;
    this.nx = Math.ceil((hi[0] - lo[0]) / cell) + 1;
    this.ny = Math.ceil((hi[1] - lo[1]) / cell) + 1;
    this.nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
    this.f = new Float32Array(this.nx * this.ny * this.nz).fill(FAR);
    this.m = new Uint8Array(this.f.length);
  }
  range(bb, m) {
    const { lo, cell, nx, ny, nz } = this;
    const r = (v, a, n, up) => clamp((up ? Math.ceil : Math.floor)((v - lo[a]) / cell), 0, n - 1);
    return [r(bb[0] - m, 0, nx), r(bb[1] - m, 1, ny), r(bb[2] - m, 2, nz),
            r(bb[3] + m, 0, nx, 1), r(bb[4] + m, 1, ny, 1), r(bb[5] + m, 2, nz, 1)];
  }
  run(o, zs) {
    const { lo, cell, nx, ny, f } = this, m = o.k + 2 * cell;
    if (o.disp) {
      const [i0, j0, k0, i1, j1, k1] = this.range(o.bb, cell), T = this.T;
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const idx = i + nx * (j + ny * k);
        if (f[idx] > -o.band && f[idx] < o.band) f[idx] -= o.disp(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell, T ? T[idx] : 0);
      }
      return;
    }
    const bb = zs > 0 ? o.bb : [o.bb[0], o.bb[1], -o.bb[5], o.bb[3], o.bb[4], -o.bb[2]];
    const [i0, j0, k0, i1, j1, k1] = this.range(bb, m);
    let src;   // hàm lấy khoảng cách tại ô (chain dùng mảng tạm)
    if (o.pts) {
      const pts = zs > 0 ? o.pts : o.pts.map(p => [p[0], p[1], -p[2]]);
      const tmp = this.tmp ||= new Float32Array(f.length);
      const tt = o.track ? (this.tt ||= new Float32Array(f.length)) : null;
      if (tt) this.T ||= new Float32Array(f.length);
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) tmp.fill(FAR, i0 + nx * (j + ny * k), i1 + 1 + nx * (j + ny * k));
      for (let s = 0; s < pts.length - 1; s++) {
        const a = pts[s], b = pts[s + 1], ra = o.rads[s], rb = o.rads[s + 1], R = Math.max(ra, rb);
        const sb = this.range([Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.min(a[2], b[2]) - R,
                               Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, Math.max(a[2], b[2]) + R], m);
        const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bl = bx * bx + by * by + bz * bz || 1e-9;
        for (let k = sb[2]; k <= sb[5]; k++) {
          const z = lo[2] + k * cell, pz = z - a[2];
          for (let j = sb[1]; j <= sb[4]; j++) {
            const y = lo[1] + j * cell, py = y - a[1], row = nx * (j + ny * k);
            for (let i = sb[0]; i <= sb[3]; i++) {
              const px = lo[0] + i * cell - a[0];
              const h = clamp((px * bx + py * by + pz * bz) / bl, 0, 1);
              const d = Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
              if (d < tmp[row + i]) { tmp[row + i] = d; if (tt) tt[row + i] = (s + h) / (pts.length - 1); }
            }
          }
        }
      }
      src = (idx) => tmp[idx];
    }
    const dist = o.dist;
    for (let k = k0; k <= k1; k++) {
      const z = (lo[2] + k * cell) * zs;
      for (let j = j0; j <= j1; j++) {
        const y = lo[1] + j * cell, row = nx * (j + ny * k);
        for (let i = i0; i <= i1; i++) {
          const idx = row + i;
          const d = src ? src(idx) : dist(lo[0] + i * cell, y, z);
          if (o.sub ? (o.mat >= 0 && -d > f[idx]) : d < f[idx]) this.m[idx] = o.mat;
          if (o.track) this.T[idx] = this.tt[idx];
          f[idx] = o.sub ? -smin(-f[idx], d, o.k) : smin(f[idx], d, o.k);
        }
      }
    }
  }
  // Nội suy ba chiều
  sample(x, y, z) {
    const { lo, cell, nx, ny, nz, f } = this;
    const gx = clamp((x - lo[0]) / cell, 0, nx - 1.001), gy = clamp((y - lo[1]) / cell, 0, ny - 1.001), gz = clamp((z - lo[2]) / cell, 0, nz - 1.001);
    const i = gx | 0, j = gy | 0, k = gz | 0, u = gx - i, v = gy - j, w = gz - k;
    const a = i + nx * (j + ny * k), sy = nx, sz = nx * ny;
    const c00 = f[a] + (f[a + 1] - f[a]) * u, c10 = f[a + sy] + (f[a + sy + 1] - f[a + sy]) * u;
    const c01 = f[a + sz] + (f[a + sz + 1] - f[a + sz]) * u, c11 = f[a + sy + sz] + (f[a + sy + sz + 1] - f[a + sy + sz]) * u;
    const c0 = c00 + (c10 - c00) * v, c1 = c01 + (c11 - c01) * v;
    return c0 + (c1 - c0) * w;
  }

  // Surface Nets: mỗi ô cắt mặt có một đỉnh, mỗi cạnh cắt mặt sinh một tứ giác
  mesh() {
    const { lo, cell, nx, ny, nz, f, m } = this;
    const cx = nx - 1, cy = ny - 1, cz = nz - 1;
    const vid = new Int32Array(cx * cy * cz).fill(-1);
    const pos = [], idx = [], mat = [];
    const off = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
    const v = new Float32Array(8);
    const EDGES = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const c = a | (1 << b); if (c !== a) EDGES.push([a, c, b]); }
    for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
      const base = i + nx * (j + ny * k);
      let mask = 0, mc = 0, best = -1e9;
      for (let c = 0; c < 8; c++) {
        v[c] = f[base + off[c]];
        if (v[c] < 0) { mask |= 1 << c; if (v[c] > best) { best = v[c]; mc = m[base + off[c]]; } }   // góc trong gần mặt nhất
      }
      if (mask === 0 || mask === 255) continue;
      mat.push(mc);
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b, ax] of EDGES) {
        if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
        const t = v[a] / (v[a] - v[b]);
        let px = a & 1, py = (a >> 1) & 1, pz = (a >> 2) & 1;
        if (ax === 0) px += t; else if (ax === 1) py += t; else pz += t;
        sx += px; sy += py; sz += pz; n++;
      }
      vid[i + cx * (j + cy * k)] = pos.length / 3;
      pos.push(lo[0] + (i + sx / n) * cell, lo[1] + (j + sy / n) * cell, lo[2] + (k + sz / n) * cell);
    }
    const C = (i, j, k) => vid[i + cx * (j + cy * k)];
    const quad = (a, b, c, d, flip) => { if (flip) idx.push(a, d, c, a, c, b); else idx.push(a, b, c, a, c, d); };
    for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
      if (C(i, j, k) < 0) continue;
      const p = i + nx * (j + ny * k), in0 = f[p] < 0;
      if (j > 0 && k > 0 && in0 !== (f[p + 1] < 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), !in0);
      if (i > 0 && k > 0 && in0 !== (f[p + nx] < 0)) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), !in0);
      if (i > 0 && j > 0 && in0 !== (f[p + nx * ny] < 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), !in0);
    }
    // Pháp tuyến từ gradient, AO từ khoảng cách dọc pháp tuyến (hốc sâu thì tối)
    const nv = pos.length / 3, nor = new Float32Array(nv * 3), ao = new Float32Array(nv * 3), h = cell;
    const STEPS = [[0.03, 0.4], [0.07, 0.3], [0.15, 0.2], [0.3, 0.1]];
    for (let q = 0; q < nv; q++) {
      const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      let gx = this.sample(x + h, y, z) - this.sample(x - h, y, z);
      let gy = this.sample(x, y + h, z) - this.sample(x, y - h, z);
      let gz = this.sample(x, y, z + h) - this.sample(x, y, z - h);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      nor[q * 3] = gx; nor[q * 3 + 1] = gy; nor[q * 3 + 2] = gz;
      let occ = 0;
      for (const [s, w] of STEPS) occ += w * clamp((s - this.sample(x + gx * s, y + gy * s, z + gz * s)) / s, 0, 1);
      const a = clamp(1 - 1.1 * occ, 0.3, 1);
      ao[q * 3] = a;   // kênh 0: AO; kênh 1: độ ngả màu (carve.js tự đặt), kênh 2 bỏ trống
    }
    return { position: new Float32Array(pos), normal: nor, color: ao, mat: new Uint8Array(mat), index: new Uint32Array(idx) };
  }
}
