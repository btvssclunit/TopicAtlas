// Singapore: estate, hawker centre, viaduct, bay, and everything beyond the playable edge. All shapes are original and built in code.
import { T, U, G as G0, Paint as Paint0, MAT, soft, rnd, reseed, clamp, bendAt } from './core.js?v=12260953';
import { groundAt, pathAt, deckAt, PATHS, SPOT, FLAT } from './world.js?v=12260953';
import { circles, boxes, movers } from './props.js?v=12260953';

export const C = { cream: '#fff3d9', wall: '#fbe9c8', red: '#e2604d', coral: '#f0846a', teal: '#3fb3ac', blue: '#5aa6dc', navy: '#3f5f8a', gold: '#f7c04a', wood: '#c08a57', dark: '#8a5f3e', stone: '#d9d0bf', stone2: '#b9b1a2', green: '#7ccb5c', green2: '#55ab55', pink: '#f7a3b6', lilac: '#b79fe6', white: '#fffaf0', tile: '#4f8f8a', brick: '#d98262', shade: '#8fa9a8', mag: '#e0559a', ink: '#4a3a33' };
const PI = Math.PI, cos = Math.cos, sin = Math.sin;

// a lighter rounded box: same look at this scale, about a third of the triangles; thin pieces are plain boxes
const bank = {}, flat = g => g.index ? g.toNonIndexed() : g;
function rbox(w, h, d, r = .08) {
  const lo = Math.min(w, h, d); r = Math.min(r, lo / 2.01); const key = [w, h, d, r].map(v => v.toFixed(2)).join();
  return bank[key] ||= (() => {
    if (lo < .13 || Math.max(w, h, d) < .35) return flat(new T.BoxGeometry(w, h, d));
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = new T.Vector3(), c = new T.Vector3();
    const m = (t, a) => [-H[a], -H[a] + r, H[a] - r, H[a]][Math.round((t + .5) * 3)];
    for (let i = 0; i < p.count; i++) { v.set(m(p.getX(i), 0), m(p.getY(i), 1), m(p.getZ(i), 2)); c.set(clamp(v.x, r - H[0], H[0] - r), clamp(v.y, r - H[1], H[1] - r), clamp(v.z, r - H[2], H[2] - r)); v.sub(c); if (v.lengthSq() < 1e-9) v.set(n.getX(i), n.getY(i), n.getZ(i)); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
    return flat(g);
  })();
}
export const G = { ...G0, rbox };
const V1 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), QQ = new T.Quaternion(), EE = new T.Euler();
export class Paint extends Paint0 {
  box(c, x, y, z, w, h, d, r = .08, o) { return this.add(rbox(w, h, d, r), c, [x, y + h / 2, z], o); }
  q(c, x, y, z, w, h, d, o) { return this.add(bank.unit ||= flat(new T.BoxGeometry(1, 1, 1)), c, [x, y + h / 2, z], { grad: [.94, 1.04], j: .015, ...o, s: [w, h, d] }); }
  bar(c, a, b, r, n = 6) { V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = V1.length(); EE.setFromQuaternion(QQ.setFromUnitVectors(UP, V1.normalize())); return this.add(G0.cyl(1, 1, n), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], { s: [r, l, r], r: [EE.x, EE.y, EE.z] }); }
}

