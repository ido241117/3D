/* Chỉ chặn máy quá yếu (2–3 khung hình/giây) hoặc không chạy nổi WebGL, để người xem không gặp trang treo/trắng.
   1. Không tạo được WebGL, hoặc card đồ hoạ quá tải làm mất ngữ cảnh WebGL → hiện thông báo (blockPage).
   2. Đo FPS trong lúc gánh gấp đôi tải thật (mỗi khung hình vẽ thêm một lần).
      Dưới mốc → hạ chất lượng rồi đo lại → vẫn dưới → dừng hẳn, hiện hướng dẫn.
      Trình duyệt vẽ bằng CPU cũng đo như vậy, chỉ đổi lời giải thích khi bị chặn.
   Thử nghiệm: ?noperf bỏ qua kiểm tra, ?perfblock xem trước màn hình chặn. */

const MIN_FPS = 6;           // đo dưới tải gấp đôi → tương đương ≈ 12 fps khi xem thật
const WARMUP = 800, MEASURE = 2500;   // ms

export function perfGuard(renderer, scene, camera, opt = {}) {
  const q = new URLSearchParams(location.search);
  if (q.has('noperf')) return;
  const gpu = gpuName(renderer.getContext());
  if (q.has('perfblock')) { block(opt, { gpu, fps: 2 }); return; }      // xem trước màn hình chặn
  const software = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i.test(gpu);
  // card quá tải, trình duyệt huỷ ngữ cảnh WebGL (hay gặp trên điện thoại yếu)
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); block(opt, { gpu, lost: true }); });
  const badge = makeBadge();
  const stages = [null, opt.lowQuality];          // lần 1: chất lượng hiện tại; lần 2: sau khi hạ chất lượng
  let stage = 0;

  function measure() {
    let t0 = performance.now(), frames = 0, warm = true, last = 0;
    function onFrame(now) {
      if (document.hidden) { t0 = now; frames = 0; warm = true; requestAnimationFrame(onFrame); return; }   // tab ẩn: đo lại
      renderer.render(scene, camera);             // tải thêm: vẽ lại cả cảnh một lần nữa
      const dt = now - t0;
      if (warm) { if (dt > WARMUP) { warm = false; t0 = now; frames = 0; } requestAnimationFrame(onFrame); return; }
      frames++;
      if (now - last > 250) { last = now; badge.set(`Đang kiểm tra cấu hình… ${Math.round((frames * 1000) / Math.max(dt, 1))} fps`); }
      if (dt < MEASURE) { requestAnimationFrame(onFrame); return; }
      done((frames * 1000) / dt);
    }
    requestAnimationFrame(onFrame);
  }
  function done(fps) {
    if (fps >= MIN_FPS) { badge.remove(); return; }
    stage++;
    if (stage < stages.length && stages[stage]) {
      stages[stage]();
      badge.set('Máy hơi yếu, đang giảm chất lượng hình…');
      measure();
      return;
    }
    badge.remove();
    block(opt, { gpu, fps, software });
  }
  measure();
}

function gpuName(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  } catch (e) { return ''; }
}

