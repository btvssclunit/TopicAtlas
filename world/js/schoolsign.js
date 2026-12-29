// the school's name wall at the gate, after the owner's own video (28 Dec 2026): taupe wall, cream panel,
// four white strips with the name in Malay, Chinese, Tamil and English, and the round crest at the end.
// The lettering is a picture (art/gate-sign.webp), so the Tamil looks the same on every device. The crest is the school's own file, unaltered.
import { T, Paint, MAT } from './core.js?v=12292037';
const hang = (g, url, w, h, x, y, z) => new T.TextureLoader().load(new URL(url, import.meta.url).href, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, transparent: true, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .2 })); m.position.set(x, y, z); g.add(m); m.updateMatrixWorld(true); });
export function nameWall({ w = 7.2, h = 2.5, k = 1 } = {}) { // stands on y 0, faces +z
  const g = new T.Group(), p = new Paint(), pw = 5.3 * k, ph = 2.02 * k, px = w / 2 - pw / 2 - .22 * k, py = .22 + ph / 2; g.name = 'nameWall';
  p.box('#a8958b', 0, -.4, 0, w, h + .4, .34, .03); p.box('#e6dfcc', px, py - ph / 2 - .06, .2, pw + .12, ph + .12, .1, .02); p.box('#b9ab9f', 0, h, 0, w + .06, .07, .4, .02);
  p.add(new T.CircleGeometry(.6 * k, 40).toNonIndexed(), '#dca62c', [px + pw / 2 - .56 * k, py + .2 * k, .268], { j: 0 }); // the gold disc behind the crest
  g.add(p.mesh(MAT.solid)); hang(g, '../art/gate-sign.webp', pw, ph, px, py, .262); hang(g, '../art/bvss-crest.webp', 1.02 * k, 1.02 * k, px + pw / 2 - .56 * k, py + .2 * k, .275);
  return g;
}
// the security post by the way in, after the owner's video (29 Dec 2026): teal post, cream roof, dark windows, SECURITY on the front. Looks only: nothing here shows how the real gate is watched.
const word = (g, t, w, h, x, y, z, ry, bg, fg, px = 60) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; const L = [t].flat(); L.forEach((s, i) => { let f = px; do { q.font = `900 ${f}px Roboto,"Noto Sans SC","PingFang SC",sans-serif`; f -= 2; } while (q.measureText(s).width > c.width * .9 && f > 12); q.fillText(s, c.width / 2, c.height * (i + .5) / L.length); }); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: m, emissive: '#ffffff', emissiveMap: m, emissiveIntensity: .25 })); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); };
export function guardPost() { // 2.6 wide, 2.2 deep, stands on y 0; the door side faces +z, the window side faces -x (the way in on foot)
  const g = new T.Group(), p = new Paint(), TEAL = '#1f8a9c', TEAL2 = '#17707f', CREAM = '#efe8d8', DARK = '#33454d'; g.name = 'guardPost';
  p.box('#c9c4b6', 0, -.3, .1, 3.3, .42, 3.1, .04); p.box(CREAM, 0, .12, 0, 2.6, 2.5, 2.2, .06);
  p.box(TEAL, -1.315, .12, .1, .05, 1, 2, .02).box(DARK, -1.32, 1.14, .1, .05, .95, 1.86, .02).box(CREAM, -1.35, 1.14, .1, .04, .95, .07, .01); // window to the path
  p.box(TEAL, -.72, .12, 1.115, 1.1, 1, .05, .02).box(DARK, -.72, 1.14, 1.12, 1, .95, .05, .02); p.box(TEAL2, .62, .12, 1.115, .92, 1.98, .05, .03).box(DARK, .62, 1.2, 1.145, .58, .66, .03, .02).ball('#d9d4c6', .28, 1.05, 1.16, .04, {}, 1); // window and door
  p.box(TEAL, 0, 2.12, 1.14, 2.66, .44, .1, .03).box(TEAL, -1.34, 2.12, 0, .1, .44, 2.3, .03); p.box('#f7f2e6', -.12, 2.66, .22, 3.3, .16, 3.1, .06).box('#d8d2c3', -.12, 2.6, .22, 3.14, .08, 2.94, .03); // fascia, wide flat roof
  word(g, 'SECURITY', 2.1, .3, 0, 2.34, 1.197, 0, '#1f8a9c', '#ffffff', 58); word(g, 'SECURITY', 1.9, .28, -1.397, 2.34, 0, -Math.PI / 2, '#1f8a9c', '#ffffff', 58);
  for (const [x, z] of [[-1.62, -.75], [-1.62, -1.2]]) { p.box('#3b3b42', x, .12, z, .34, .05, .34, .02); p.add(new T.CylinderGeometry(.045, .14, .52, 14).toNonIndexed(), '#e8622c', [x, .43, z], { j: 0 }).add(new T.CylinderGeometry(.078, .104, .13, 14).toNonIndexed(), '#fffaf0', [x, .45, z], { j: 0 }); } // two cones
  p.box('#f7f2e6', -1.75, .12, 1.15, .62, .95, .05, .02); p.box('#8b979b', -1.98, 0, .98, .05, .3, .3, .01).box('#8b979b', -1.52, 0, .98, .05, .3, .3, .01); word(g, ['访客请', '先登记', 'Visitors, please', 'register here'], .56, .86, -1.75, .6, 1.18, 0, '#fffaf0', '#b23a2e', 92);
  g.add(p.mesh(MAT.solid)); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}
// cream double rails beside the path: from [x, z0] to [x, z1]
export function pathRail(p, x, z0, z1, y) { const n = Math.max(1, Math.round((z1 - z0) / 1.5)); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; p.box('#efe6d2', x, y - .1, z, .08, 1.12, .08, .03); } for (const h of [.5, .97]) p.box('#efe6d2', x, y + h, (z0 + z1) / 2, .07, .07, z1 - z0 + .08, .03); }
// a sliding vehicle gate, closed: from z0 to z1 at x, facing along x; or turned to run along x
export function carGate(p, x0, x1, z0, z1, y) { const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, B = (o, h, l, t) => along ? p.box('#a08f86', X + o, y + h, Z, l, t, .09, .02) : p.box('#a08f86', X, y + h, Z + o, .09, t, l, .02); for (const h of [.16, .5, .84, 1.6]) B(0, h, L, .1); const n = Math.round(L / .42); for (let i = 0; i <= n; i++) B(-L / 2 + L * i / n, .16, .07, 1.5); }
