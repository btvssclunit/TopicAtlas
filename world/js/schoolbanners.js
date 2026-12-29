// the long banners on the two blocks round the Parade Square, and the school flag (owner's photos and request, 29 Dec 2026).
// The real design and themes; objects in place of the portraits: no real names, faces or achievements in a public game.
import { T, soft } from './core.js?v=12291533';
const W = 256, H = 470, NAVY = '#1c2350', GOLD = '#e2a02c', GREEN = '#1d5a38', SHELL = '#fffaf0', url = f => new URL(`../art/${f}`, import.meta.url).href;
//            theme in the words of the real banners                       strip              picture
const LIST = [[['Women in', 'STEM', 'Leadership'], 'ADAPTIVE LEARNER', 0], [['Animal', 'Welfare', 'Advocacy'], 'ETHICAL CHANGEMAKER', 1], [['Business that', 'Supports', 'Communities'], 'CARING LEADER', 2], [['Sustainability', 'and Green', 'Finance'], 'ETHICAL CHANGEMAKER', 3], [['Science and', 'Research'], 'ADAPTIVE LEARNER', 4], [['Digital', 'Service', 'Innovation'], 'ADAPTIVE LEARNER', 5], [['Healthcare and', 'Emergency', 'Response'], 'CARING LEADER', 6]];
const load = f => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url(f); });
function paint(g, [theme, strip, k], crest, objects) {
  const F = (q, w = 700) => `${w} ${q}px "Noto Sans SC","PingFang SC",sans-serif`; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 8; y < 150; y += 9) for (let x = 100; x < 190; x += 9) g.fillRect(x, y, 2, 2);
  // gold at the upper right, a white sweep, then green behind the picture
  g.fillStyle = SHELL; g.beginPath(); g.moveTo(W, -6); g.bezierCurveTo(W * .74, 40, W * .84, 142, -4, 184); g.lineTo(-4, 290); g.lineTo(W, 290); g.fill();
  g.fillStyle = GOLD; g.beginPath(); g.moveTo(W, 2); g.bezierCurveTo(W * .82, 48, W * .9, 140, W * .5, 176); g.lineTo(W * .5, 290); g.lineTo(W, 290); g.fill();
  g.fillStyle = GREEN; g.beginPath(); g.ellipse(W * .5, 262, W * .46, 104, 0, 0, 7); g.fill();
  if (objects) { const s = objects.height / 2; g.drawImage(objects, (k % 4) * s, (k >> 2) * s, s, s, W * .5 - 74, 138, 148, 148); }
  // the navy half, with a gold line on top
  g.fillStyle = GOLD; g.beginPath(); g.moveTo(-4, 276); g.quadraticCurveTo(W * .5, 258, W + 4, 288); g.lineTo(W + 4, H); g.lineTo(-4, H); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.moveTo(-4, 281); g.quadraticCurveTo(W * .5, 263, W + 4, 293); g.lineTo(W + 4, H); g.lineTo(-4, H); g.fill();
  if (crest) g.drawImage(crest, 12, 10, 48, 48); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = SHELL; g.font = F(21); theme.forEach((t, i) => g.fillText(t, 14, 82 + i * 23, 168));
  g.font = F(38, 900); g.fillText('百德校友', 16, 336); g.fillStyle = GOLD; g.fillRect(17, 350, 48, 4);
  g.fillStyle = SHELL; g.beginPath(); g.moveTo(-4, 392); g.lineTo(W + 4, 392); g.lineTo(W + 4, 430); g.quadraticCurveTo(W - 4, H - 6, W - 60, H - 5); g.lineTo(-4, H - 5); g.fill(); g.fillStyle = GREEN; g.beginPath(); g.moveTo(W, 438); g.quadraticCurveTo(W - 10, H - 5, W - 58, H); g.lineTo(W, H); g.fill();
  g.fillStyle = NAVY; g.font = F(24, 900); strip.split(' ').forEach((t, i) => g.fillText(t, 20, 420 + i * 27, W - 60)); g.restore(); }
/* spots: [x, y (top), z, turn] in the place of root; w is the width of one banner */
export function hangBanners(root, spots, w = 2.5) { const c = document.createElement('canvas'); c.width = W * 4; c.height = H * 2; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
  const draw = (a, b) => { LIST.forEach((o, i) => { g.save(); g.translate((i % 4) * W, (i >> 2) * H); paint(g, o, a, b); g.restore(); }); t.needsUpdate = true; }; draw();
  Promise.all([load('bvss-crest.webp'), load('school-banners.webp'), document.fonts?.load?.('900 38px "Noto Sans SC"', '百德校友').catch(() => { })]).then(([a, b]) => draw(a, b));
  const mat = new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16, side: T.DoubleSide }), steel = new T.MeshLambertMaterial({ color: '#c9ced0' }), h = w * H / W, group = new T.Group(), P = [], N = [], U0 = [], I = [];
  spots.forEach(([x, y, z, r], i) => { const n = P.length / 3, cs = Math.cos(r), sn = Math.sin(r), u = (i % 4) / 4, v = 1 - (i >> 2) / 2; for (const [a, b, p, q] of [[-1, 0, 0, 0], [1, 0, 1, 0], [1, -1, 1, 1], [-1, -1, 0, 1]]) { P.push(x + a * w / 2 * cs, y + b * h, z - a * w / 2 * sn); N.push(sn, 0, cs); U0.push(u + p / 4 * .999, v - q / 2 * .999); } I.push(n, n + 2, n + 1, n, n + 3, n + 2);
    for (const b of [0, -1]) { const s = new T.Mesh(new T.CylinderGeometry(.035, .035, w + .16, 10), steel); s.rotation.set(0, r, Math.PI / 2, 'YXZ'); s.position.set(x, y + b * h, z); group.add(s); } for (const a of [-.42, .42]) { const s = new T.Mesh(new T.CylinderGeometry(.012, .012, 1.1, 6), steel); s.position.set(x + a * w * cs, y + .55, z - a * w * sn); group.add(s); } });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U0, 2)); geo.setIndex(I); const m = new T.Mesh(geo, mat); m.name = 'alumni banners'; group.add(m); root.add(group); group.updateMatrixWorld(true); return group; }
/* the school flag: yellow with the school's own crest */
export function schoolFlag() { const c = document.createElement('canvas'); c.width = 256; c.height = 171; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; g.fillStyle = '#f2df4e'; g.fillRect(0, 0, 256, 171); load('bvss-crest.webp').then(i => { if (i) { g.drawImage(i, 68, 25, 120, 120); t.needsUpdate = true; } }); return t; }
