// Tạc một phần rồng ngoài luồng chính để trang không bị đứng
import { buildPart } from './carve.js';

onmessage = (e) => {
  const m = buildPart(e.data.part, e.data.cell);
  postMessage(m, [m.position.buffer, m.normal.buffer, m.color.buffer, m.mat.buffer, m.index.buffer]);
};
