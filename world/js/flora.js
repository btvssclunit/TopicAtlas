// Plants a student in Singapore really walks past. Shapes follow the NParks Flora & Fauna Web descriptions; all geometry is original and built in code.
// A crown is one soft mass: every leaf puff takes its light from the dome that encloses the whole crown, cool and dark below, warm and light on top.
import { T, clamp, smooth, lerp } from './core.js?v=12311627';
import { G, Paint } from './singapore.js?v=12311627';

const { sin, cos, PI, hypot, floor } = Math, GA = 2.39996;
const kept = {}, OCT = () => kept.o ||= new T.OctahedronGeometry(1), DOT = () => kept.t ||= new T.TetrahedronGeometry(1), COL = new T.Color(), WARM = new T.Color('#fff0a0');
const V = new T.Vector3(), W = new T.Vector3(), N = new T.Vector3();

/* ---------- building pieces ---------- */
// one leaf-thin triangle, seen from both sides, lit from the side it is told to face
function tri(p, a, b, c, col, n, k = [1, 1, 1], both = true) {
  COL.set(col); const l = hypot(...n), P = [a, b, c]; V.fromArray(b).sub(W.fromArray(a)); N.fromArray(c).sub(W); V.cross(N); const flip = V.x * n[0] + V.y * n[1] + V.z * n[2] < 0;
  const put = i => { p.p.push(...P[i]); p.n.push(n[0] / l, n[1] / l, n[2] / l); p.c.push(COL.r * k[i], COL.g * k[i], COL.b * k[i]); };
  (flip ? [0, 2, 1] : [0, 1, 2]).forEach(put); if (both) (flip ? [0, 1, 2] : [0, 2, 1]).forEach(put);
}
// strap leaf that rises, widens and droops: ferns, pandan, ginger-like plants
function blade(p, x, y, z, a, l, up, w, col, tip = .1) {
  const c = cos(a), s = sin(a), m = l * .5, A = [x, y, z], L = [x + c * m - s * w, y + up, z + s * m + c * w], R = [x + c * m + s * w, y + up, z + s * m - c * w], E = [x + c * l, y + up * 1.15 - l * tip, z + s * l], n = [c * .35, 1, s * .35];
  tri(p, A, L, R, col, n, [.6, .95, 1]); tri(p, L, E, R, col, n, [.95, 1.18, 1]);
}
// feather frond: a drooping rib with real leaflets on both sides
function plume(p, x, y, z, a, l, rise, droop, w, cols, n = 8) {
  const c = cos(a), s = sin(a), at = t => [x + c * l * t * (1 - .12 * t), y + rise * sin(t * 2.1) - droop * t * t * l, z + s * l * t * (1 - .12 * t)];
  for (let i = 0; i < n; i++) { const t = .1 + i / n * .86, A = at(t), B = at(t + .115), M = at(Math.min(1.05, t + .2)), q = w * sin(PI * (.14 + t * .82)); for (const d of [-1, 1]) tri(p, A, B, [M[0] - s * d * q, M[1] - q * .42, M[2] + c * d * q], cols[i % cols.length], [c * .3 - s * d * .3, 1, s * .3 + c * d * .3], [.84, .92, 1.16]); }
}
const scatter = (n, f) => { for (let i = 0; i < n; i++) f(i, i * GA, (i + .5) / n); };
const trunk = (p, pts, col, n = 8, x = 0, z = 0) => p.add(G.lathe(pts, n), col, [x, 0, z], { grad: [.68, 1.05] });
const limb = (p, col, a, b, r, n = 5) => p.bar(col, a, b, r, n);

