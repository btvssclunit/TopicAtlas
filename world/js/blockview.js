// The rest of an HDB block around one flat (owner, 27 Dec 2026: a home must not float in the sky).
// Neighbours' doors and windows along the corridor, the floors below, the ground far down, other blocks and trees. One mesh per part.
import { T } from './core.js?v=12281310';
// o: x0,x1 = our own piece of corridor; zf = front wall; zc = parapet; zb = back wall; h = wall height; trim; night
export function blockView(Paint, mat, o) {
  const g = new T.Group(), { x0, x1, zf, zc, zb, h, trim } = o, wall = o.wall || '#efe6d2', dark = o.night ? '#e9c46a' : '#7d9aa8', L = 27, D = zc - zb, zm = (zc + zb) / 2, F = 2.9, N = 8;
  const mesh = p => { const m = p.mesh(mat, false); m.receiveShadow = false; m.userData.body = 1; g.add(m); return m; };
  // neighbours on both sides
  const sides = [[-L, x0], [x1, L]].map(([a, b], s) => { const p = new Paint(), w = b - a, m = (a + b) / 2; p.box(wall, m, 0, (zf + zb) / 2, w, h, zf - zb, .01).box('#d8cfbd', m, h, (zf + zb) / 2, w + .1, .12, zf - zb + .1, .01).box('#d3cbbb', m, -.06, (zf + zc) / 2, w, .07, zc - zf, .01).box(wall, m, 0, zc, w, 1.02, .16, .02).box(trim, m, 1.02, zc, w, .06, .24, .02);
    for (let i = 0, x = s ? a + 2.2 : b - 2.2; s ? x < b - 1.5 : x > a + 1.5; i++, x += s ? 5.2 : -5.2) { const k = s ? 1 : -1; p.box(['#8b6a4c', '#a8574b', '#5b7a8c', '#7a8f5a'][(i + s) % 4], x, 0, zf + .03, 1, 2.1, .06, .01); for (let j = -2; j < 3; j++) p.box('#efe9dc', x + j * .2, .05, zf + .1, .03, 2, .03, .005); p.box('#f7f1e4', x + k * 2, .95, zf + .02, 1.7, 1.2, .06, .01).box(dark, x + k * 2, 1.02, zf + .05, 1.55, 1.05, .04, .01).box('#f7f1e4', x + k * 2, 1, zf + .08, .05, 1.1, .03, .005).box('#b8743a', x - k * .85, 0, zf + .3, .34, .3, .34, .04).ball('#6f9f62', x - k * .85, .52, zf + .3, .28, {}, 1); }
    return mesh(p); });
  // floors below: the same corridors, one under the other
  { const p = new Paint(); p.box('#e6dcc6', 0, -N * F, (zf + zb) / 2 - .3, L * 2, N * F - .08, zf - zb - .6, .01); for (let k = 1; k <= N; k++) { const y = -k * F; p.box('#a59d8f', 0, y, zf - .2, L * 2, F - .5, .1, .01).box(wall, 0, y - .1, zc, L * 2, 1.1, .16, .02).box(trim, 0, y + 1, zc, L * 2, .07, .24, .02); for (let x = -L + 3; x < L; x += 5.2) p.box(dark, x, y + 1.1, zf - .12, 1.7, 1, .04, .01).box('#8b6a4c', x + 2.2, y, zf - .12, 1, 2.1, .04, .01); } mesh(p); }
  // the ground, trees and other blocks
  { const p = new Paint(), G = -N * F - .2; p.box('#9cc585', 0, G - .2, 0, 240, .2, 240, .01).box('#d8d4ca', 0, G, zc + 8, 240, .03, 3, .01).box('#7b8288', 0, G, zc + 16, 240, .03, 8, .01);
    const blk = (x, z, w, n, c, c2) => { const H = n * F, d = 9; p.box(c, x, G, z, w, H, d, .05).box(c2, x - w * .5 + 1.6, G, z, 3.3, H + 1.6, d + .4, .05).box('#d8cfbd', x, G + H, z, w + .4, .5, d + .4, .05); for (const f of [1, -1]) for (let k = 1; k < n; k++) { p.box(c2, x + 1.6, G + k * F, z + f * (d / 2 + .05), w - 3.6, .8, .12, .02); for (let q = -w / 2 + 5; q < w / 2 - 1; q += 3.6) p.box(dark, x + q, G + k * F + 1, z + f * (d / 2 + .02), 2.1, 1.25, .08, .02); } };
    blk(-34, -40, 30, 11, '#f3ead8', '#e8a06a'); blk(6, -52, 34, 13, '#f6efe2', '#7fb0b8'); blk(44, -38, 26, 10, '#f3ead8', '#e6c069'); blk(-46, 44, 30, 9, '#f6efe2', '#8fb89a'); blk(2, 56, 36, 11, '#f3ead8', '#d98a78'); blk(48, 42, 28, 9, '#f6efe2', '#7fb0b8');
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 22 + (i * 7) % 26, x = Math.cos(a) * r, z = Math.sin(a) * r * .8 + (Math.sin(a) > 0 ? 8 : -8); p.cyl('#8a6b52', x, G, z, .22, .3, 2.6, {}, 6).ball(['#6fa35f', '#83b36d', '#5f9560'][i % 3], x, G + 3.9, z, 2 + (i % 3) * .3, {}, 1); } mesh(p); }
  // a neighbour's flat must never stand between the camera and the student
  g.userData.see = cx => { sides[0].visible = cx > x0 + .4; sides[1].visible = cx < x1 - .4; };
  return g;
}