// "ANGLE (Intel, Intel(R) UHD Graphics (0x00009A68) Direct3D11 vs_5_0 ps_5_0, D3D11)" → "Intel(R) UHD Graphics"
export function shortGpu(g) {
  const m = /ANGLE \([^,]*,\s*(.+?)(?:\s*\(0x[0-9a-f]+\)|\s+Direct3D|\s+OpenGL|,)/i.exec(g || '');
  return m ? m[1] : g || '';
}

function makeBadge() {
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:50;background:rgba(20,26,34,.82);color:#fff;'
    + 'font:12px/1.4 system-ui,sans-serif;padding:7px 12px;border-radius:8px;pointer-events:none';
  b.textContent = 'Đang kiểm tra cấu hình…'; b.className = 'perf-badge';
  document.body.appendChild(b);
  return { set: (t) => { b.textContent = t; }, remove: () => b.remove() };
}

// Không tạo được WebGL (gọi từ nơi tạo renderer)
export function blockPage(info) { block({}, info); }

let blocked = false;
function block(opt, info) {
  if (blocked) return; blocked = true;
  if (opt.stop) opt.stop();
  document.querySelectorAll('.perf-badge').forEach((b) => b.remove());
  for (const c of document.querySelectorAll('canvas, #hud, #walkhint')) c.style.display = 'none';
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'edge' : /Firefox\//.test(ua) ? 'firefox' : /Chrome\//.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other';
  const steps = {
    chrome: ['Mở <code>chrome://settings/system</code> (dán vào thanh địa chỉ).',
      'Bật <b>“Sử dụng tính năng tăng tốc đồ hoạ khi có”</b> (Use graphics acceleration when available).',
      'Bấm <b>Chạy lại</b> (Relaunch). Kiểm tra ở <code>chrome://gpu</code>: dòng WebGL phải là “Hardware accelerated”.'],
    edge: ['Mở <code>edge://settings/system</code> (dán vào thanh địa chỉ).',
      'Bật <b>“Sử dụng tăng tốc đồ hoạ khi khả dụng”</b> (Use graphics acceleration when available).',
      'Bấm <b>Khởi động lại</b>. Kiểm tra ở <code>edge://gpu</code>: dòng WebGL phải là “Hardware accelerated”.'],
    firefox: ['Mở <b>Cài đặt</b> → <b>Chung</b> → mục <b>Hiệu năng</b>.',
      'Bỏ chọn “Dùng cài đặt hiệu năng được đề xuất”, rồi chọn <b>“Dùng tăng tốc phần cứng khi có”</b>.',
      'Tắt hẳn Firefox rồi mở lại.'],
    safari: ['Safari luôn dùng GPU. Hãy đóng bớt tab/ứng dụng nặng, cắm sạc (tắt chế độ tiết kiệm pin) rồi tải lại trang.'],
    other: ['Mở phần cài đặt của trình duyệt, tìm mục <b>tăng tốc phần cứng / hardware acceleration</b> và bật lên.',
      'Khởi động lại trình duyệt. Nên dùng Chrome, Edge hoặc Firefox bản mới.'],
  }[browser];
  // card tích hợp (Intel UHD/Iris, AMD Radeon Graphics không số hiệu): máy có thể còn card rời chưa được dùng
  const integrated = !info.software && /intel|uhd|iris|radeon\(tm\) graphics|radeon graphics/i.test(info.gpu || '');
  const fpsTxt = info.fps != null ? ` Máy chỉ đạt khoảng <b>${Math.max(1, Math.round(info.fps * 2))} khung hình/giây</b>, chưa đủ để xem (cần ít nhất khoảng 12).` : '';
  const head = info.noWebgl ? 'Trình duyệt không khởi tạo được đồ hoạ 3D (WebGL): có thể đang tắt tăng tốc phần cứng, driver card đồ hoạ quá cũ, hoặc thiết bị không hỗ trợ.'
    : info.lost ? 'Card đồ hoạ bị quá tải nên trình duyệt đã dừng phần hình 3D.'
    : info.software ? 'Trình duyệt đang vẽ 3D bằng CPU, chưa dùng card đồ hoạ (GPU).' + fpsTxt
    : fpsTxt.trim();

  const st = document.createElement('style');
  st.textContent = `
  #perfBlock{position:fixed;inset:0;z-index:100;overflow:auto;background:#eef1f4;color:#1d2329;font:15px/1.6 system-ui,sans-serif;display:flex;align-items:flex-start;justify-content:center;padding:32px 16px;box-sizing:border-box}
  #perfBlock .card{max-width:620px;width:100%;background:#fff;border-radius:14px;padding:22px 24px;box-shadow:0 8px 30px rgba(0,0,0,.12)}
  #perfBlock h1{font-size:20px;margin:0 0 8px}
  #perfBlock h2{font-size:15px;margin:18px 0 4px}
  #perfBlock ol{margin:4px 0;padding-left:22px}
  #perfBlock code{background:#eef1f4;padding:1px 6px;border-radius:5px;font-size:13px;user-select:all}
  #perfBlock .muted{color:#5d6873;font-size:13px}
  #perfBlock button{margin-top:16px;background:#1f3b57;color:#fff;border:0;border-radius:8px;padding:9px 18px;font:600 14px system-ui;cursor:pointer}
  @media (prefers-color-scheme: dark){#perfBlock{background:#151920;color:#e6edf3}#perfBlock .card{background:#1e242c}#perfBlock code{background:#2a313a}#perfBlock .muted{color:#9aa4ad}}`;
  document.head.appendChild(st);

  const accel = `<h2>Bật tăng tốc phần cứng cho trình duyệt</h2>
    <ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;
  const dual = `<h2>Laptop có 2 card đồ hoạ: cho trình duyệt chạy card rời</h2>
    <ol><li>Windows: <b>Cài đặt</b> → <b>Hệ thống</b> → <b>Màn hình</b> → <b>Đồ hoạ</b> → chọn trình duyệt đang dùng
        (chưa có thì bấm <b>Duyệt</b> để thêm) → <b>Tuỳ chọn</b> → <b>Hiệu suất cao</b> → Lưu.</li>
      <li>Card NVIDIA: có thể làm thêm trong <b>NVIDIA Control Panel</b> → <b>Manage 3D settings</b> → <b>Program Settings</b>
        → chọn trình duyệt → <b>High-performance NVIDIA processor</b> → Apply.</li>
      <li>Tắt hẳn trình duyệt (kể cả chạy nền) rồi mở lại. Kiểm tra ở <code>chrome://gpu</code> hoặc <code>edge://gpu</code>:
        dòng GL_RENDERER phải có tên card rời.</li>
      <li>Cắm sạc và tắt chế độ tiết kiệm pin.</li></ol>`;
  const d = document.createElement('div'); d.id = 'perfBlock';
  d.innerHTML = `<div class="card">
    <h1>Chưa xem được mô hình 3D trên máy này</h1>
    <p>${head} Trang tạm dừng để bạn không phải xem hình giật.</p>
    ${integrated ? `<p><b>Trình duyệt đang dùng card đồ hoạ tích hợp</b> (${shortGpu(info.gpu).replace(/</g, '&lt;')}).
      Nếu máy có card rời (NVIDIA / AMD), hãy làm mục đầu tiên dưới đây trước.</p>` + dual + accel : accel + dual}
    <h2>Vẫn chưa được</h2>
    <ol><li>Cập nhật driver card đồ hoạ (Intel / AMD / NVIDIA) rồi khởi động lại máy.</li>
      <li>Đóng bớt tab và ứng dụng nặng khác.</li></ol>
    <button onclick="location.reload()">Tôi đã làm xong, thử lại</button>
    <p class="muted">Card đồ hoạ trình duyệt báo: ${info.gpu ? info.gpu.replace(/</g, '&lt;') : 'không rõ'}</p>
  </div>`;
  document.body.appendChild(d);
}