// puffs: [x, y, z, radius, flatness, detail]. o: cols, c centre, e [wide, high] of the enclosing dome, span [low, high], lump how much each puff shows
function mass(p, puffs, o) {
  const [cx, cy, cz] = o.c, [ex, ey] = o.e, [lo, hi] = o.span, cr = o.crease ?? .3;
  const light = at => { for (let i = at; i < p.p.length; i += 3) {
    V.set((p.p[i] - cx) / ex, (p.p[i + 1] - cy) / ey, (p.p[i + 2] - cz) / ex).normalize(); W.fromArray(p.n, i);
    const lit = smooth(-.2, .8, V.dot(W)), t = clamp((p.p[i + 1] - lo) / (hi - lo)); N.copy(V).lerp(W, o.lump ?? .3).normalize(); N.toArray(p.n, i);
    const k = lerp(.7, 1.2, t) * lerp(1 - cr, 1, lit), warm = .1 * t * t; p.c[i] = lerp(p.c[i] * k * lerp(.8, 1.04, t), WARM.r * k, warm); p.c[i + 1] = lerp(p.c[i + 1] * k, WARM.g * k, warm); p.c[i + 2] = lerp(p.c[i + 2] * k * lerp(o.cool ?? 1.14, .9, t), WARM.b * k, warm * .4);
  } };
  const at = p.p.length; puffs.forEach((b, i) => p.ball(o.cols[i % o.cols.length], b[0], b[1], b[2], [b[3], b[3] * (b[4] ?? .8), b[3]], { r: [0, i * 1.7, 0], grad: [1, 1], j: .05 }, b[5] ?? 1)); light(at);
  if (o.tufts) { const from = p.p.length; onTop(puffs, o.tufts, (x, y, z, i, b) => p.add(OCT(), o.cols[(i + 1) % o.cols.length], [x, y, z], { s: [b[3] * .34, b[3] * .15, b[3] * .22], r: [0, i * 1.3, (i % 5) * .25 - .5], grad: [1.12, 1.12], j: .1 }), -.25); light(from); }
}
// points spread over the outside of a crown, leaving out those buried in a neighbour
const hash = i => { const q = sin(i * 12.9898 + 4.1) * 43758.5; return q - floor(q); };
function onTop(puffs, n, f, low = .15) {
  for (let i = 0, k = 0; k < n && i < n * 6; i++) { const b = puffs[i % puffs.length], u = lerp(low, .97, hash(i)), a = i * GA, q = Math.sqrt(1 - u * u), x = b[0] + cos(a) * q * b[3], y = b[1] + u * b[3] * (b[4] ?? .8), z = b[2] + sin(a) * q * b[3];
    if (puffs.some(c => c !== b && hypot(x - c[0], (y - c[1]) / (c[4] ?? .8), z - c[2]) < c[3] * .94)) continue; k++; f(x, y, z, k, b); }
}
const blooms = (p, puffs, n, cols, s, o = {}) => onTop(puffs, n, (x, y, z, i) => p.add(o.tall ? DOT() : OCT(), cols[i % cols.length], [x, y + (o.tall || 0) * .5, z], { s: [s, o.tall || s * .7, s], r: [0, i, 0], j: .06, grad: [.92, 1.08] }), o.low);
const carpet = (p, n, r, cols, s = .12) => scatter(n, (i, a, t) => { const q = r * Math.sqrt(.05 + t), x = cos(a) * q, z = sin(a) * q, b = i * 1.9; tri(p, [x + cos(b) * s, .1, z + sin(b) * s], [x + cos(b + 2.1) * s, .1, z + sin(b + 2.1) * s], [x + cos(b + 4.2) * s, .11, z + sin(b + 4.2) * s], cols[i % cols.length], [0, 1, 0], undefined, false); });
export const nestFern = (p, x, y, z, s = 1, n = 9) => scatter(n, (i, a) => blade(p, x, y, z, a, s * (.8 + (i % 3) * .16), s * (.34 + (i % 2) * .16), s * .115, i % 2 ? '#8ed257' : '#74c04c', .16));

