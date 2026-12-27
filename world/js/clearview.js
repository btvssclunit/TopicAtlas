// When the camera backs into a small set (a pavilion, a stall), that set steps out of the picture, so its roof never fills the screen.
import { T } from './core.js?v=12272359';
export function initClear({ scene, cam, pos }) {
  let L = null, t = 0; const IN = (b, p, m, up) => p.x > b.min.x - m && p.x < b.max.x + m && p.z > b.min.z - m && p.z < b.max.z + m && p.y < b.max.y + up;
  const box = m => { m.geometry.boundingBox || m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); }, plain = m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !!m.geometry.attributes.position;
  // structures the size of a pavilion: 4 to 24 m wide and at most 9 m high, with everything that stands in the same set; never a person
  const find = () => { L = []; const seen = new Set(); scene.traverse(o => { const g = o.parent; if (!plain(o) || !g || g === scene || seen.has(g) || g.userData.fig || o.userData.fig) return; const b = box(o), w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y; if (w < 4 || d < 3 || w > 24 || d > 24 || h < 2.2 || h > 9 || b.min.y > 3) return; seen.add(g); const parts = g.children.filter(m => plain(m) && box(m).intersectsBox(b)); L.push({ b, parts, off: false }); }); };
  return dt => { if ((t -= dt) > 0) return; t = .1; if (!L || !L.length) { find(); if (!L.length) { t = 2; return; } } const c = cam.position; for (const q of L) { const off = IN(q.b, c, q.off ? 1.6 : 1, q.off ? 5 : 4.2) && !IN(q.b, pos, -.6, 9); if (off === q.off) continue; q.off = off; for (const m of q.parts) { if (off) { m.userData.lay ??= m.layers.mask; m.layers.mask = 0; } else m.layers.mask = m.userData.lay ?? 1; } } };
}
