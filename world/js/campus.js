// The school in the 校园 region: a stylised Bukit View Secondary School, seen from its parade square.
// White four-storey block with dark green columns, big white sign block on columns over the porch, hall with a sloping grey louvred roof
// above an open canteen, green hard court with a blue edge, palms, flagpoles, covered walkways and a small eco garden.
import { T, G, Paint, MAT, soft } from './core.js?v=12261156';
import { groundAt } from './world.js?v=12261156';
import { circles, boxes, movers as shared } from './props.js?v=12261156';

const K = { white: '#eef2f4', shade: '#d3d9da', green: '#1f6b52', leaf: '#5b9c55', leaf2: '#7ab963', court: '#6fa98c', blue: '#5b7fc0', red: '#c9605a', grey: '#a3a9ab', grey2: '#868d91', glass: '#8fa9b5', glass2: '#7fc0de', tile: '#e4c9a2', yellow: '#f0bf2e', dark: '#33383a', orange: '#f0913f', log: '#a87a50', log2: '#c79a68', hedge: '#4f8f4c', clay: '#c8664a' };
const { sin, cos, PI } = Math;
const unit = new T.BoxGeometry(1, 1, 1).toNonIndexed();
const box = (p, c, x, y, z, w, h, d, o) => p.add(unit, c, [x, y + h / 2, z], { j: .015, grad: [.93, 1.03], ...o, s: [w, h, d] }); // 12 triangles
const cylg = G.cyl(1, 1, 10), rod = (p, c, x, y, z, r, h, o) => p.add(cylg, c, [x, y + h / 2, z], { ...o, s: [r, h, r] });