/* ---------- the plants ---------- */
const make = f => () => { const p = new Paint(); f(p); return p; };
export const PARTS = { make, mass, onTop, tri }; // for the school hedges in bvss.js
export const FLORA = {
  // 雨树: low forking, limbs like an umbrella's ribs, a wide flat crown, ferns living on the branches
  rain: make(p => { const bark = '#7d5f48'; trunk(p, [[.7, 0], [.42, .35], [.34, 1.4], [.42, 2.1], [0, 2.3]], bark, 9);
    const l = [[0, 5.2, 0, 1.7, .46, 2]]; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, c = cos(a), s = sin(a); limb(p, bark, [c * .2, 1.8, s * .2], [c * 1.35, 3.3, s * 1.35], .15); limb(p, bark, [c * 1.3, 3.25, s * 1.3], [c * 2.7, 4.4, s * 2.7], .09, 4); l.push([c * 2.05, 4.82 + (i % 2) * .16, s * 2.05, 1.32, .46, 1]); }
    for (let i = 0; i < 9; i++) { const a = i * .698 + .1; l.push([cos(a) * 3.15, 4.42 + (i % 2) * .14, sin(a) * 3.15, .95, .5, 1]); }
    mass(p, l, { cols: ['#69b84b', '#7cc653', '#5dab49'], c: [0, 2.6, 0], e: [4, 3.2], span: [3.9, 6], tufts: 32 }); blooms(p, l, 14, ['#ffb7c6', '#ffd9dd'], .11);
    nestFern(p, .95, 2.95, .55, .95); nestFern(p, -1.1, 3.1, .3, .8); nestFern(p, .2, 2.6, -.75, .72, 7); }),
  // 青龙木: high dome with hanging skirts, yellow blossom that falls after a day
  angsana: make(p => { const bark = '#8d7b69'; trunk(p, [[.55, 0], [.3, .4], [.24, 1.8], [.3, 2.6], [0, 2.8]], bark); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; limb(p, bark, [0, 2, 0], [cos(a) * 1.2, 3.6, sin(a) * 1.2], .11, 4); }
    const l = [[0, 4.6, 0, 1.6, .9, 2], [.1, 5.7, .1, 1, .8]]; for (let i = 0; i < 7; i++) { const a = i * .8976; l.push([cos(a) * 1.5, 4 + (i % 2) * .5, sin(a) * 1.5, 1, .95]); if (i % 2) l.push([cos(a) * 2, 3.05, sin(a) * 2, .58, 1.3]); }
    mass(p, l, { cols: ['#58ac4c', '#6cbd52', '#7fca58'], c: [0, 3.2, 0], e: [2.5, 3.2], span: [2.4, 6.4], tufts: 28 }); blooms(p, l, 46, ['#ffd23f', '#ffe06a'], .095); carpet(p, 26, 2.4, ['#ffd23f', '#ffe27a']); }),
  // 盾柱木: umbrella crown with upright golden spikes and rusty pods
  yflame: make(p => { const bark = '#9b8a78'; trunk(p, [[.48, 0], [.26, .35], [.2, 1.7], [.26, 2.4], [0, 2.6]], bark); const l = [[0, 4.8, 0, 1.35, .66, 2]]; for (let i = 0; i < 7; i++) { const a = i * .8976, c = cos(a), s = sin(a); if (i % 2) limb(p, bark, [0, 2.1, 0], [c * 1.5, 3.8, s * 1.5], .1, 4); l.push([c * 1.6, 4.2 + (i % 2) * .3, s * 1.6, 1.02, .66]); }
    mass(p, l, { cols: ['#3f9450', '#4da356', '#5bb05c'], c: [0, 2.7, 0], e: [2.7, 2.8], span: [3.4, 5.7], tufts: 24 }); blooms(p, l, 34, ['#ffc928', '#ffdb4d', '#ffc928', '#b5633c'], .17, { tall: .42, low: .35 }); carpet(p, 14, 2, ['#ffd23f']); }),
  // 海蒲桃: tall, dense, dark column with creamy powder-puff flowers
  seaapple: make(p => { trunk(p, [[.42, 0], [.25, .4], [.2, 1.5], [.22, 2.2], [0, 2.4]], '#a39a8e'); const l = [[0, 3.1, 0, 1.2, .95, 2], [.1, 4.5, 0, 1.15, 1, 2], [0, 5.8, .1, .85, 1]]; for (let i = 0; i < 6; i++) { const a = i * 2.2; l.push([cos(a) * .85, 2.9 + i * .46, sin(a) * .85, .78 - i * .03, .95]); }
    mass(p, l, { cols: ['#378a50', '#439957', '#50a55a'], c: [0, 3.4, 0], e: [1.7, 3.4], span: [1.9, 6.6], tufts: 24 }); blooms(p, l, 20, ['#fffbe8', '#f3f7d2'], .15); }),
  // 香灰莉 (Tembusu): deeply forked, furrowed trunk and separate clouds of leaf
  tembusu: make(p => { const bark = '#6d5444', bar = (a, b, r, n) => limb(p, bark, a, b, r, n); trunk(p, [[.66, 0], [.42, .4], [.36, 1.1], [0, 1.3]], bark, 9); for (let i = 0; i < 6; i++) { const a = i * 1.047; bar([cos(a) * .5, 0, sin(a) * .5], [cos(a) * .3, 1.4, sin(a) * .3], .1, 4); }
    bar([-.1, .8, 0], [-.75, 3, .15], .25, 6); bar([.12, .8, 0], [.8, 2.8, -.1], .23, 6); bar([-.75, 2.9, .15], [-1.2, 4.6, .3], .15); bar([-.7, 2.7, .1], [-.1, 5, -.5], .13); bar([.8, 2.7, -.1], [1.2, 4.6, -.35], .14); bar([.75, 2.6, -.05], [.7, 4.2, .9], .11); bar([.3, 1.35, .1], [2.5, 1.95, .7], .12); bar([2.45, 1.93, .68], [2.95, 2.9, .85], .08, 4);
    const l = [[-1.35, 4.8, .3, 1.1, .7, 2], [0, 5.7, -.5, 1.15, .7, 2], [1.35, 4.9, -.35, 1.05, .7], [.75, 4.3, 1.1, .85, .7], [-.5, 4.6, -1.3, .8, .7], [-.6, 5, 1.1, .75, .7], [2.95, 3.05, .85, .72, .66], [-2.05, 4.1, .1, .65, .7]];
    mass(p, l, { cols: ['#4f9d4c', '#5fae51', '#70ba58'], c: [0, 2.8, 0], e: [2.9, 3.3], span: [3, 6.5], tufts: 28, lump: .42 }); blooms(p, l, 18, ['#fff6cf', '#ffe9a0'], .11); }),
  // 粉花风铃木: tiered cone in full pink flower, trumpets lying all round the foot
  trumpet: make(p => { const bark = '#8b7a6c'; trunk(p, [[.4, 0], [.22, .35], [.17, 1.6], [.2, 2.6], [0, 2.8]], bark); for (let i = 0; i < 4; i++) { const a = i * 1.571; limb(p, bark, [0, 2, 0], [cos(a) * 1.1, 3.1, sin(a) * 1.1], .08, 4); }
    const l = [[0, 3.5, 0, 1.25, .75, 2], [.05, 4.7, 0, .95, .8], [0, 5.6, .05, .62, .9]]; for (let i = 0; i < 6; i++) { const a = i * 1.047; l.push([cos(a) * 1.35, 3.1 + (i % 2) * .3, sin(a) * 1.35, .82, .72]); if (i % 2) l.push([cos(a + .5) * .8, 4.25, sin(a + .5) * .8, .66, .75]); }
    mass(p, l, { cols: ['#f5a3bf', '#fbbdd0', '#f7b0c8'], c: [0, 2.6, 0], e: [2.2, 3], span: [2.3, 6.1], tufts: 10, crease: .16, cool: .98 }); blooms(p, l, 12, ['#7cba5c', '#94ca66'], .15); blooms(p, l, 16, ['#fff0f4', '#ef82aa'], .13); carpet(p, 60, 2.7, ['#f7a6c1', '#fcc6d6', '#ef8bb0'], .13); }),
  // 非洲楝: tall straight grey bole, high round head
  mahogany: make(p => { const bark = '#a5988a'; trunk(p, [[.58, 0], [.33, .5], [.27, 2.2], [.3, 3.4], [0, 3.6]], bark); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .7; limb(p, bark, [0, 2.8, 0], [cos(a) * 1.1, 4.4, sin(a) * 1.1], .12, 4); }
    const l = [[0, 5.4, 0, 1.6, .85, 2], [0, 6.4, .1, 1, .8]]; for (let i = 0; i < 7; i++) { const a = i * .8976; l.push([cos(a) * 1.4, 4.8 + (i % 2) * .5, sin(a) * 1.4, 1, .8]); } mass(p, l, { cols: ['#478f45', '#569f4c', '#68ae54'], c: [0, 3.8, 0], e: [2.4, 3], span: [3.9, 7.1], tufts: 28 }); }),
  // 鸡蛋花: stubby grey forks, leaves only at the tips, white and pink flowers with yellow hearts
  frangipani: make(p => { const bark = '#a9a095'; p.cyl(bark, 0, 0, 0, .24, .16, 1, {}, 7); const l = []; for (let i = 0; i < 5; i++) { const a = i * 1.257, c = cos(a), s = sin(a), y = 1.9 + (i % 2) * .3; limb(p, bark, [0, .85, 0], [c * .6, 1.5, s * .6], .11); limb(p, bark, [c * .58, 1.46, s * .58], [c * 1.05, y, s * 1.05], .08); l.push([c * 1.05, y, s * 1.05]); } l.push([0, 2.55, 0]); limb(p, bark, [0, .9, 0], [0, 2.5, 0], .1);
    l.forEach(([x, y, z], j) => { scatter(8, (i, a) => blade(p, x, y, z, a, .78 + (i % 2) * .12, .16 + (i % 3) * .1, .15, i % 2 ? '#5fb356' : '#79c662', .3)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + j, X = x + cos(a) * .2, Y = y + .32 + (i % 2) * .08, Z = z + sin(a) * .2; p.add(OCT(), j % 3 ? '#fffdf4' : '#ff9db8', [X, Y, Z], { s: [.17, .07, .17], r: [0, a, 0], j: .02 }).add(OCT(), '#ffd34d', [X, Y + .05, Z], { s: .055 }); } }); carpet(p, 10, 1.4, ['#fffdf4', '#ffd7e0'], .11); }),
  // 王棕: pale bulging column, green neck, arching plumes
  royal: make(p => { trunk(p, [[.36, 0], [.26, .3], [.25, 1.6], [.31, 2.8], [.24, 4.4], [.17, 5.1], [0, 5.12]], '#cfc9bd', 9); p.add(G.lathe([[.2, 5], [.2, 5.4], [.1, 6.2], [0, 6.3]], 8), '#7cc45a', [0, 0, 0], { grad: [.85, 1.1] }); scatter(12, (i, a) => plume(p, 0, 6.05, 0, a, 2.1 + (i % 3) * .15, .85 - (i % 4) * .22, .3 + (i % 4) * .07, .52, ['#4fa04f', '#63b157'])); }),
  // 青棕: a family of thin ringed stems with short feathers and red fruit
  macarthur: make(p => { scatter(5, (i, a) => { const x = cos(a) * .42, z = sin(a) * .42, h = 2 + (i % 3) * .75, X = x * 1.7, Z = z * 1.7; limb(p, '#aaa394', [x, 0, z], [X, h, Z], .075, 5); limb(p, '#86c561', [X, h, Z], [X * 1.05, h + .5, Z * 1.05], .08, 5); for (let k = 0; k < 6; k++) plume(p, X, h + .42, Z, k * 1.047 + i, 1.15, .45 - (k % 2) * .15, .3, .34, ['#4b9f50', '#69b85a'], 5); if (i % 2) p.add(OCT(), '#e4483d', [X + .14, h - .1, Z + .1], { s: [.13, .2, .13] }); }); }),
  // 椰子树: leaning ringed trunk
  coco: make(p => { for (let i = 0; i < 6; i++) p.cyl(i % 2 ? '#bfa17c' : '#a98a68', i * i * .025, i * .8, 0, .21 - i * .014, .17 - i * .014, .84, {}, 7); scatter(12, (i, a) => plume(p, .76, 4.8, 0, a, 2.15 + (i % 2) * .25, .75 - (i % 4) * .26, .26 + (i % 3) * .07, .5, ['#58b04f', '#78c75b'])); for (let i = 0; i < 5; i++) p.add(OCT(), i % 2 ? '#9cbf4f' : '#dd9c48', [.75 + cos(i * 1.26) * .25, 4.6, sin(i * 1.26) * .25], { s: [.18, .21, .18], r: [0, i, 0] }); }),
  // 旅人蕉: one flat fan of paddle leaves
  traveller: make(p => { trunk(p, [[.36, 0], [.28, .3], [.25, 1.4], [0, 1.6]], '#a98f6d'); for (let i = 0; i < 13; i++) { const a = -1.32 + i * .22, l = 2 + cos(a) * .5, s = sin(a), c = cos(a), P = (d, w) => [s * d + c * w, 1.35 + c * d - s * w, (i % 2) * .08 - .04], col = i % 2 ? '#4fae54' : '#6bc25b', n = [s * .3, .55, .8]; limb(p, '#bfd275', [0, 1.3, 0], P(l, 0), .06, 4);
    for (const d of [-1, 1]) { tri(p, P(l * .95, 0), P(l * 1.2, d * .3), P(l * 1.45, 0), col, n, [.8, .95, 1]); tri(p, P(l * 1.2, d * .3), P(l * 1.65, d * .3), P(l * 1.45, 0), col, n, [.95, 1.08, 1]); tri(p, P(l * 1.65, d * .3), P(l * 1.88, 0), P(l * 1.45, 0), col, n, [1.08, 1.18, 1]); } } }),
  // 海杧果 (Pong Pong): low round coastal tree, white flowers, hard round fruit underneath
  pongpong: make(p => { const bark = '#958c80'; trunk(p, [[.36, 0], [.2, .3], [.17, 1.1], [0, 1.3]], bark, 7); for (let i = 0; i < 3; i++) { const a = i * 2.09; limb(p, bark, [0, .8, 0], [cos(a) * .8, 1.9, sin(a) * .8], .1, 4); } const l = [[0, 2.7, 0, 1.15, .8, 2]]; for (let i = 0; i < 6; i++) { const a = i * 1.047; l.push([cos(a) * 1.05, 2.25 + (i % 2) * .25, sin(a) * 1.05, .8, .8]); }
    mass(p, l, { cols: ['#418f4a', '#53a251', '#66b25a'], c: [0, 1.7, 0], e: [1.9, 2], span: [1.6, 3.6], tufts: 20 }); blooms(p, l, 20, ['#ffffff', '#fff7f4', '#ffb9b0'], .12); blooms(p, l, 6, ['#8cc152', '#c4574c'], .17, { low: -.2 }); scatter(4, (i, a) => p.add(OCT(), i % 2 ? '#8cb551' : '#9c7a50', [cos(a) * 1.2, .14, sin(a) * 1.2], { s: .14 })); }),
  // 三角梅: arching mound, papery bracts
  bougain: make(p => { const l = [[0, .5, 0, .72, .8], [.55, .42, .1, .5, .8], [-.52, .44, .06, .52, .8], [.05, .42, .48, .48, .8]]; mass(p, l, { cols: ['#4f9f4a', '#62b153'], c: [0, 0, 0], e: [1.1, 1], span: [0, 1.15] }); blooms(p, l, 44, ['#e0459a', '#f06db0', '#cf3c98', '#e0459a', '#ff8a5e'], .15, { low: .1 }); }),
  // 蝎尾蕉: upright paddles, stepped red and yellow bracts
  helico: make(p => { scatter(9, (i, a) => blade(p, cos(a) * .12, .1, sin(a) * .12, a, .75, 1.05 + (i % 3) * .2, .17, i % 2 ? '#4fae55' : '#6cc45c', .1)); for (let i = 0; i < 4; i++) { const a = i * 1.6 + .4, x = cos(a) * .25, z = sin(a) * .25; limb(p, '#7fb85a', [x * .5, .2, z * .5], [x, 1.2, z], .025, 3); for (let k = 0; k < 4; k++) p.add(DOT(), k % 2 ? '#ffc93f' : '#ea4b36', [x + (k % 2 ? .09 : -.09), 1.1 + k * .16, z], { s: [.2, .09, .08], r: [0, 0, k % 2 ? .6 : 2.5] }); } }),
  // 龙船花 hedge: clipped, with flat-topped flower heads
  hedge: make(p => { p.add(G.rbox(2.2, .75, .8, .24), '#4f9f4c', [0, .38, 0], { grad: [.62, 1.18] }); for (let i = 0; i < 14; i++) p.add(OCT(), i % 3 ? '#ff6a45' : '#ffb03f', [-.98 + i * .15, .74, -.24 + (i * .37 % .5)], { s: [.15, .09, .15], r: [0, i, 0] }); }),
  // Simpoh Air: big ribbed leaves, one-day yellow flowers, red star fruit
  simpoh: make(p => { const l = [[0, .7, 0, .8, .9], [.55, .5, .2, .55, .85], [-.5, .55, -.15, .58, .85]]; mass(p, l, { cols: ['#3f9246', '#4fa24c'], c: [0, .1, 0], e: [1.2, 1.4], span: [0, 1.6] }); scatter(16, (i, a) => blade(p, cos(a) * .45, .5 + (i % 4) * .22, sin(a) * .45, a, .8, .34, .24, i % 2 ? '#58ad4f' : '#76c25b', .2)); blooms(p, l, 6, ['#ffdd33', '#ffe45c'], .2, { low: .4 }); blooms(p, l, 4, ['#e2574a'], .12, { low: .3 }); }),
  // 班兰: fountain of narrow bright blades
  pandan: make(p => scatter(18, (i, a, t) => blade(p, cos(a) * .1, .05 + t * .35, sin(a) * .1, a, .75 + t * .15, .55 + t * .5, .055, i % 2 ? '#4fae4a' : '#74c654', .35 - t * .2))),
  // 巢蕨 on a stone
  fern: make(p => { p.add(G.ball(1), '#b3aca0', [0, .12, 0], { s: [.42, .3, .38], grad: [.7, 1.05] }); nestFern(p, 0, .3, 0, 1.15, 12); }),
  // 卓锦万代兰: climbing pencil stems, violet-pink flowers
  orchid: make(p => scatter(9, (i, a) => { const x = cos(a) * (.15 + i * .06), z = sin(a) * (.15 + i * .06), h = .9 + (i % 3) * .25; limb(p, '#6fb45a', [x, 0, z], [x * 1.1, h, z * 1.1], .028, 3); for (let k = 0; k < 3; k++) blade(p, x, .25 + k * .22, z, a + k * 2.4, .36, .16, .025, '#7cc061', -.1); for (let k = 0; k < 2; k++) { const y = h + k * .16, X = x * 1.1 + cos(a + k * 3) * .1, Z = z * 1.1 + sin(a + k * 3) * .1; p.add(OCT(), k ? '#e9a6dd' : '#d987cf', [X, y, Z], { s: [.15, .13, .08], r: [0, i, 0] }).add(DOT(), '#a13fa0', [X, y - .03, Z], { s: .07 }); } })),
  bush: make(p => { const l = [[0, .42, 0, .62, .84], [.5, .34, .1, .45, .84], [-.46, .36, .06, .47, .84], [.05, .32, .42, .42, .84]]; mass(p, l, { cols: ['#5cab4e', '#74bd58'], c: [0, 0, 0], e: [1, 1], span: [0, 1.05], tufts: 16 }); })
};
export const SHRUBS = new Set(['bush', 'berry', 'bougain', 'helico', 'hedge', 'simpoh', 'pandan', 'fern', 'orchid']);
export const TRUNK = { rain: .55, tembusu: .62, macarthur: .75, mahogany: .48, traveller: .42 }; // how wide to walk round, times size

