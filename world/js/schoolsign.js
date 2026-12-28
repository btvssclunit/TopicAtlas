// the school's name wall at the gate, after the owner's own video (28 Dec 2026): taupe wall, cream panel,
// four white strips with the name in Malay, Chinese, Tamil and English, and the round crest at the end.
// The lettering is a picture (art/gate-sign.webp), so the Tamil looks the same on every device. The crest is the school's own file, unaltered.
import { T, Paint, MAT } from './core.js?v=12290754';
const hang = (g, url, w, h, x, y, z) => new T.TextureLoader().load(new URL(url, import.meta.url).href, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, transparent: true, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .2 })); m.position.set(x, y, z); g.add(m); m.updateMatrixWorld(true); });
export function nameWall({ w = 7.2, h = 2.5, k = 1 } = {}) { // stands on y 0, faces +z
  const g = new T.Group(), p = new Paint(), pw = 5.3 * k, ph = 2.02 * k, px = w / 2 - pw / 2 - .22 * k, py = .22 + ph / 2; g.name = 'nameWall';
  p.box('#a8958b', 0, -.4, 0, w, h + .4, .34, .03); p.box('#e6dfcc', px, py - ph / 2 - .06, .2, pw + .12, ph + .12, .1, .02); p.box('#b9ab9f', 0, h, 0, w + .06, .07, .4, .02);
  p.add(new T.CircleGeometry(.6 * k, 40).toNonIndexed(), '#dca62c', [px + pw / 2 - .56 * k, py + .2 * k, .268], { j: 0 }); // the gold disc behind the crest
  g.add(p.mesh(MAT.solid)); hang(g, '../art/gate-sign.webp', pw, ph, px, py, .262); hang(g, '../art/bvss-crest.webp', 1.02 * k, 1.02 * k, px + pw / 2 - .56 * k, py + .2 * k, .275);
  return g;
}