// a coloured patch that lies on the ground
function drape(p, c, x0, x1, z0, z1, lift) {
  const nx = Math.ceil(x1 - x0), nz = Math.ceil(z1 - z0), col = new T.Color(c), P = (i, j) => { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; return [x, groundAt(x, z) + lift, z]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { p.p.push(...P(i + a, j + b)); p.n.push(0, 1, 0); p.c.push(col.r, col.g, col.b); }
}
function ring(p, c, x, z, r, w, lift, a0 = 0, a1 = PI * 2) {
  const n = 28, col = new T.Color(c), P = (a, q) => { const X = x + cos(a) * q, Z = z + sin(a) * q; return [X, groundAt(X, Z) + lift, Z]; };
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; for (const v of [P(a, r - w), P(b, r - w), P(a, r), P(a, r), P(b, r - w), P(b, r)]) { p.p.push(...v); p.n.push(0, 1, 0); p.c.push(col.r, col.g, col.b); } }
}
function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#f8f6f0'; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#1d5c49'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 200px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'; g.fillText('百德中学', 512, 262);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildCampus(scene) {
  const group = new T.Group(), movers = [], p = new Paint(), g = new Paint(), f = new Paint(), fl = new Paint(); group.name = 'campus';
  const Y = groundAt(-18, -12) - .05, S = 2.75, solid = (a, b, c, d) => boxes.push([a, b, c, d]), post = (x, z, r) => circles.push([x, z, r]);

  /* ---------- parade square: green hard court, blue edge, red keys ---------- */
  const cx = -23, cz = 7.2, hw = 7.6, hd = 5.9;
  drape(fl, K.blue, cx - hw, cx + hw, cz - hd, cz + hd, .03); drape(fl, K.court, cx - hw + .9, cx + hw - .9, cz - hd + .9, cz + hd - .9, .045);
  for (const s of [-1, 1]) { const e = cx + s * (hw - .9); drape(fl, K.red, Math.min(e, e - s * 2.4), Math.max(e, e - s * 2.4), cz - 1.5, cz + 1.5, .105); ring(fl, K.white, e - s * 2.4, cz, 1.5, .09, .125, s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2); }
  for (const z of [cz - hd + .95, cz + hd - 1.04]) drape(fl, K.white, cx - hw + .95, cx + hw - .95, z, z + .09, .12);
  for (const x of [cx - hw + .95, cx - .045, cx + hw - 1.04]) drape(fl, K.white, x, x + .09, cz - hd + .95, cz + hd - .95, .12);
  ring(fl, K.white, cx, cz, 1.3, .09, .125);

  /* ---------- main block: ground floor plus three ---------- */
  const X0 = -32.8, X1 = -3.4, L = X1 - X0, mx = (X0 + X1) / 2, face = -14.4;
  p.o = g.o = [0, Y, 0];
  box(p, K.shade, mx, 0, -17.2, L, S * 4, 5.4);
  for (let k = 0; k < 4; k++) {
    const y = k * S;
    if (k) { box(p, K.white, mx, y - .22, -13.8, L + .3, 1.12, 1.5); box(p, K.shade, mx, y - .34, -13.7, L + .3, .14, 1.1); } // deep white ledges
    box(g, k ? K.glass : '#5f7f86', mx, y + (k ? 1.05 : .45), face + .04, L - .6, k ? 1.15 : 1.75, .08);
    for (let i = 0; i <= 24; i++) box(p, i % 4 ? K.white : K.shade, X0 + .3 + i * (L - .6) / 24, y + .4, face + .1, .09, 1.85, .1);
  }
  for (let i = 0; i <= 8; i++) { const x = X0 + .7 + i * (L - 1.4) / 8; box(p, K.green, x, 0, -13.75, .42, S * 4 + .1, .62); for (let k = 1; k < 4; k++) box(p, K.white, x + 1.7, k * S - .05, -12.98, .5, .34, .36); } // green columns, small brackets
  p.add(G.rbox(L + 1.6, .36, 8.2, .1), K.white, [mx, S * 4 + .42, -16.2], { r: [-.05, 0, 0] }); box(p, K.grey, mx, S * 4 + .6, -17.2, L - 1, .3, 4.6); // thin roof with a wide overhang
  p.box(K.white, X1 + .3, 0, -16.6, 2.6, S * 4 + 1.9, 6.2, .1); // white end tower
  solid(X0 - .3, X1 + 1.7, -20.2, -13.2);

  /* ---------- sign block on columns over the porch, with the blue glass stair tower beside it ---------- */
  const sx = -15.2, sw = 6.8, sz = -11.2, sb = 3.7;
  const slab = G.rbox(sw, 5.4, 3.6, .07).clone(), a = slab.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, a.getY(i) + (a.getX(i) / sw + .5) * 1.15); // the top edge slants up to one side
  p.add(slab, K.white, [sx, sb + 2.7, sz], { j: 0, grad: [.96, 1.03] });
  for (const x of [-2.95, 0, 2.95]) for (const z of [1.35, -1.2]) { if (!x && z > 0) continue; p.box(K.white, sx + x, 0, sz + z, .46, sb + .1, .46, .05); post(sx + x, sz + z, .32); }
  box(p, K.shade, sx, 0, sz, sw + .4, .1, 4.4); box(p, K.green, sx, .1, -13.1, 3.4, 2.7, .1); box(g, '#cfe6e4', sx - .78, .15, -13.02, 1.4, 2.4, .06); box(g, '#cfe6e4', sx + .78, .15, -13.02, 1.4, 2.4, .06); box(g, '#fff0c4', sx, sb - .06, sz, 4.6, .05, .5);
  p.box(K.white, sx - 4.6, 0, -14.6, 2.3, S * 4 + 2.6, 3.4, .08); for (let k = 0; k < 7; k++) for (const s of [-.5, .5]) box(g, k % 2 ? K.glass2 : '#6aaed2', sx - 4.6 + s, .5 + k * 1.75, -12.88, .92, 1.62, .06);
  const sg = new T.PlaneGeometry(sw - .5, 3.1).toNonIndexed(); sg.setAttribute('color', new T.Float32BufferAttribute(new Array(sg.attributes.position.count * 3).fill(1), 3));
  const sign = new T.Mesh(sg, soft({ see: 1 }, { map: signTexture() })); sign.position.set(sx, Y + sb + 2.6, sz + 1.82); group.add(sign);

  /* ---------- long banners on the front, abstract painted shapes only ---------- */
  [['#8cc3a0', '#e9f3e4'], [K.orange, '#fff1d6'], ['#d9574a', '#ffe3c9'], ['#9aa6d6', '#eef0fb'], ['#46568f', '#dfe4f6']].forEach(([c, d], i) => { const x = -31 + i * 2.35; box(p, c, x, 4.3, -12.94, 1.55, 3.9, .06); box(p, d, x, 5.4, -12.9, 1.3, 2.3, .05); p.ball(c, x, 6.6, -12.88, [.42, .42, .04], {}, 1); for (let k = 0; k < 3; k++) box(p, d, x, 4.5 + k * .24, -12.9, 1.1 - k * .2, .09, .05); });
  [[K.yellow, '#fff6d8'], ['#5b9fc4', '#e4f2f6'], ['#8c5a9c', '#f3e6f4']].forEach(([c, d], i) => { const x = -10.7 + i * 2.5; box(p, c, x, 4.3, -12.94, 1.55, 3.9, .06); box(p, d, x, 5.4, -12.9, 1.3, 2.3, .05); p.ball(c, x, 6.6, -12.88, [.42, .42, .04], {}, 1); });

  /* ---------- hall above, open canteen below ---------- */
  const hx = -37.2, hz = -9.6, H = 3.5; // x -41.2..-33.2, z -14..-5.2
  drape(fl, K.tile, -41.2, -33.2, -13.4, -5.2, .07);
  box(p, K.white, hx, H, hz, 8.4, .5, 9.2); box(p, K.white, hx, H + .5, hz, 8, 2.1, 8.6); // white band
  for (let i = 0; i < 9; i++) { const y = H + 2.6 + i * .27, w = 7.7; box(p, i % 2 ? K.grey : K.grey2, hx, y, hz, w, .2, 8.3); } // louvres
  box(p, K.dark, hx, H + 2.6, hz, 7.5, 2.4, 8.1); for (let i = 0; i < 6; i++) box(g, K.glass, hx - 3 + i * 1.2, H + .95, -5.26, 1, .85, .06);
  for (let i = 0; i < 9; i++) { const t = i / 8, x = hx - 4.7 + t * 11.2, y = H + 4.7 + t * t * 1.5 + t * .5; p.add(unit, i % 2 ? K.grey : '#b4b9ba', [x, y, hz + .1], { s: [1.5, .16, 10.6], r: [0, 0, Math.atan((2 * t * 1.5 + .5) / 11.2)], j: 0 }); } // roof lifts towards the square
  for (const z of [-13, -9.6, -6.2]) p.add(cylg, K.white, [-32.7, H + 4.35, z], { s: [.07, 3.5, .07], r: [0, 0, -.5] });
  for (const x of [-40.7, -37.2, -33.7]) for (const z of [-5.7, -9.6]) { const gr = x > -34 || z > -6; p.box(gr ? K.green : K.white, x, 0, z, .5, H, .5, .05); if (!gr) box(p, K.orange, x, 1.25, z, .54, .3, .54); post(x, z, .36); }
  box(p, K.white, hx, 0, -13.7, 8.2, H, .3); box(p, K.orange, hx, 1.2, -13.5, 8, .3, .08); box(p, K.white, -41.2, 0, -11.6, .2, H, 4); solid(-41.5, -32.9, -14.4, -13.3); solid(-41.4, -41, -13.6, -9.7);
  [['#e2604d', -40], [K.yellow, -38], ['#4fb0b0', -36], ['#ef8468', -34.2]].forEach(([c, x]) => { box(p, c, x, 2.35, -13.25, 1.7, .5, .3); box(g, '#ffe9b8', x, 1.35, -13.42, 1.6, .9, .06); box(p, K.shade, x, 0, -13, 1.75, 1, .5); }); solid(-41, -33.2, -13.3, -12.7); // stalls
  for (const [x, z, c] of [[-39.4, -7.7, K.yellow], [-39.4, -11.2, K.yellow], [-34.9, -7.7, K.green], [-34.9, -11.2, K.yellow]]) { // long tables with black legs
    p.box(c, x, .84, z, 2.1, .1, .72, .04); for (const s of [-1, 1]) { p.box(c, x, .46, z + s * .74, 2.1, .08, .32, .03); for (const e of [-1, 1]) { box(p, K.dark, x + e * .85, 0, z + s * .74, .08, .46, .24); box(p, K.dark, x + e * .9, 0, z + s * .25, .08, .84, .08); } } solid(x - 1.05, x + 1.05, z - .85, z + .85); }
  for (const [x, z] of [[-37.2, -7.6], [-37.2, -11.4]]) { const q = new Paint(); rod(q, K.white, 0, 0, 0, .04, .45); for (let i = 0; i < 3; i++) box(q, K.shade, cos(i * 2.094) * .5, 0, sin(i * 2.094) * .5, .85, .03, .2, { r: [0, -i * 2.094, 0] }); const m = q.mesh(MAT.solid, false); m.position.set(x, Y + H - .48, z); group.add(m); movers.push({ m, x, z, fn: (o, t) => { o.rotation.y = t * 3.2; } }); }
  for (const x of [-39, -35.4]) box(g, '#fff6d6', x, H - .07, -9.4, 1.8, .06, .22);
  for (let i = 0; i < 12; i++) box(p, K.white, -32.45, 0, -5.4 - i * .42, 1.1, .3 * (i + 1), .44, { grad: [.88, 1.02] }); // white stair up to the hall
  p.add(unit, K.grey, [-31.92, 2.75, -7.7], { s: [.06, .07, 5.7], r: [.62, 0, 0] }); for (let i = 0; i < 6; i++) rod(p, K.grey, -31.92, .3 * (i * 2 + 1), -5.4 - i * .84, .03, .9); solid(-33.1, -31.8, -10.4, -5.1);

  /* ---------- covered walkways: flat white roof, green columns ---------- */
  const walk = (x0, x1, z) => { const n = Math.max(1, Math.round((x1 - x0) / 3)); p.box(K.white, (x0 + x1) / 2, 2.75, z, x1 - x0, .2, 2.1, .06); box(p, K.green, (x0 + x1) / 2, 2.68, z + 1, x1 - x0 - .1, .12, .1); for (let i = 0; i <= n; i++) { const x = x0 + .25 + (x1 - x0 - .5) * i / n; rod(p, K.green, x, 0, z + .8, .11, 2.75); post(x, z + .8, .16); } drape(fl, K.tile, x0, x1, z - 1.1, z + 1.1, .06); };
  walk(-31.2, -21, -11.9); walk(-11.6, -3.2, -11.9);

  /* ---------- flagpoles, hedges, pots, palms ---------- */
  [[-20.5, -7.6, ['#ffffff', '#e8efe9']], [-20.5, -6.3, [K.yellow, K.green]], [-20.5, -5, ['#3f7fc0', '#ffffff']]].forEach(([x, z, c], i) => {
    const y = groundAt(x, z) - Y; box(p, K.shade, x, y - .1, z, .6, .3, .6); rod(p, K.shade, x, y, z, .06, 7.6); p.ball(K.yellow, x, y + 7.66, z, .11, {}, 1); post(x, z, .32);
    const q = new Paint(), n = 8; for (let k = 0; k < n; k++) box(q, c[0], .11 + k * .19, 0, 0, .19, .52, .03).add(unit, c[1], [.11 + k * .19, -.24, 0], { s: [.19, .48, .03], j: 0 }); const m = q.mesh(FLAG); m.position.set(x + .06, Y + y + 6.85, z); group.add(m); movers.push({ m, x, z, fn: (o, t) => { o.rotation.y = -.25 + sin(t * .5 + i) * .22; } });
  });
  for (const [x0, x1, z] of [[-29.6, -22.4, -10.1], [-11.4, -4.2, -9.9]]) { box(p, '#b9a596', (x0 + x1) / 2, 0, z, x1 - x0, .42, .85); for (let x = x0 + .4; x < x1 - .1; x += .72) p.ball(K.hedge, x, .62, z, [.5, .36, .42], { grad: [.7, 1.2] }, 1); solid(x0, x1, z - .42, z + .42); }
  for (const x of [-3.5, -2.1, 2.1, 3.5]) { const X = sx + x, z = -8.85; p.cyl(K.clay, X, .05, z, .2, .28, .42, {}, 10); for (let i = 0; i < 5; i++) f.ball(i % 2 ? K.leaf : K.leaf2, X + cos(i * 1.3) * .2, .75 + (i % 3) * .16, z + sin(i * 1.3) * .2, [.2, .3, .2], {}, 1); post(X, z, .3); }
  const palm = (x, z, h, r) => { // tall palm: ringed grey trunk, green neck, drooping feathered leaves
    const y = groundAt(x, z); p.o = f.o = [x, y, z]; p.add(G.lathe([[.3, 0], [.21, .4], [.17, h * .5], [.15, h], [0, h]], 9), '#b5ad9b', [0, 0, 0], { grad: [.8, 1.05] }); for (let i = 1; i < 7; i++) p.cyl('#958d7c', 0, i * h / 7.5, 0, .185, .185, .05, {}, 9);
    p.cyl(K.leaf2, 0, h - .1, 0, .17, .11, 1, {}, 9); for (let i = 0; i < 9; i++) { const a = r + i * .698, up = i % 3 ? .12 : .5; for (let k = 0; k < 4; k++) { const d = .45 + k * .62, yy = h + .85 + up * d - d * d * .24; f.add(G.ball(0), i % 2 ? K.leaf : K.leaf2, [cos(a) * d, yy, sin(a) * d], { s: [.5, .055, .4 - k * .07], r: [0, -a, up * .8 - d * .42], grad: [.8, 1.15] }); } }
    p.o = f.o = [0, Y, 0]; post(x, z, .34); };
  f.o = [0, Y, 0]; [[-21.2, -8.9, 5.2], [-23.4, -9.1, 5], [-9.9, -8.7, 5], [-3.6, -8.6, 5.9], [-31, -2.6, 5.2], [-13.6, 7.6, 5.4], [-31.7, 2.4, 5.9], [-14.4, 11.6, 5.1], [-41.9, -3.9, 4.8]].forEach(([x, z, h], i) => palm(x, z, h, i * .9));

  /* ---------- eco garden: pavilion, log tables, drum stools, vines, stones ---------- */
  { const x = -20.4, z = 17.1, y = groundAt(x, z); p.o = f.o = [x, y, z]; drape(fl, '#cfcabd', x - 2.5, x + 2.5, z - 2, z + 2, .07);
    for (const a of [-2.2, 2.2]) for (const b of [-1.7, 1.7]) { box(p, '#7a4d37', a, 0, b, .18, 2.6, .18); post(x + a, z + b, .2); }
    for (const s of [-1, 1]) p.add(unit, s < 0 ? K.green : '#2a7a5e', [0, 3.05, s * 1.08], { s: [5.4, .12, 2.5], r: [s * .36, 0, 0] }); box(p, K.dark, 0, 2.55, 0, 4.6, .1, .1); box(p, '#5b3a2b', -1.3, 2.2, 2.05, 1.5, .4, .08);
    for (const a of [-1.15, 1.2]) { p.cyl(K.log, a, 0, 0, .36, .42, .66, {}, 12).cyl(K.log2, a, .66, 0, .66, .66, .1, {}, 14); post(x + a, z, .75); for (let i = 0; i < 4; i++) { const q = i * 1.571 + .78, u = a + cos(q) * 1.02, v = sin(q) * 1.02; p.cyl(i % 2 ? '#e9e7df' : K.log, u, 0, v, .2, .2, .4, {}, 10).cyl(i % 2 ? K.dark : K.log2, u, .4, v, .22, .22, .06, {}, 10); } }
    const t = -6.8; p.o = f.o = [x + t, y, z]; for (const a of [-1.8, 0, 1.8]) for (const b of [-.9, .9]) { box(p, '#7a4d37', a, 0, b, .14, 2.4, .14); post(x + t + a, z + b, .16); } for (let i = 0; i < 9; i++) box(p, '#8d5b41', -2 + i * .5, 2.4, 0, .1, .1, 2.4); for (let i = 0; i < 26; i++) f.ball(i % 3 ? K.leaf : K.leaf2, -2.1 + (i % 9) * .52, 2.55 + (i % 4) * .07, -1 + (i / 9 | 0) * .95, [.42, .22, .42], { grad: [.72, 1.2] }, 1); for (let i = 0; i < 8; i++) f.ball(K.leaf2, -2 + i * .57, 2.05 - (i % 3) * .18, i % 2 ? 1.1 : -1.1, [.14, .42, .14], {}, 0);
    for (const s of [-1, 1]) box(p, K.log, s * 1.05, .36, -.1, 1.3, .1, .42);
    p.o = f.o = [x - 3.9, y, z]; [[0, 0, .5], [.55, .5, .32], [-.5, .45, .36], [.15, -.65, .34]].forEach(([a, b, r]) => p.ball('#b8b4a8', a, r * .4, b, [r, r * .75, r], { grad: [.75, 1.1] }, 1)); for (let i = 0; i < 7; i++) f.ball([K.leaf, K.leaf2, '#c78be0'][i % 3], cos(i * .9) * .85, .28, sin(i * .9) * .85, [.24, .32, .24], {}, 1); post(x - 3.9, z, .8); p.o = f.o = [0, Y, 0]; }

  for (const [q, m, sh] of [[p, MAT.solid, true], [g, MAT.glow, false], [f, MAT.leaf, true], [fl, soft({}), false]]) { const o = q.mesh(m, sh); o.userData.campus = 1; group.add(o); }
  scene.add(group); shared.push(...movers); return { group, movers };
}
const FLAG = soft({ wind: 'position.x * .13' });