/* ---------- where each one grows ---------- */
// street: one species per road. grove: open ground. bed: beside the footpath. under: low plants in grass.
const ZONES = {
  park: { street: 'rain', grove: ['trumpet', 'rain', 'frangipani'], bed: ['bougain', 'helico', 'hedge'], under: ['simpoh', 'helico', 'bush'] },
  estate: { street: 'yflame', grove: ['macarthur', 'yflame', 'rain'], bed: ['bougain', 'pandan', 'hedge'], under: ['pandan', 'bougain', 'bush'] },
  school: { street: 'trumpet', grove: ['trumpet', 'yflame', 'frangipani'], bed: ['hedge', 'bougain'], under: ['fern', 'hedge', 'bush'] },
  town: { street: 'angsana', grove: ['angsana', 'macarthur', 'mahogany'], bed: ['bougain', 'helico'], under: ['fern', 'bougain', 'bush'] },
  istana: { street: 'rain', grove: ['tembusu', 'rain', 'frangipani'], bed: ['orchid', 'hedge'], under: ['orchid', 'fern'] },
  bay: { street: 'royal', grove: ['seaapple', 'royal', 'traveller'], bed: ['orchid', 'bougain'], under: ['bougain', 'fern'] }
};
export const zoneAt = (x, z) => x < -45 ? (z > 21 ? 'park' : 'estate') : x < 6 && z < 27 ? 'school' : x < 53 ? 'town' : x < 79 && z < 4 ? 'istana' : 'bay';
export const streetKind = (x, z) => ZONES[zoneAt(x, z)].street;
export const bedKind = (x, z, n) => { const b = ZONES[zoneAt(x, z)].bed; return b[n % b.length]; };
export const groveKind = (x, z, h, r) => { if (h < 1.2) return r < .62 ? 'coco' : r < .86 ? 'pongpong' : 'rock'; const g = ZONES[zoneAt(x, z)].grove; return g[r < .5 ? 0 : r < .82 ? 1 : 2]; };
export const underKind = (x, z, r) => { const u = ZONES[zoneAt(x, z)].under; return u[floor(r * u.length)]; };
// a few trees worth walking to, placed before everything else: [kind, x, z, size]; each settles on the nearest free ground
export const FEATURE = [['tembusu', 57, -25, 1.15], ['tembusu', 76, -29, 1.05], ['rain', -66, 58, 1.2], ['mahogany', 46, 38, 1.1], ['traveller', 72, 9, 1.05], ['seaapple', 98, 14, 1.1], ['traveller', 47, 21, 1], ['mahogany', 8, 34, 1.05], ['pongpong', -84, 82, 1], ['pongpong', 92, 28, 1.05], ['pandan', -99, -4, 1.1], ['pandan', -70, -14, 1.1]];
// a strip of 九重葛 for bridge troughs and railings: call with the leaf Paint of a place; the strip runs along x, w long, spilling over the front (+z)
export function bougainRow(f, x, y, z, w, dir = 1) { const n = Math.max(2, Math.round(w / .62)), cols = ['#e0459a', '#f06db0', '#cf3c98', '#ff8a5e']; for (let i = 0; i < n; i++) { const X = x + ((i + .5) / n - .5) * w; f.add(G.ball(0), i % 2 ? '#4f9f4a' : '#62b153', [X, y + .16, z], { s: [.42, .3, .34] }); for (let k = 0; k < 6; k++) { const a = i * 1.7 + k * GA; f.add(OCT(), cols[(i + k) % 4], [X + cos(a) * .3, y + .32 - k * .1, z + dir * (.12 + k * .05) + sin(a) * .1], { s: [.17, .12, .15], r: [0, a, 0], j: .06 }); } } }
// ground that must stay free of plants: [x0, x1, z0, z1]. Buildings can push to it before plantTrees runs.
export const KEEP_CLEAR = [[63, 69, -11, 15]];
export const planted = {}; // kind -> [[x, z, size]], filled by plantTrees; use it to find the nearest real specimen
export const nearestPlant = (id, x, z) => (planted[id] || []).reduce((b, t) => { const d = hypot(t[0] - x, t[1] - z); return !b || d < b.d ? { x: t[0], z: t[1], s: t[2], d } : b; }, null);