/* ---------- one shared picture for every written board ---------- */
const words = []; export const TX = { x: 0, y: 0, z: 0, ry: 0 };
export function board(t, x, y, z, w, h, o = {}) { const c = cos(TX.ry), s = sin(TX.ry); words.push({ t, w, h, bg: C.teal, fg: '#fffaf0', ...o, x: TX.x + x * c + z * s, y: TX.y + y, z: TX.z - x * s + z * c, ry: TX.ry + (o.ry || 0) }); }
function buildBoards(scene) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), cell = {}, P = [], N = [], Q = [], R = 72; let cx = 0, cy = 0;
  for (const b of words) {
    const k = [b.t, b.bg, b.fg, (b.w / b.h).toFixed(1)].join(), w = Math.min(1000, Math.round(R * b.w / b.h));
    if (!cell[k]) { if (cx + w > 1024) { cx = 0; cy += R + 2; } g.fillStyle = b.bg; g.fillRect(cx, cy, w, R); const f = Math.min(R * .72, w * .86 / [...b.t].reduce((n, c) => n + (c < 'z' ? .6 : 1), 0)); g.font = `900 ${f}px "Noto Sans SC","PingFang SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b.fg; g.fillText(b.t, cx + w / 2, cy + R * .53); cell[k] = [cx + 1, cy + 1, cx + w - 1, cy + R - 1]; cx += w + 2; }
    const [u0, v0, u1, v1] = cell[k].map(v => v / 1024), c = cos(b.ry), s = sin(b.ry), at = (i, j) => { P.push(b.x + i * b.w / 2 * c, b.y + j * b.h / 2, b.z - i * b.w / 2 * s); N.push(s, 0, c); Q.push(i < 0 ? u0 : u1, 1 - (j < 0 ? v1 : v0)); };
    at(-1, -1); at(1, -1); at(1, 1); at(-1, -1); at(1, 1); at(-1, 1);
  }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const geo = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); geo.setAttribute('position', f(P, 3)); geo.setAttribute('normal', f(N, 3)); geo.setAttribute('uv', f(Q, 2));
  const m = new T.Mesh(geo, soft({ board: 1, see: 1 }, { vertexColors: false, map: t, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; scene.add(m);
}

/* ---------- a place: its own group, so it is skipped when off screen ---------- */
export function place(scene, x, z, fn, o = {}) {
  const p = new Paint(), g = new Paint(), f = new Paint(), grp = new T.Group(), ry = o.ry || 0, y = o.y ?? groundAt(x, z) - .02, n0 = circles.length, b0 = boxes.length; grp.position.set(x, y, z); grp.rotation.y = ry; Object.assign(TX, { x, y, z, ry });
  const A = (q, mat, pos, fn) => { const m = q.mesh(mat); m.position.set(...pos); m.userData = { x: pos[0], y: pos[1], z: pos[2] }; grp.add(m); movers.push({ m, fn, x, z, far: o.far }); return m; };
  fn(p, g, f, A); const add = (q, mat, sh) => { if (!q.p.length) return; const m = q.mesh(mat, sh); if (o.far) { m.castShadow = false; m.geometry.boundingSphere.radius += 45; } else m.geometry.boundingSphere.radius += 6; grp.add(m); };
  add(p, MAT.solid, true); add(g, MAT.glow, false); add(f, MAT.leaf, true); const c = cos(ry), s = sin(ry);
  for (let i = n0; i < circles.length; i++) { const [a, b] = circles[i]; circles[i][0] = x + a * c + b * s; circles[i][1] = z - a * s + b * c; }
  for (let i = b0; i < boxes.length; i++) { const q = boxes[i]; q[0] += x; q[1] += x; q[2] += z; q[3] += z; }
  Object.assign(TX, { x: 0, y: 0, z: 0, ry: 0 }); scene.add(grp); return grp;
}

/* ---------- planting pieces ---------- */
export const bloomBox = (p, f, x, y, z, w, d = .5, cols = [C.mag, C.pink, C.coral]) => { p.box(C.white, x, y, z, w, .34, d, .06); const n = Math.max(2, Math.round(Math.max(w, d) / .55)), al = w >= d; for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, X = x + (al ? t * w : 0), Z = z + (al ? 0 : t * d); f.ball(i % 2 ? C.green2 : C.green, X, y + .46, Z, [.36, .26, .34], {}, 0); f.ball(cols[i % cols.length], X + .1, y + .6, Z + .08, [.26, .19, .26], { j: .08 }, 0); f.ball(cols[(i + 1) % cols.length], X - .12, y + .4, Z + .22, [.2, .2, .16], { j: .08 }, 0); } };
const pot = (p, f, x, y, z, i = 0) => { p.cyl(i % 2 ? C.brick : C.teal, x, y, z, .2, .15, .32, {}, 8); f.ball(i % 3 ? C.green : C.green2, x, y + .5, z, [.26, .3, .26], {}, 0); if (i % 2) f.ball(i % 4 === 1 ? C.mag : C.gold, x + .06, y + .68, z + .08, .13, {}, 0); };
export const stoneTable = (p, x, z, list = circles) => { p.cyl(C.stone, x, 0, z, .3, .26, .7, {}, 10).cyl(C.cream, x, .7, z, .8, .8, .13, {}, 18); for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2) p.q(C.navy, x - .3 + (i % 4) * .2, .83, z - .3 + (i >> 2) * .2, .19, .012, .19); for (let i = 0; i < 4; i++) p.cyl(C.stone2, x + cos(i * 1.571 + .5) * 1.25, 0, z + sin(i * 1.571 + .5) * 1.25, .27, .24, .46, {}, 10); list.push([x, z, 1.4]); };

/* ---------- flats ---------- */
export function hdb(p, g, o) {
  const { x = 0, z = 0, w = 16, d = 4.4, F = 9, c = [C.coral, C.gold, C.teal], num = '', wall = '#fff2da', solid } = o, H = 1.6, vd = 2.9, top = vd + F * H, f = z + d / 2;
  p.q(wall, x, vd, z, w, F * H, d); p.q('#f0ddb8', x, 0, z, w + .6, .1, d + 1.6);
  const nc = Math.round(w / 3); for (let i = 0; i <= nc; i++) for (const s of [-1, 1]) { const X = x - w / 2 + .3 + i * (w - .6) / nc; p.q(C.white, X, 0, z + s * (d / 2 - .3), .5, vd, .5); if (!solid) circles.push([X, z + s * (d / 2 - .3), .34]); }
  const lx = x + (o.lift ?? w * .5 - 3.4); p.q(c[0], lx, 0, z, 2.6, top + 1.5, d + 1.5).q(wall, lx, top + 1.5, z, 3, .3, d + 1.9); if (!solid) boxes.push([lx - 1.3, lx + 1.3, z - d / 2 - .5, f + .75]);
  for (let k = 0; k < F; k++) {
    const y = vd + k * H, col = c[k % c.length]; p.q(C.shade, x, y + .6, f + .015, w - .3, H - .72, .05); p.q(col, x, y, f + .62, w, .66, .12); p.q(wall, x, y - .08, f + .34, w, .13, .7).q(C.white, x, y + .8, f + .62, w, .06, .06);
    const n = Math.round(w / 2); for (let i = 0; i < n; i++) { const X = x - w / 2 + 1 + i * (w / n); p.q('#bfe0e6', X, y + .55, z - d / 2 - .02, .95, .7, .06); if (Math.abs(X - lx) < 1.5) continue; p.q([C.wood, C.teal, C.brick, C.navy][(i * 3 + k) % 4], X - .4, y + .1, f + .06, .5, 1.12, .06); ((i * 5 + k * 3) % 3 ? g : p).q((i * 5 + k * 3) % 3 ? '#ffe9ab' : C.navy, X + .35, y + .62, f + .06, .66, .52, .06);
      if ((i * 7 + k * 5) % 6 === 0) p.ball(C.green, X + .1, y + .76, f + .55, [.3, .2, .18], {}, 0).ball(C.mag, X + .25, y + .84, f + .6, .12, {}, 0);
      if ((i * 3 + k * 7) % 5 === 1) { p.bar(C.wood, [X, y + .72, f + .6], [X, y + .8, f + 2.1], .035, 5); for (let j = 0; j < 3; j++) p.q([C.red, C.white, C.blue, C.gold, C.pink][(i + k + j) % 5], X, y + .12 + (j % 2) * .12, f + .95 + j * .42, .05, .6 - (j % 2) * .12, .36); }
      if ((i + k) % 3 === 0) p.q(C.white, X + .75, y + .3, z - d / 2 - .18, .46, .4, .3); }
    p.q(C.white, x, y - .05, z - d / 2 - .04, w, .1, .12);
    for (const s of [-1, 1]) p.q(c[(k + (s > 0 ? 1 : 0)) % c.length], x + s * (w / 2 + .03), y, z - d / 2 + d * (.28 + .1 * (k % 3)), .06, H, d * (.5 + .2 * (k % 3)));
  }
  p.q(C.white, x, top, z, w + .3, .4, d + .5); for (const s of [-1, 1]) p.q(C.stone, x + s * w * .2, top + .4, z - .3, 2.4, .9, 1.8).q(C.teal, x + s * w * .2, top + 1.3, z - .3, 2.6, .14, 2);
  if (num) { board(num, lx, top + .2, z + d / 2 + .79, 2.2, 1.3, { bg: C.white, fg: C.ink }); board(num, lx, 2.2, z + d / 2 + .79, 1.7, 1, { bg: C.white, fg: C.ink }); for (const s of [-1, 1]) board(num, x + s * (w / 2 + .09), top - 2.6, z, 2.8, 1.7, { bg: C.white, fg: C.ink, ry: s * PI / 2 }); }
}
export const letterbox = (p, x, z, list = circles) => { p.q(C.stone2, x, .35, z, 2.3, 1.35, .4); for (let i = 0; i < 18; i++) p.q(i % 5 === 2 ? C.gold : '#cfe3e2', x - .92 + (i % 6) * .37, .45 + (i / 6 | 0) * .4, z + .2, .33, .34, .05); list.push([x - .7, z, .45], [x + .7, z, .45]); };

/* ---------- shelters and street things ---------- */
export function linkway(scene, x0, z0, x1, z1, col = C.teal) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), y = (groundAt(x0, z0) + groundAt(x1, z1)) / 2;
  place(scene, (x0 + x1) / 2, (z0 + z1) / 2, (p, g) => { p.box(C.white, 0, 2.95, 0, L, .16, 4.1, .05).q(col, 0, 2.9, 2.02, L, .3, .1).q(col, 0, 2.9, -2.02, L, .3, .1); const n = Math.max(1, Math.round(L / 3.4)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const X = -L / 2 + .3 + i * (L - .6) / n; p.q(C.white, X, -.6, s * 1.85, .17, 3.6, .17).bar(C.white, [X, 2.2, s * 1.85], [X, 2.95, s * 1.1], .05); circles.push([X, s * 1.85, .14]); if (s > 0) g.q('#fff2c0', X, 2.86, 0, .9, .06, .16); } }, { ry, y });
}
function bus(p, x, z, c = C.red) { p.box(c, x, .35, z, 7.6, 1.5, 2.1, .2).box(C.cream, x, 1.8, z, 7.5, 1.7, 2.06, .2).q(c, x, 3.42, z, 7.2, .14, 1.9); for (const s of [-1, 1]) for (const y of [1.05, 2.25]) p.q('#4b6b86', x, y, z + s * 1.045, 6.7, .68, .06); p.q('#4b6b86', x + 3.79, 1, z, .06, 1, 1.8).q('#4b6b86', x + 3.76, 2.2, z, .06, .8, 1.8); for (let i = -2; i < 3; i++) for (const s of [-1, 1]) p.q(C.cream, x + i * 1.35, 1, z + s * 1.06, .1, 2, .05); for (const X of [-2.3, 2.3]) for (const s of [-1, 1]) p.add(G.cyl(1, 1, 14), '#3b3b42', [x + X, .42, z + s * 1], { s: [.42, .22, .42], r: [PI / 2, 0, 0] }); }
export function supertree(p, g, f, x, z, h, c = C.mag) {
  const r = h * .33; p.add(G.lathe([[.95, 0], [.55, .12], [.42, .5], [.5, .72], [.95, .88], [1.35, .94]], 12), c, [x, 0, z], { s: [1, h, 1], grad: [.8, 1.1] });
  for (let i = 0; i < 14; i++) { const a = i * PI / 7, m = r * .55; p.bar(i % 2 ? c : C.lilac, [x + cos(a) * .48, h * .62, z + sin(a) * .48], [x + cos(a) * m, h * .9, z + sin(a) * m], .07, 5).bar(i % 2 ? c : C.lilac, [x + cos(a) * m, h * .9, z + sin(a) * m], [x + cos(a) * r, h, z + sin(a) * r], .06, 5); }
  p.add(G.torus(1, .025), c, [x, h, z], { s: r, r: [PI / 2, 0, 0] }).add(G.torus(1, .03), C.lilac, [x, h * .9, z], { s: r * .55, r: [PI / 2, 0, 0] }); g.add(G.torus(1, .022), '#ffd6f0', [x, h * .955, z], { s: r * .78, r: [PI / 2, 0, 0] }).add(G.torus(1, .05), '#fff0a8', [x, h * .3, z], { s: .56, r: [PI / 2, 0, 0] });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .3 + (i / 26) * h * .72, q = .5 + (y < 1.5 ? .25 : 0); f.ball([C.green, C.green2, '#a2d95f', C.mag, C.green, C.gold][i % 6], x + cos(a) * q, y, z + sin(a) * q, [.36, .42, .36], { j: .07 }, 0); } circles.push([x, z, 1]);
}
const durian = (p, g, x, z, rx, ry, rz) => { p.add(G.dome(), '#9db9b4', [x, 1, z], { s: [rx, ry, rz], grad: [.8, 1.1] }); g.q('#ffe9ab', x, .9, z + rz * .72, rx * 1.1, .8, .1); for (let j = 0; j < 9; j++) { const e = .1 + j * .155, n = Math.round(26 * cos(e)) + 3; for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * PI * 2, X = cos(a) * cos(e), Z = sin(a) * cos(e), l = 1.03; p.add(G.cyl(0, 1, 4), (i + j) % 3 ? '#e2c16f' : '#f2d88f', [x + X * rx * l, 1 + sin(e) * ry * l, z + Z * rz * l], { s: [.34, .62, .34], r: [0, -a, e - PI / 2], grad: [.8, 1.12] }); } } };

/* ---------- viaducts ---------- */
const curve = (L, shut) => new T.CatmullRomCurve3(L.map(a => new T.Vector3(a[0], 0, a[1])), shut);
const LOOP = curve([[12, -14], [4, -5], [8, 3.4], [20, 5], [35, 4.6], [45, -1], [45, -21], [36, -26], [20, -21]], true), FAR = curve([[-300, -120], [-215, -46], [-160, 34], [-138, 92], [-86, 124], [-24, 112], [36, 88], [92, 66], [148, 62], [240, 96], [330, 70]], false);
function track(p, L, n, y, o = {}) { const a = new T.Vector3(), b = new T.Vector3(); for (let i = 0; i < n; i++) { L.getPointAt(i / n, a); L.getPointAt((i + 1) / n, b); const l = a.distanceTo(b) + .2, r = Math.atan2(-(b.z - a.z), b.x - a.x), X = (a.x + b.x) / 2, Z = (a.z + b.z) / 2, nx = sin(r), nz = cos(r), w = o.w || 3; p.q(C.cream, X, y - .5, Z, l, .5, w, { r: [0, r, 0] }).q(C.stone2, X, y - 1, Z, l, .55, w * .45, { r: [0, r, 0] }); for (const s of [-1, 1]) p.q(o.c || C.white, X + nx * s * w / 2, y - .4, Z + nz * s * w / 2, l, .85, .16, { r: [0, r, 0] }); if (i % (o.every || 3) === 0) { p.add(G.cyl(1, 1, 10), C.cream, [a.x, y / 2 - 1.5, a.z], { s: [.55, y + 1.4, .55] }).q(C.cream, a.x, y - 1.35, a.z, 1.5, .5, w * .9, { r: [0, r, 0] }); if (!o.far) circles.push([a.x, a.z, .7]); } } }
function train(scene, L, y, o) {
  const p = new Paint(), len = o.len; p.box(C.white, 0, .25, 0, len, 1.75, 1.7, .22).q(o.c, 0, .5, .87, len - .3, .3, .05).q(o.c, 0, .5, -.87, len - .3, .3, .05).q('#4b6b86', 0, 1.05, .87, len - .9, .6, .05).q('#4b6b86', 0, 1.05, -.87, len - .9, .6, .05).q(C.stone2, 0, 2, 0, len * .5, .18, 1).q('#4b6b86', len / 2, .95, 0, .05, .75, 1.3).q('#3b3b42', 0, 0, 0, len * .8, .3, 1.2);
  const m = new T.InstancedMesh(p.geometry(), MAT.solid, o.n); m.frustumCulled = false; scene.add(m); const a = new T.Vector3(), t = new T.Vector3(), mt = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), S = L.getLength(), ease = w => (w < .12 ? w * w / .24 : w > .88 ? .88 - (1 - w) ** 2 / .24 : w - .06) / .88;
  movers.push({ m, x: 0, z: 0, far: 1, fn: (ob, tm) => { const k = (tm / o.time) % 1, s = o.stop == null ? k : o.stop + ease(clamp(k / .84)); // speeds up, slows into the station, waits
    for (let i = 0; i < o.n; i++) { const u = (((s - i * (len + .25) / S) % 1) + 1) % 1; L.getPointAt(u, a); L.getTangentAt(u, t); a.y = y + .02 * sin(tm * 9 + i); q.setFromEuler(EE.set(sin(tm * 2.3 + i) * .008, Math.atan2(-t.z, t.x), 0)); ob.setMatrixAt(i, mt.compose(a, q, one)); } ob.instanceMatrix.needsUpdate = true; } });
}

/* ---------- far world: towns, roads, ships and a plane outside the playable edge ---------- */
function beyond(scene) {
  reseed(404); const flats = new Paint(), tower = new Paint(), isle = new Paint(), m4 = new T.Matrix4(), q = new T.Quaternion(), c3 = new T.Color();
  flats.q('#fff6e6', 0, 0, 0, 14, 17, 4); for (let k = 0; k < 9; k++) flats.q('#f4a58c', 0, 2.4 + k * 1.6, 2.05, 14, .6, .3).q('#8fa9b4', 0, 3.05 + k * 1.6, 2, 13.4, .8, .1).q('#a9c0c6', 0, 3 + k * 1.6, -2, 13, .7, .1); flats.q('#ef9078', 4.4, 0, 0, 2.4, 18.6, 5).q('#ffd98a', -7.05, 0, 0, .12, 17, 2.4).q('#ffd98a', 7.05, 0, 0, .12, 17, 2.4).q('#d8cfbe', -2, 17, 0, 4, 1.1, 2.4);
  tower.q('#f6fbff', 0, 0, 0, 5.6, 26, 5.6); for (let k = 0; k < 15; k++) tower.q('#86bcd0', 0, 1.2 + k * 1.65, 0, 5.72, .95, 5.72); tower.q('#fff6e6', 0, 26, 0, 4, 1.4, 4).q('#f4c56c', 0, 27.4, 0, 1, 2, 1);
  isle.add(G.cyl(.92, 1, 26), '#e9dcc0', [0, -.2, 0], { s: [1, 1.6, 1] }).add(G.cyl(1, 1, 26), '#8fce69', [0, .7, 0], { s: [.94, .3, .94] }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .4 + (i % 5) * .1; isle.ball(i % 2 ? '#6fbf5a' : '#86cf66', cos(a) * r, 1.5, sin(a) * r, [.085, 1.5, .085], {}, 0); }
  const F = [], W = [], I = [], town = (x, z, r, n, kind) => { I.push([x, z, r]); const near = []; for (let i = 0; near.length < n && i < n * 30; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * .74, X = x + cos(a) * d * .92, Z = z + sin(a) * d; if (near.some(b => Math.abs(b[0] - X) < (kind ? 7.4 : 15.6) && Math.abs(b[1] - Z) < 8)) continue; near.push([X, Z]); (kind ? W : F).push([X, Z, .75 + rnd() * .55, kind ? .7 + rnd() * .8 : .8 + rnd() * .5]); } };
  // three depths: just offshore, middle distance, far
  town(-152, -26, 17, 4); town(-150, 62, 15, 3); town(-116, 118, 17, 4); town(-30, 128, 18, 4); town(66, 92, 17, 4); town(144, 38, 14, 5, 1); town(-52, -72, 13, 3); town(150, -28, 15, 5, 1);
  town(-188, 20, 24, 9); town(-172, -74, 22, 8); town(-160, 118, 24, 9); town(-74, 158, 25, 10); town(22, 134, 24, 9); town(104, 112, 24, 9); town(178, 78, 24, 12, 1); town(186, -4, 26, 16, 1); town(-98, -84, 20, 7);
  town(-240, -40, 34, 15); town(-232, 76, 34, 15); town(-140, 200, 34, 14); town(-10, 196, 36, 15); town(110, 186, 34, 14); town(216, 132, 34, 18, 1); town(244, 30, 38, 24, 1);
  const inst = (pt, L, f, tint) => { const m = new T.InstancedMesh(pt.geometry(), MAT.far, L.length); L.forEach((v, i) => { m.setMatrixAt(i, f(v)); if (tint) m.setColorAt(i, c3.set(tint[i % tint.length])); }); m.frustumCulled = false; scene.add(m); };
  const tints = ['#ffffff', '#fff0d4', '#dff3ef', '#ffe3d6', '#e6ecff', '#f3f7d8']; q.identity();
  inst(flats, F, v => m4.compose(new T.Vector3(v[0], .9, v[1]), q, new T.Vector3(v[2], v[3], 1)), tints); inst(tower, W, v => m4.compose(new T.Vector3(v[0], .9, v[1]), q, new T.Vector3(v[2], v[3], v[2])), tints); inst(isle, I, v => m4.compose(new T.Vector3(v[0], 0, v[1]), q, new T.Vector3(v[2], 1, v[2])));
  // expressway and train line that run out of sight on one long viaduct
  const p = new Paint(); track(p, FAR, 130, 6.5, { w: 8, every: 3, far: 1, c: C.gold }); const via = p.mesh(MAT.far, false); via.frustumCulled = false; scene.add(via); train(scene, FAR, 6.7, { len: 7, n: 6, time: 70, c: C.red });
  const car = new Paint(); car.box('#ffffff', 0, .3, 0, 2.6, .7, 1.3, .1).box('#7d95a5', -.1, .95, 0, 1.5, .55, 1.15, .1).q('#3b3b42', 0, .05, 0, 2, .3, 1.36); const N = 34, cars = new T.InstancedMesh(car.geometry(), MAT.far, N), a = new T.Vector3(), t = new T.Vector3(), one = new T.Vector3(1.2, 1.2, 1.2); for (let i = 0; i < N; i++) cars.setColorAt(i, c3.set([C.red, C.white, C.teal, C.gold, C.blue, C.coral][i % 6])); cars.frustumCulled = false; scene.add(cars);
  movers.push({ m: cars, x: 0, z: 0, far: 1, fn: (o, tm) => { for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, u = ((i / N + s * tm / (95 + i % 5)) % 1 + 1) % 1; FAR.getPointAt(u, a); FAR.getTangentAt(u, t); a.x += -t.z * s * 2.7; a.z += t.x * s * 2.7; a.y = 6.6; q.setFromEuler(EE.set(0, Math.atan2(-t.z, t.x) + (s < 0 ? PI : 0), 0)); o.setMatrixAt(i, m4.compose(a, q, one)); } o.instanceMatrix.needsUpdate = true; } });
  const ship = c => { const b = new Paint(); b.box(c, 0, -.8, 0, 20, 3, 5, .5).q(C.white, 0, 2, 0, 20.2, .3, 5.1).q(C.white, -7.6, 2.2, 0, 3, 5, 4.4).q('#4b6b86', -6.05, 5.6, 0, .1, .9, 4).cyl(C.gold, -8.2, 7, 0, .6, .6, 1.8, {}, 10); for (let i = 0; i < 24; i++) b.q([C.red, C.teal, C.gold, C.blue, C.coral, C.green][(i * 5 + (i >> 3)) % 6], -4.4 + (i % 8) * 1.75, 2.3 + (i >> 3) * 1.3, 0, 1.65, 1.22, 4 - (i % 3) * .1); return b; };
  [[-112, 104, C.navy], [-52, 104, C.red], [40, 70, C.teal], [130, 2, C.red], [-134, 8, C.navy]].forEach(([x, z, c], i) => { const m = ship(c).mesh(MAT.far, false); m.geometry.boundingSphere.radius += 40; m.scale.setScalar(.62); m.position.set(x, 0, z); m.userData = { x, y: 0, z }; scene.add(m); movers.push({ m, x, z, far: 1, fn: (o, tm) => { const w = i > 2 ? 1 : 0, k = sin(tm * .02 + i * 2) * 13; o.position.set(x + (w ? 0 : k), .1 + sin(tm * .8 + i) * .12, z + (w ? k : 0)); o.rotation.set(sin(tm * .6 + i) * .015, w ? PI / 2 : 0, sin(tm * .5 + i) * .012); } }); });
  const pl = new Paint(); pl.add(G.cap(1, 9), C.white, [0, 0, 0], { r: [0, 0, PI / 2] }).q(C.white, 0, -.3, 0, 2.2, .2, 13).q(C.white, -5, .2, 0, 1.2, .16, 5).add(G.rbox(1.7, 2.8, .2, .06), C.coral, [-5.2, 1.9, 0], { r: [0, 0, .3] }).q(C.navy, 1, .3, 0, 7, .3, 2.02); const pm = pl.mesh(MAT.body, false); pm.frustumCulled = false; scene.add(pm);
  movers.push({ m: pm, x: 0, z: 0, far: 1, fn: (o, tm) => { const k = (tm / 62) % 1, x = 210 - k * 420, z = 40 - k * 90; o.position.set(x, 62 + bendAt(x, z) * .6 + 16 * k, z); o.rotation.set(0, PI - .21, -.06); } });
}

/* ---------- street things seen on neighbourhood paths: drain gratings, slatted benches on concrete, green bins ---------- */
function streets(scene) {
  const seats = [], far = (x, z, r) => Object.values(SPOT).every(s => Math.hypot(x - s[0], z - s[1]) > r) && FLAT.every(q => Math.abs(x - q[0]) > q[2] + 1.4 || Math.abs(z - q[1]) > q[3] + 1.4) && !(x > -43 && x < 4 && z > -26 && z < 25);
  place(scene, 0, 0, p => { let run = 5; for (const L of PATHS) for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, ry = Math.atan2(-v, u);
    for (let k = 3; k < l - 3; k += 1) { run++; const X = a + u * k, Z = b + v * k, s = run % 2 ? 1 : -1; if (Z < -33) continue;
      if (run > 7) { const x = X - v * s * .78, z = Z + u * s * .78, y = groundAt(x, z); if (y > .8 && deckAt(x, z) < 0 && far(x, z, 3)) { run = run % 2; const o = { r: [0, ry, 0] }; p.q('#8d877b', x, y - .05, z, 1.15, .085, .46, o); for (let j = -3; j < 4; j++) p.q('#4f4c47', x + u * j * .145, y + .02, z + v * j * .145, .07, .03, .36, o); } }
      if ((k | 0) % 6 === 4) for (const e of [1, -1]) { const x = X - v * e * 3, z = Z + u * e * 3; if (seats.length < 14 && groundAt(x, z) > .95 && Math.abs(groundAt(x - 1, z) - groundAt(x + 1, z)) < .5 && pathAt(x, z) > 2.7 && far(x, z, 8.5) && seats.every(q => Math.hypot(q[0] - x, q[1] - z) > 15) && circles.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + 1.7)) { seats.push([x, z, ry + (e > 0 ? PI : 0)]); break; } } } } }, { y: 0, far: 1 });
  place(scene, 0, 0, p => seats.forEach(([x, z, ry], i) => { // one mesh for all of them, so they cost a single draw
    const cs = cos(ry), sn = sin(ry), y = groundAt(x, z), o = { r: [0, ry, 0] }, at = (X, Z) => [x + X * cs + Z * sn, z - X * sn + Z * cs], q = (c, X, Y, Z, w, h, d) => { const a = at(X, Z); p.q(c, a[0], y + Y, a[1], w, h, d, o); };
    q('#c3bcae', 0, -.06, 0, 2.7, .12, 1.3); for (const s of [-1, 1]) { q('#5b5a58', s * .75, .05, -.05, .09, .48, .5); q('#5b5a58', s * .75, .5, -.3, .09, .55, .08); circles.push([...at(s * .5, -.05), .42]); } for (let k = 0; k < 3; k++) { q('#a8693f', 0, .52, .14 - k * .17, 1.9, .06, .13); q('#a8693f', 0, .66 + k * .15, -.33, 1.9, .11, .05); }
    if (i % 2 === 0) { const a = at(1.75, 0); p.cyl('#1f8a63', a[0], y, a[1], .29, .27, .95, {}, 12).cyl('#17694c', a[0], y + .95, a[1], .33, .3, .14, {}, 12); q('#123f31', 1.75, .68, .27, .3, .14, .06); circles.push([...a, .34]); } }), { y: 0 });
}

/* ---------- everything inside, except the school (js/campus.js) ---------- */
export const DOORS = { istana: [66, -17.6], club: [54, 28.8], gym: [-84, 71.8] };
export function buildSingapore(scene) {
  if (!MAT.far) { MAT.far = soft({ plain: 1, far: 1 }); const before = MAT.far.onBeforeCompile; // distant towns keep their colour: haze stops at two thirds
    MAT.far.onBeforeCompile = s => { before(s); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(smoothstep(fogNear, fogFar, vFogDepth) * .8, .56));'); }; }
  reseed(808);
  /* 个人: gym, playground, park connector, community garden */
  place(scene, -84, 68.6, (p, g, f) => {
    p.box('#fff2da', 0, 0, 0, 9, 4.4, 5.6, .15).box(C.teal, 0, 4.3, .2, 9.8, .4, 6.6, .12).q(C.coral, -3.5, 0, 2.9, 1.6, 5.4, .5).q(C.gold, -2.5, 0, 2.86, .3, 4.9, .4); g.q('#bfeef0', 1.6, .5, 2.83, 5.2, 2.2, .06); for (let i = 0; i < 5; i++) p.q(C.white, -1 + i * 1.3, .4, 2.88, .1, 2.4, .08); p.q(C.navy, 0, .05, 2.87, 1.9, 2.5, .1); g.q('#d9f7f4', -.42, .2, 2.94, .74, 2.2, .05).q('#d9f7f4', .42, .2, 2.94, .74, 2.2, .05);
    for (const s of [-1, 1]) { p.q(C.teal, s * 4.52, 0, 0, .06, 1, 5.3).q(C.gold, s * 4.53, 1, 0, .06, .18, 5.3); for (let i = 0; i < 3; i++) g.q('#bfeef0', s * 4.52, 1.8, -1.6 + i * 1.6, .06, 1.5, 1.2); board('健身房', s * 4.58, .5, 0, 2.6, .8, { bg: C.teal, ry: s * PI / 2 }); }
    board('健身房', 1.2, 3.55, 2.86, 3.6, 1, { bg: C.teal }); p.bar(C.stone2, [2.6, .95, 3.5], [4.2, .95, 3.5], .05); for (const s of [2.7, 4.1]) p.add(G.cyl(1, 1, 14), C.navy, [s, .95, 3.5], { s: [.42, .16, .42], r: [0, 0, PI / 2] }); p.q(C.stone2, 3.4, 0, 3.5, .5, .9, .3); bloomBox(p, f, -3.4, 0, 3.7, 2.2); boxes.push([-4.6, 4.6, -2.9, 2.95]); circles.push([3.4, 3.5, .8], [-3.4, 3.7, .9]);
  });
  place(scene, -63, 65, (p, g, f) => {
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) p.cyl(C.gold, x, 0, z, .12, .12, 4, {}, 8); p.box(C.blue, 0, 1.6, 0, 2.6, .18, 2.6, .05).add(G.cyl(0, 1, 4), C.coral, [0, 4.6, 0], { s: [2.2, 1.3, 2.2], r: [0, PI / 4, 0] }).box(C.red, 0, 1.8, -1.2, 2.4, .7, .1, .04);
    p.add(rbox(1, .14, 3.3, .05), C.gold, [0, .95, 2.65], { r: [.52, 0, 0] }); for (const s of [-.5, .5]) p.add(rbox(.13, .4, 3.3, .05), C.red, [s, 1.05, 2.65], { r: [.52, 0, 0] }); for (let i = 0; i < 5; i++) p.bar(C.lilac, [-2.3 + i * .22, .2 + i * .34, -.5], [-2.3 + i * .22, .2 + i * .34, .5], .05);
    p.bar(C.lilac, [-2.4, 0, -.5], [-1.2, 1.9, -.5], .06).bar(C.lilac, [-2.4, 0, .5], [-1.2, 1.9, .5], .06); circles.push([0, 0, 1.7], [0, 2.6, .7], [0, 3.6, .6], [-2, 0, .7]); for (const [x, c] of [[3.2, C.red], [3.9, C.teal]]) { p.cyl(C.stone2, x, 0, x - 5, .14, .1, .5, {}, 8).ball(c, x, .85, x - 5, [.28, .3, .55]).bar(C.white, [x - .3, 1.15, x - 4.8], [x + .3, 1.15, x - 4.8], .04); circles.push([x, x - 5, .45]); }
  });
  place(scene, -69.3, 57.5, p => { p.cyl(C.green2, 0, 0, 0, .09, .09, 2.7, {}, 8).box(C.green2, 0, 2.2, 0, 2.1, .7, .14, .06); board('公园连道', 0, 2.55, .08, 1.95, .58, { bg: '#2f9e62' }); board('公园连道', 0, 2.55, -.08, 1.95, .58, { bg: '#2f9e62', ry: PI }); circles.push([0, 0, .14]); });
  place(scene, -47.5, 57.8, (p, g, f) => { for (let i = 0; i < 4; i++) { const x = (i % 2) * 2.6, z = (i >> 1) * 2; p.box(C.brick, x, 0, z, 2, .5, 1, .06).q('#7a5a42', x, .45, z, 1.8, .08, .8); for (let k = 0; k < 5; k++) { f.ball(k % 2 ? C.green : '#9bd65f', x - .7 + k * .35, .72, z, [.24, .28, .3], {}, 0); if (i % 2) f.ball([C.red, C.gold][i >> 1], x - .7 + k * .35, .86, z + .2, .1, {}, 0); } boxes.push([x - 1, x + 1, z - .5, z + .5]); } p.q(C.dark, 1.3, 0, -1.06, .12, 1.3, .08).q(C.wood, 1.3, 1.1, -1.06, 2.2, .7, .06); board('社区园圃', 1.3, 1.45, -1.02, 2.1, .6, { bg: '#2f9e62' }); });
  /* 家庭: three blocks with open void decks */
  const estate = (x, z, o, fn) => place(scene, x, z, (p, g, f) => { hdb(p, g, o); fn(p, g, f); });
  estate(-93, -27.5, { w: 18, F: 11, c: [C.coral, C.gold, '#ffd9a0'], num: '108' }, (p, g, f) => { stoneTable(p, -3.8, -.1); letterbox(p, 0, -1.2); for (let i = 0; i < 6; i++) pot(p, f, -8 + i * .8, .1, 3.2, i); bloomBox(p, f, .5, 0, 3.6, 5); circles.push([-6, 3.2, .4], [-7.5, 3.2, .5], [-.8, 3.6, .5], [.6, 3.6, .5], [2, 3.6, .5]); });
  estate(-75, -29, { w: 14, F: 14, c: [C.teal, '#a5dcd4', C.gold], num: '112', lift: -3.6 }, (p, g, f) => { stoneTable(p, 2.6, 0); bloomBox(p, f, 3, 0, 3.5, 5); circles.push([1.4, 3.5, .5], [3, 3.5, .5], [4.6, 3.5, .5]); });
  estate(-67.5, 1.6, { w: 15, F: 7, c: [C.lilac, C.pink, C.gold], num: '116' }, (p, g, f) => { stoneTable(p, -4.6, 0); stoneTable(p, -.8, 0); board('便利店', -.8, 2.62, 2.26, 2.6, .56, { bg: C.red }); p.q(C.red, -.8, 2.32, 2.2, 2.7, .6, .08); for (let i = 0; i < 5; i++) pot(p, f, -6.8 + i * .9, .1, 3.1, i + 1); circles.push([-6, 3.1, .4], [-4.6, 3.1, .5], [-3.6, 3.1, .35]); });
  linkway(scene, -86, -3, -76.5, -6.2, C.coral);
  place(scene, -98.5, 7.5, (p, g, f) => { board('邻里公园', 0, 1.25, .1, 2.6, .7, { bg: '#2f9e62' }); p.box(C.stone, 0, 0, 0, 3.2, 1.7, .16, .06); bloomBox(p, f, 0, 0, .5, 3.4); circles.push([-1, .3, .6], [0, .3, .6], [1, .3, .6]); });
  /* 社区: market, club, bus stop, overhead bridge, viaduct with a moving train */
  place(scene, 36, 13, (p, g) => { p.box(C.cream, 0, 0, -1.6, 9.4, 3, 1.4, .1); for (const x of [-4.4, -1.5, 1.5, 4.4]) { p.q(C.white, x, 0, 1.9, .26, 3.1, .26); circles.push([x, 1.9, .2]); } for (let k = 0; k < 3; k++) { const x = -3.1 + k * 3.1; p.add(rbox(3, .2, 2.9, .06), k % 2 ? C.gold : C.teal, [x, 3.7, 1], { r: [.34, 0, 0] }).add(rbox(3, .2, 2.9, .06), k % 2 ? '#ffd678' : '#64c6bf', [x, 3.7, -1.6], { r: [-.34, 0, 0] }); p.box(C.white, x, 0, .3, 2.6, .8, 1, .08); g.q('#ffe9ab', x, 1.1, -.86, 2.4, 1.2, .06); for (let i = 0; i < 9; i++) p.ball([[C.red, C.gold, C.coral], ['#8fd062', C.green2, C.lilac], ['#9fc4d8', '#f2a78f', '#cfe0e8']][k][i % 3], x - 1 + (i % 5) * .5, .92, .1 + (i > 4 ? .42 : 0), [.23, .16, .2], {}, 1); } boxes.push([-4.7, 4.7, -2.4, .85]); board('巴刹', 0, 3.02, 2.44, 2.4, .8, { bg: C.red }); p.q(C.red, 0, 2.6, 2.36, 2.5, .85, .1); });
  place(scene, 54, 26, (p, g, f) => { p.box('#fff2da', 0, 0, 0, 11, 6.2, 5.2, .16).box(C.coral, -4, 0, .35, 3.2, 7.6, 5.2, .16).box(C.white, 0, 6.1, 0, 11.4, .4, 5.8, .1).box(C.teal, 1.8, 2.9, 3, 7, .3, 1.9, .08).q(C.gold, 1.8, 6.5, .2, 6.6, .6, 4.6); for (const x of [-1.5, 5]) p.cyl(C.white, x, 0, 3.7, .14, .14, 2.9, {}, 8); circles.push([5, 3.7, .2], [-1.5, 3.7, .2]); for (let i = 0; i < 4; i++) g.q('#bfeef0', -.9 + i * 1.75, 4, 2.62, 1.3, 1.5, .06); p.q(C.navy, 0, .05, 2.62, 2.3, 2.5, .08); for (const s of [-.52, .52]) g.q('#d9f7f4', s, .2, 2.68, .92, 2.2, .05); g.q('#ffe9ab', 3.4, .9, 2.62, 2.6, 1.3, .06); for (let i = 0; i < 5; i++) p.q([C.gold, C.cream, C.teal, C.cream, C.gold][i], -4, 4.2 + i * .55, 2.97, 2.4, .5, .06);
    p.q(C.red, 1.9, 2.75, 3.94, 5.4, 1, .1); board('民众俱乐部', 1.9, 3.25, 4.02, 5.2, .92, { bg: C.red }); boxes.push([-5.6, 5.6, -2.7, 2.7]); circles.push([-4, 2.4, .8]); bloomBox(p, f, -4, 0, 3.5, 2.8); circles.push([-4.6, 3.5, .5], [-3.4, 3.5, .5]); });
  place(scene, 35, 33.4, (p, g) => { for (const x of [-2.6, 2.6]) { p.q(C.white, x, 0, -.5, .16, 2.8, .16); circles.push([x, -.5, .2]); } p.box(C.teal, 0, 2.7, 0, 6.2, .2, 2.2, .08).box(C.wood, 0, .5, -.4, 3.6, .1, .45, .03).q(C.dark, -1.4, 0, -.4, .12, .5, .3).q(C.dark, 1.4, 0, -.4, .12, .5, .3); g.q('#fff6d8', 0, .95, -.68, 3.4, 1.2, .06); circles.push([-1, -.4, .5], [0, -.4, .5], [1, -.4, .5]); p.cyl(C.stone2, 3.8, 0, .3, .06, .06, 2.8, {}, 6); circles.push([3.8, .3, .1]); for (const s of [0, PI]) { board('巴士站', 0, 2.9, s ? -1.14 : 1.14, 1.9, .5, { bg: C.navy, ry: s }); board('18', 3.8, 2.5, s ? .2 : .4, .8, .8, { bg: C.gold, fg: C.ink, ry: s }); } p.q(C.navy, 0, 2.62, 0, 2, .56, 2.24); bus(p, 0, 2.7); boxes.push([-3.9, 3.9, 1.6, 3.8]); });
  linkway(scene, 6.4, 20.6, 11.4, 25.7, C.gold);
  place(scene, 49, 13.6, (p, g, f) => { // overhead bridge covered in bougainvillea
    p.box(C.cream, 0, 4.1, 0, 2.6, .4, 12, .08); for (const s of [-1, 1]) { bloomBox(p, f, s * 1.45, 4.4, 0, .5, 11.8); p.q(C.teal, s * 1.15, 5.3, 0, .08, .08, 12); p.box(C.cream, 0, 0, s * 5, 1, 4.1, 1, .1); circles.push([0, s * 5, .75]); for (let i = 0; i < 9; i++) p.q(C.stone, 1.6 + i * .62, 3.9 - i * .46, s * 5.1, .7, .2, 1.7); p.bar(C.teal, [1.4, 5.2, s * 5.95], [7, .95, s * 5.95], .06).bar(C.cream, [1.2, 3.7, s * 5.1], [6.8, -.4, s * 5.1], .22); for (let i = 0; i < 5; i++) circles.push([4 + i * .7, s * 5.1, .8]); } p.box(C.white, 0, 6.9, 0, 3, .14, 12, .05); for (const z of [-5.6, -2, 2, 5.6]) for (const s of [-1, 1]) p.q(C.white, s * 1.2, 4.4, z, .1, 2.5, .1); }, { ry: .709 });
  place(scene, 0, 0, p => { track(p, LOOP, 72, 7.4, { every: 4 }); }, { y: 0 });
  let stop = 0, best = 1e9; const v = new T.Vector3(); for (let i = 0; i < 400; i++) { LOOP.getPointAt(i / 400, v); const d = Math.hypot(v.x - 42, v.z - 3); if (d < best) { best = d; stop = i / 400; } } train(scene, LOOP, 7.5, { len: 5, n: 4, time: 36, stop, c: C.red });
  place(scene, 33, 4.9, (p, g) => { for (const s of [-1, 1]) p.box(C.stone, 0, 7, s * 2.8, 15, .5, 2.1, .06).q(C.gold, 0, 7.5, s * 1.85, 15, .03, .16); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.q(C.white, -6.6 + i * 3.3, 7.5, s * 3.6, .22, 3, .22); for (const s of [-1, 1]) p.add(rbox(16, .22, 4.5, .08), C.white, [0, 10.9, s * 2.1], { r: [s * .16, 0, 0] }).q(C.teal, 0, 10.32, s * 4.32, 16, .3, .12); for (const x of [-6, 6]) for (const s of [-1, 1]) p.cyl(C.cream, x, -2, s * 3, .4, .4, 9, {}, 10); p.q(C.red, 0, 8.1, 3.86, 4.3, 1.25, .1); board('地铁站', 0, 8.72, 3.94, 4, 1.05, { bg: C.red }); g.q('#fff0c0', 0, 9.75, 2.7, 13, .08, .3); }, { y: 0 });
  /* 国家: the bay */
  place(scene, 66, -21, (p, g, f) => { // Istana: white, arcaded, on a lawn
    const w = C.white; p.box('#f3e7cf', 0, 0, .2, 13, .4, 6.4, .06).box(w, 0, .4, 0, 12.4, 5, 5.2, .08).box(w, 0, .4, .5, 4.6, 7.6, 5.4, .08).box(w, 0, 5.3, 0, 13, .35, 5.8, .06).box(w, 0, 7.9, .5, 5.2, .35, 6, .06).box(w, 0, 8.2, .5, 2.6, 1.7, 2.6, .08).add(G.cyl(0, 1, 4), '#8f9aa0', [0, 10.7, .5], { s: [2.2, 1.6, 2.2], r: [0, PI / 4, 0] }); for (const s of [-1, 1]) p.add(G.cyl(.55, 1, 4), '#8f9aa0', [s * 4.3, 6.2, 0], { s: [2.6, 1, 2.6], r: [0, PI / 4, 0] });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 11; i++) { const x = -5.5 + i * 1.1, y = .6 + k * 2.45, z = Math.abs(x) < 2.3 ? 3.22 : 2.62; if (!k && i === 5) continue; p.q('#7e9aa2', x, y, z, .66, 1.35, .05).add(G.cyl(1, 1, 12), '#7e9aa2', [x, y + 1.35, z], { s: [.33, .05, .33], r: [PI / 2, 0, 0] }).q(w, x + .55, y - .15, z + .14, .16, 2.25, .24); } for (let i = 0; i < 3; i++) g.q('#ffe9ab', -1.2 + i * 1.2, 5.9, 3.24, .7, 1.2, .05);
    p.q(C.dark, 0, .4, 3.25, 1.2, 2.2, .08).box('#f3e7cf', 0, 0, 3.6, 3, .22, 1, .04); p.cyl(w, 0, 9.9, .5, .05, .04, 4, {}, 6); board('总统府', 0, 3.05, 3.48, 1.9, .55, { bg: C.white, fg: C.ink }); boxes.push([-6.5, 6.5, -3, 3.1]); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) f.ball(i % 2 ? C.green : C.green2, s * (3.3 + i * .95), .55, 4.4, [.62, .55, .5], {}, 1); bloomBox(p, f, s * 5, 0, 5.2, 2.6); circles.push([s * 3.5, 4.5, .7], [s * 4.8, 4.7, .7], [s * 6, 4.7, .7]); } });
  const grove = [[93.5, -21, 11, C.mag], [91, -26, 8, '#c65fd0'], [103.5, -18, 9, '#d85a7f'], [103, -24, 13, C.mag], [108, -21, 8, '#c65fd0'], [76.5, -26, 10, C.mag]]; for (const [x, z, L] of [[92, -23, grove.slice(0, 2)], [105, -21, grove.slice(2, 5)], [76.5, -26, grove.slice(5)]]) place(scene, x, z, (p, g, f) => { for (const t of L) supertree(p, g, f, t[0] - x, t[1] - z, t[2], t[3]); });
  place(scene, 53, -14, (p, g) => { p.box(C.cream, 0, -1.5, 0, 14, 2.4, 9, .2).q(C.white, 0, .8, 4.3, 14, .5, .3); durian(p, g, -3.2, -.4, 3.5, 3.4, 3.2); durian(p, g, 3.4, -.6, 3.6, 3.8, 3.3); boxes.push([-7, 7, -4.5, 4.5]); }, { y: 0 });
  place(scene, 119, 8, (p, g, f, A) => { // big wheel by the sea
    p.box(C.cream, 0, -1.4, 0, 9, 2.6, 7, .2).box(C.white, 0, 1.1, 0, 6.4, 1.9, 4, .2).q(C.teal, 0, 2.9, 0, 6.8, .3, 4.4); g.q('#ffe9ab', 0, 1.6, 2.02, 5.4, .9, .06); for (const s of [-1, 1]) p.bar(C.white, [-4, 0, s * 2.6], [0, 13, s * .9], .26, 8).bar(C.white, [4, 0, s * 2.6], [0, 13, s * .9], .26, 8); boxes.push([-4.5, 4.5, -3.5, 3.5]);
    const w = new Paint(); for (const s of [-.55, .55]) w.add(G.torus(1, .018), C.white, [0, 0, s], { s: 10.4 }); w.cyl(C.stone2, 0, -.5, 0, .7, .7, 1, {}, 12); for (let i = 0; i < 20; i++) { const a = i * PI / 10, X = cos(a), Y = sin(a); w.bar(C.white, [0, 0, 0], [X * 10.4, Y * 10.4, 0], .035, 4).add(G.ball(1), [C.coral, C.teal, C.gold, C.lilac][i % 4], [X * 11.1, Y * 11.1, 0], { s: [.75, .62, .85] }); } const m = A(w, MAT.solid, [0, 13, 0], (o, t) => { o.rotation.z = t * .06; }); m.geometry.boundingSphere.radius += 8; }, { y: 0, far: 1 });
  place(scene, 24, -9, (p, g, f) => { // downtown across the bay: quay, shophouses, office towers and linked blocks
    p.box('#f0dfc0', 0, -2, -1, 27, 3, 13, .3); boxes.push([-13.5, 13.5, -7.5, 5.5]); for (let i = 0; i < 9; i++) { const x = -11.6 + i * 2.05, h = 2.5 + (i % 3) * .3, c = [C.coral, C.teal, C.gold, C.lilac, C.pink, C.blue][i % 6]; p.q(c, x, 1, 3.6, 1.98, h, 2).q(C.brick, x, 1 + h, 3.6, 2.02, .35, 1.5).q(C.white, x, 2.2, 4.62, 1.9, .14, .2); for (const s of [-.5, .5]) g.q('#ffe9ab', x + s, 2.5, 4.62, .5, .75, .05); p.q(C.navy, x, 1.05, 4.62, 1.3, .95, .05); }
    for (let i = 0; i < 9; i++) f.ball(i % 2 ? C.green : C.green2, -12 + i * 2.6, 1.5, 5.2, [.6, .55, .4], {}, 0);
    [[-11, -1, 3, 17], [-7.4, -3.4, 3.6, 25], [-3.8, .2, 3, 20], [-2.6, -4.6, 3.4, 30], [1.4, -1.6, 3.4, 23], [4.6, -4.6, 3, 27]].forEach(([x, z, w, h], i) => { const c = ['#8fcbd6', '#fff1da', '#f4b79c', '#a9d8cf', '#f7d98f', '#b9c9ee'][i], c2 = i === 1 ? '#9cc4d6' : c, n = Math.floor(h / 1.35); p.q(C.white, x, 1, z, w, h, w); for (let k = 0; k < n; k++) (k * 7 + i) % 9 === 4 ? g.q('#ffeab0', x, 1.5 + k * 1.35, z, w + .1, .72, w + .1) : p.q(c2, x, 1.5 + k * 1.35, z, w + .1, .8, w + .1); i % 3 === 0 ? p.q(c, x, 1 + h, z, w * .6, 2.2, w * .6) : i % 3 === 1 ? p.add(G.cyl(0, 1, 4), c, [x, 2.4 + h, z], { s: [w * .7, 2.8, w * .7], r: [0, PI / 4, 0] }) : p.cyl(C.gold, x, 1 + h, z, .12, .05, 3.4, {}, 6); });
    for (let i = 0; i < 4; i++) { const x = 7 + i * 1.95, z = -2.4 - (i % 2) * 2; p.q(C.white, x, 1, z, 1.6, 21, 2.4); for (let k = 0; k < 14; k++) p.q(k % 3 ? '#a9c9d4' : C.coral, x, 1.6 + k * 1.45, z, 1.66, .7, 2.46); } for (const y of [11, 22]) p.q('#8fce69', 9.9, y, -3.4, 8, .4, 1.6); }, { y: 0, far: 1 });
  place(scene, 66, .4, (p, g, f) => { // gate at the foot of the drive: tall white grooved piers and open white railings, clipped hedge. No crest.
    for (const s of [-1, 1]) { for (const [x, h] of [[2.45, 3.5], [4.7, 2.7]]) { p.q(C.white, s * x, 0, 0, .62, h, .62).q('#efe6d3', s * x, 0, 0, .8, .32, .8).q('#efe6d3', s * x, h, 0, .84, .16, .84); for (const e of [-.14, .14]) for (const z of [-1, 1]) p.q('#b9c3c0', s * x + e, .4, z * .315, .07, h - .6, .02); circles.push([s * x, 0, .45]); } p.ball(C.white, s * 2.45, 3.86, 0, .24, {}, 1); g.ball('#fff3c4', s * 4.7, 3.08, 0, .22, {}, 1);
      p.q('#efe6d3', s * 3.57, 0, 0, 1.7, .5, .3).q('#f4f3ec', s * 3.57, 1.85, 0, 1.7, .07, .07); for (let i = 0; i < 6; i++) p.q('#f4f3ec', s * (2.92 + i * .26), .5, 0, .05, 1.55, .05); boxes.push([Math.min(s * 2.4, s * 4.7), Math.max(s * 2.4, s * 4.7), -.2, .2]);
      for (let i = 0; i < 7; i++) p.q('#f4f3ec', s * 2.2, .15, -.25 - i * .28, .05, 2 + i * .07, .05); for (const y of [.4, 1.9]) p.q('#f4f3ec', s * 2.2, y, -1.1, .06, .07, 1.9); circles.push([s * 2.25, -.8, .16], [s * 2.25, -1.7, .16]);
      for (let i = 0; i < 3; i++) f.ball(i % 2 ? C.green : C.green2, s * (3.1 + i * .6), .38, .55, [.44, .4, .32], {}, 0); } });
  place(scene, 35, 36.2, p => { // road at the bus stop: grey asphalt, kerb, double yellow lines, dashes
    p.q('#77736f', 0, -.03, 0, 10.6, .07, 3.1).q('#ded8cc', 0, 0, -1.62, 10.6, .15, .18); for (const z of [-1.42, -1.26]) p.q('#f2bf2e', 0, .035, z, 10.4, .012, .075); for (let i = -2; i < 3; i++) p.q('#fbf6ea', i * 2.1, .035, 1.36, 1.1, .012, .09); });
  streets(scene); beyond(scene); buildBoards(scene);
}
