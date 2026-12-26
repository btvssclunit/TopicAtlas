// 新加坡建筑: homes and public buildings of many decades, at true size beside a person (1 unit = 1 metre).
// Each building has a full version for close by and a plain one for far away; every plain one shares a single draw call.
import { T, G, MAT, Paint, clamp } from './core.js?v=12261019';
import { groundAt } from './world.js?v=12261019';
import { circles, boxes } from './props.js?v=12261019';

const PI = Math.PI, cos = Math.cos, sin = Math.sin, FH = 2.7, VD = 3.5; // floor to floor, and the open ground floor
const K0 = { wall: '#f4efe2', white: '#fbf8f0', grey: '#c9c8c1', grey2: '#a9aaa5', slab: '#e2ddd0', glass: '#8fb0b8', glass2: '#6f929d', dark: '#4d5a60', lit: '#ffe6a6', steel: '#c3cbcd', door: '#8a5a3c', roof: '#b9573f', roof2: '#a34a37', green: '#69ad54', green2: '#86c267', brick: '#b5654a', black: '#3a3734', red: '#d8513f', gold: '#f0b93a', blue: '#3f7fb5', teal: '#3f9f98' };
const BLOOM = ['#e0559a', '#ff9fc6', '#f0b93a', '#fffaf0'];
const TC = {}, tc = c => TC[c] ||= (() => { const k = new T.Color(c); return [k.r, k.g, k.b]; })();

/* ---------- a fast maker for plain boxes and flat panels, near and far at once ---------- */
const FACE = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
const QUAD = FACE.map(([x, y, z]) => y ? [[-1, y, y], [1, y, y], [1, y, -y], [-1, y, -y]] : z ? [[-z, -1, z], [z, -1, z], [z, 1, z], [-z, 1, z]] : [[x, -1, x], [x, -1, -x], [x, 1, -x], [x, 1, x]]);
class Pen {
  constructor() { this.p = []; this.n = []; this.c = []; }
  geometry() { const g = new T.BufferGeometry(), f = a => new T.Float32BufferAttribute(a, 3); g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c)); g.computeBoundingSphere(); return g; }
}
class Kit {
  constructor(o = {}) { this.o = o; this.lo = !!o.lo; // lo: only the plain version is wanted
    this.near = new Pen(); this.lit = new Pen(); this.far = new Pen(); this.farLit = new Pen(); this.R = 0; this.ox = this.oz = this.oy = 0; this.ry = 0; this.walls = []; this.posts = []; this.signs = []; }
  // local point -> building space. An arc of radius R bends the x axis; at(..) moves and turns the frame.
  tf(x, z) { let a = 0; if (this.R) { a = x / this.R; const r = this.R + z; x = sin(a) * r; z = cos(a) * r - this.R; } const c = cos(this.ry), s = sin(this.ry); return [this.ox + x * c + z * s, this.oz - x * s + z * c, a + this.ry]; }
  at(x, y, z, ry, fn) { const s = [this.ox, this.oy, this.oz, this.ry, this.R], [X, Z, a] = this.tf(x, z); this.ox = X; this.oz = Z; this.oy += y; this.ry = a + ry; this.R = 0; fn(); [this.ox, this.oy, this.oz, this.ry, this.R] = s; return this; }
  put(pen, c, x, y, z, w, h, d, ry = 0, skip = 0) { if (this.lo && (pen === this.near || pen === this.lit)) return this; // box standing on y; skip is a bit mask of faces left out
    const [X, Z, a0] = this.tf(x, z), a = a0 + ry, C = cos(a), S = sin(a), k = tc(c), Y = this.oy + y; if (Y < .05) skip |= 32;
    for (let f = 0; f < 6; f++) { if (skip >> f & 1) continue; const [nx, ny, nz] = FACE[f], q = QUAD[f], N = [nx * C + nz * S, ny, -nx * S + nz * C];
      for (const i of [0, 1, 2, 0, 2, 3]) { const [u, v, t] = q[i], px = u * w / 2, pz = t * d / 2, g = v < 0 ? .95 : 1.03; pen.p.push(X + px * C + pz * S, Y + (v + 1) * h / 2, Z - px * S + pz * C); pen.n.push(...N); pen.c.push(k[0] * g, k[1] * g, k[2] * g); } }
    return this;
  }
  pane(pen, c, x, y, z, w, h, f, ry = 0) { // one flat face looking along f: 0 front, 1 right, 2 back, 3 left, 4 up, 5 down
    return this.put(pen, c, x, y, z, f === 1 || f === 3 ? .001 : w, f > 3 ? .001 : h, f === 1 || f === 3 ? w : f > 3 ? h : .001, ry, 63 ^ (1 << f));
  }
  q(c, x, y, z, w, h, d, ry, skip) { return this.put(this.near, c, x, y, z, w, h, d, ry, skip); }                 // near only
  b(c, x, y, z, w, h, d, ry, skip) { this.put(this.far, c, x, y, z, w, h, d, ry, skip); return this.put(this.near, c, x, y, z, w, h, d, ry, skip); } // both
  f(c, x, y, z, w, h, d, ry, skip) { return this.put(this.far, c, x, y, z, w, h, d, ry, skip); }                  // far only
  g(x, y, z, w, h, d, ry, c = K0.lit) { return this.put(this.lit, c, x, y, z, w, h, d, ry); }
  s(c, x, y, z, w, h, f = 0) { return this.pane(this.near, c, x, y, z, w, h, f); }
  sb(c, x, y, z, w, h, f = 0) { this.pane(this.far, c, x, y, z, w, h, f); return this.s(c, x, y, z, w, h, f); }
  sf(c, x, y, z, w, h, f = 0) { return this.pane(this.far, c, x, y, z, w, h, f); }
  sg(x, y, z, w, h, f = 0, c = K0.lit) { return this.pane(this.lit, c, x, y, z, w, h, f); }
  sgf(x, y, z, w, h, f = 0, c = K0.lit) { return this.pane(this.farLit, c, x, y, z, w, h, f); }
  // any other shape, placed the same way. o: s scale, r rotation, far true to show it from afar too
  add(geo, c, x, y, z, o = {}) { if (this.lo && !o.far) return this; const [X, Z, a] = this.tf(x, z), P = new Paint(), e = o.r || [0, 0, 0]; const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a).multiply(new T.Quaternion().setFromEuler(new T.Euler(...e))), E = new T.Euler().setFromQuaternion(q); P.add(geo, c, [X, this.oy + y, Z], { s: o.s ?? 1, r: [E.x, E.y, E.z], j: 0, grad: o.grad || [.92, 1.05] }); for (const pen of o.glow ? (o.far ? [this.lit, this.farLit] : [this.lit]) : o.far === 2 ? [this.far] : o.far ? [this.near, this.far] : [this.near]) for (const k of ['p', 'n', 'c']) for (const v of P[k]) pen[k].push(v); return this; }
  cyl(c, x, y, z, r0, r1, h, o = {}) { const m = Math.max(r0, r1); return this.add(G.cyl(r1 / m, r0 / m, o.n || 10), c, x, y + h / 2, z, { ...o, s: [m, h, m] }); }
  ball(c, x, y, z, s, o = {}) { return this.add(G.ball(o.d ?? 1), c, x, y, z, { ...o, s }); }
  bar(c, a, b, r, o = {}) { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); return this.add(G.cyl(1, 1, 5), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { ...o, s: [r, l, r], r: [e.x, e.y, e.z] }); }
  // sloping quad or triangle given by its corners, seen from both sides
  face(c, pts, far = 1) { const k = tc(c), P = pts.map(([x, y, z]) => { const [X, Z] = this.tf(x, z); return new T.Vector3(X, y + this.oy, Z); }), n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(); for (const pen of far ? [this.near, this.far] : [this.near]) for (const sgn of [1, -1]) for (let i = 1; i < P.length - 1; i++) for (const v of sgn > 0 ? [P[0], P[i], P[i + 1]] : [P[0], P[i + 1], P[i]]) { pen.p.push(v.x, v.y, v.z); pen.n.push(n.x * sgn, Math.abs(n.y) > .15 ? Math.abs(n.y) : n.y * sgn, n.z * sgn); pen.c.push(...k); } return this; }
  gable(c, x, y, z, w, h, d, along = 'x', wall = K0.wall, o = .5) { // pitched roof; the ridge runs along x or z
    const X = w / 2 + o, Z = d / 2 + o; if (along === 'x') { this.face(c, [[x - X, y - .15, z + Z], [x + X, y - .15, z + Z], [x + X, y + h, z], [x - X, y + h, z]]).face(c, [[x + X, y - .15, z - Z], [x - X, y - .15, z - Z], [x - X, y + h, z], [x + X, y + h, z]]); for (const s of [-1, 1]) this.face(wall, [[x + s * w / 2, y, z - s * -d / 2], [x + s * w / 2, y, z - s * d / 2], [x + s * w / 2, y + h * .93, z]]); }
    else { this.face(c, [[x + X, y - .15, z + Z], [x + X, y - .15, z - Z], [x, y + h, z - Z], [x, y + h, z + Z]]).face(c, [[x - X, y - .15, z - Z], [x - X, y - .15, z + Z], [x, y + h, z + Z], [x, y + h, z - Z]]); for (const s of [-1, 1]) this.face(wall, [[x - s * w / 2, y, z + s * d / 2], [x + s * w / 2, y, z + s * d / 2], [x, y + h * .93, z + s * d / 2]]); } return this; }
  hip(c, x, y, z, w, h, d, o = .7) { const X = w / 2 + o, Z = d / 2 + o, r = Math.max(0, X - Z), t = Math.max(0, Z - X), A = [x - X, y, z + Z], B = [x + X, y, z + Z], C = [x + X, y, z - Z], D = [x - X, y, z - Z], L = [x - r, y + h, z + t], R = [x + r, y + h, z - t]; if (t) return this.face(c, [A, B, L]).face(c, [B, C, R, L]).face(c, [C, D, R]).face(c, [D, A, L, R]); return this.face(c, [A, B, R, L]).face(c, [B, C, R]).face(c, [C, D, L, R]).face(c, [D, A, L]); }
  solid(x0, x1, z0, z1) { this.walls.push([this.o, x0, x1, z0, z1, this.ox, this.oz, this.ry, this.R]); return this; }
  post(x, z, r = .3) { const [X, Z] = this.tf(x, z); this.posts.push([X, Z, r]); return this; }
  sign(t, x, y, z, w, h, o = {}) { const [X, Z, a] = this.tf(x, z); this.signs.push({ t, x: X, y: this.oy + y, z: Z, ry: a + (o.ry || 0), w, h, bg: o.bg ?? K0.white, fg: o.fg || K0.black }); return this; }
  // small things
  shrub(x, z, i = 0, s = 1) { this.ball(i % 2 ? K0.green : K0.green2, x, .4 * s, z, [.6 * s, .48 * s, .5 * s], { d: 0 }); if (i % 3 === 0) this.ball(BLOOM[i % 4], x + .15, .74 * s, z + .15, [.3 * s, .18 * s, .3 * s], { d: 0 }); return this; }
  hedge(x0, x1, z, n = 5) { for (let i = 0; i < n; i++) this.shrub(x0 + (x1 - x0) * (i + .5) / n, z, i, .9); return this; }
  tree(x, z, h = 5) { this.cyl('#8d6b4f', x, 0, z, .2, .13, h * .55, { n: 6 }); for (const [a, b, c, r] of [[0, .72, 0, .3], [.17, .62, .08, .22], [-.17, .64, -.06, .23]]) this.ball(a ? K0.green : K0.green2, x + a * h, b * h, z + c * h, [r * h, r * h * .7, r * h], { d: 1, far: !a }); this.post(x, z, .3); return this; }
  table(x, z) { this.cyl(K0.grey, x, 0, z, .24, .2, .7, { n: 8 }).cyl(K0.slab, x, .7, z, .55, .55, .08, { n: 12 }); for (let i = 0; i < 4; i++) this.cyl(K0.grey2, x + cos(i * 1.571 + .78) * .95, 0, z + sin(i * 1.571 + .78) * .95, .2, .18, .45, { n: 8 }); return this.post(x, z, 1.05); }
  letterbox(x, z, ry = 0) { return this.at(x, 0, z, ry, () => { this.q(K0.grey, 0, .3, 0, 2.7, 1.5, .4); for (let i = 0; i < 24; i++) this.s(i % 7 === 3 ? '#d9b65c' : '#e8ecea', -1.12 + (i % 8) * .32, .4 + (i >> 3) * .45, .215, .28, .38).s(K0.dark, -1.12 + (i % 8) * .32, .68 + (i >> 3) * .45, .22, .16, .03); this.post(-.8, 0, .4).post(0, 0, .4).post(.8, 0, .4); }); }
  racks(x, z, n = 4) { for (let i = 0; i < n; i++) { const X = x + i * .75; this.bar(K0.steel, [X, 0, z - .4], [X, .8, z - .4], .025).bar(K0.steel, [X, .8, z - .4], [X, .8, z + .4], .025).bar(K0.steel, [X, 0, z + .4], [X, .8, z + .4], .025); if (i % 2 === 0) { const c = [K0.red, K0.teal, K0.blue][i % 3]; for (const e of [-.5, .5]) this.add(G.torus(1, .09), K0.black, X + .2, .33, z + e, { s: .31, r: [0, PI / 2, 0] }); this.bar(c, [X + .2, .33, z - .5], [X + .2, .78, z - .1], .025).bar(c, [X + .2, .78, z - .15], [X + .2, .72, z + .35], .025).bar(c, [X + .2, .33, z + .5], [X + .2, .95, z + .35], .025).q(K0.black, X + .2, .8, z - .2, .14, .06, .26); } } return this.post(x + n * .3, z, n * .32); }
  pole(x, y, z, i, dir = -1) { this.bar('#c9a36a', [x, y, z], [x, y + .22, z + dir * 2.3], .022); for (let j = 0; j < 4; j++) this.q([K0.red, K0.white, '#7fb2d9', '#f2c766', '#f0a9b8', '#8cc7a1'][(i * 3 + j) % 6], x, y - .5 + (j % 2) * .1 + j * .05, z + dir * (.55 + j * .48), .03, .6 - (j % 2) * .1, .38); return this; }
  cond(x, y, z, f = 2) { return this.q(K0.white, x, y, z, .75, .55, .32).s('#cfd4d2', x, y + .06, z + (f === 2 ? -.17 : .17), .4, .42, f); }
  lift(x, z, w = 1.8) { this.s(K0.dark, x, 0, z, w + .3, 2.35).s(K0.steel, x - w / 4, 0, z + .02, w / 2 - .04, 2.2).s('#d3d9da', x + w / 4, 0, z + .02, w / 2 - .04, 2.2).q(K0.white, x + w / 2 + .45, .95, z, .2, .5, .06).sg(x + w / 2 + .45, 1.25, z + .04, .07, .07, 0, '#ffb14a'); for (let i = 0; i < 6; i++) this.s('#f2c230', x - .75 + i * .3, .02, z + .7, .24, .5, 4); return this; }
}

/* ---------- HDB flats ---------- */
// one straight or curved run of flats with a corridor in front. o: w length, d depth, F floors, vd open ground floor, bay, cols, seg (corridors broken into short lengths), trim
function run(k, o) {
  const { w, d = 9, F, vd = VD, bay = 3.1, wall = K0.wall, cols = [K0.white], trim = K0.white, cor = 1.45, roof = 1 } = o, n = Math.max(1, Math.round(w / bay)), W = w / n, zf = d / 2, zb = -d / 2, zw = zf - cor, top = vd + F * FH, dz = zw - zb, mid = (zw + zb) / 2, arc = k.R;
  const X = i => -w / 2 + (i + .5) * W, broke = i => o.seg && i % o.seg === o.seg - 1; // a break: the flats come forward and the corridor stops
  for (let i = 0; i < n; i++) k.b(i % 2 && o.wall2 ? o.wall2 : wall, X(i), vd, mid, W + (arc ? .16 : .01), F * FH, dz, 0, arc ? 0 : (i ? 8 : 0) | (i < n - 1 ? 2 : 0));
  for (let i = 0; i < n; i++) if (broke(i)) { k.b(wall, X(i), vd, zf - cor / 2 + .1, W, F * FH, cor + .3); for (let f = 0; f < F; f++) { const y = vd + f * FH; window_(k, X(i), y + .95, zf + .27, W * .58, 1.3, 0, (i * 5 + f * 3) % 4); } }
  for (let f = 0; f < F; f++) { const y = vd + f * FH, c = cols[f % cols.length];
    for (let i = 0; i < n; i++) { const x = X(i); 
      if (!broke(i)) { k.b(K0.slab, x, y - .16, zf - cor / 2, W + (arc ? .3 : .01), .18, cor).b(c, x, y, zf - .07, W + (arc ? .3 : .01), 1.05, .13).q(trim, x, y + 1.05, zf - .07, W + (arc ? .3 : .01), .06, .2); k.sf(K0.dark, x, y + 1.1, zw + .02, W * .96, 1.4);
        k.s([K0.door, '#4f7f7a', '#a4503c', '#5c6f8c', '#cfc6b2'][(i * 3 + f * 2) % 5], x - W * .24, y + .02, zw + .03, .95, 2.1); if ((i + f) % 3 && f < 6) for (let j = 0; j < 4; j++) k.s(K0.steel, x - W * .24 - .36 + j * .24, y + .05, zw + .06, .035, 2.05); // front door and its gate
        window_(k, x + W * .2, y + 1.05, zw + .03, W * .38, 1.1, 0, (i * 5 + f * 3) % 3);
        if ((i * 7 + f * 5) % 5 === 0 && f < 8) for (let j = 0; j < 3; j++) { k.cyl(j % 2 ? '#a9583f' : K0.teal, x - .3 + j * .42, y + .02, zf - .36, .15, .11, .28, { n: 6 }).ball(j % 2 ? K0.green : K0.green2, x - .3 + j * .42, y + .62, zf - .36, [.2, .36, .2], { d: 0 }); } }
      const bw = (i + f) % 2; k.s(K0.white, x, y + .82, zb - .02, W * .66, 1.42, 2); (i * 3 + f * 5) % 5 === 0 ? k.sg(x, y + .9, zb - .04, W * .58, 1.26, 2) : k.s(bw ? K0.glass : K0.glass2, x, y + .9, zb - .04, W * .58, 1.26, 2); k.s(K0.white, x, y + .9, zb - .06, .06, 1.26, 2); k.sf(K0.glass2, x, y + .9, zb - .02, W * .62, 1.26, 2);
      if ((i * 5 + f * 7) % 6 === 1) k.pole(x + W * .3, y + .75, zb, i + f); if ((i + f * 2) % 4 === 0) k.q(K0.slab, x - W * .12, y + .02, zb - .28, 1, .1, .56).cond(x - W * .12, y + .12, zb - .28); }
    k.q(o.band || K0.slab, 0, y - .1, zb - .05, arc ? .01 : w, .16, .12); }
  if (roof) { const N = arc ? n : 1, L = w / N; for (let i = 0; i < N; i++) { const x = -w / 2 + (i + .5) * L; k.b(trim, x, top, -.1, L + (arc ? .3 : .6), .35, d + .7).b(K0.grey, x, top + .35, -.2, L + (arc ? .2 : 0), .5, .2); } }
  if (vd) { const N = Math.max(2, Math.round(n / 1)), pc = o.pillar || K0.white; for (let i = 0; i <= N; i++) { const x = -w / 2 + .3 + i * (w - .6) / N; for (const z of [zf - .5, zb + .5]) { k.b(pc, x, 0, z, .42, vd, .6).q(cols[0] === K0.white ? K0.grey : cols[0], x, 0, z, .46, .9, .64); k.post(x, z, .36); } } for (let i = 0; i < n; i++) { k.s('#e9e3d3', X(i), vd - .02, 0, W, d - .3, 5); if (i % 2) k.g(X(i), vd - .12, 0, 1.1, .07, .14, 0, '#fff3cf'); } }
  return { n, W, X, zf, zb, zw, top };
}
// a window with a pale frame, one mullion, sometimes lit, sometimes with a hood
function window_(k, x, y, z, w, h, f = 0, mood = 1, frame = K0.white) { const e = f === 2 || f === 3 ? -1 : 1, sx = f % 2 ? .02 * e : 0, sz = f % 2 ? 0 : .02 * e; k.s(frame, x, y - .07, z, w + .16, h + .14, f); mood === 0 ? k.sg(x + sx, y, z + sz, w, h, f) : k.s(mood % 2 ? K0.glass : K0.glass2, x + sx, y, z + sz, w, h, f); k.s(frame, x + sx * 2, y, z + sz * 2, .06, h, f); return k; }
// stair and lift tower standing in front of or beside the corridor
function core(k, x, z, h, o = {}) { const { w = 4.2, d = 3.6, c = K0.wall, num, col = K0.red } = o; k.b(c, x, 0, z, w, h + 1.6, d).b(col, x, h + 1.6, z, w + .4, .35, d + .4).b(K0.grey, x, h + 1.95, z, w * .6, 1.3, d * .6); k.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2); k.lift(x - .4, z + d / 2 + .02); for (let y = VD + 1.2, i = 0; y < h; y += FH, i++) { if (o.glass) k.sb('#9fc3cc', x, y - .8, z + d / 2 + .03, w * .56, FH - .4); else for (const s of [-1, 1]) k.s(K0.dark, x + s * .75, y, z + d / 2 + .02, .9, .9); } if (num) { k.sign(num, x, h - .4, z + d / 2 + .06, 2.6, 1.7, { fg: col, bg: c }).sign(num, x + w * .32 - .1, 2.75, z + d / 2 + .06, 1, .62, { bg: col, fg: '#fffaf0' }); } return k; }
const numbers = (k, w, y, num, col, bg) => { for (const s of [-1, 1]) k.sign(num, s * (w / 2 + .06), y, 0, 3.2, 2.1, { ry: s * PI / 2, fg: col, bg }); };
const deck = (k, w, d, chute = 1) => { k.table(-w * .28, 0).letterbox(-w * .06, -d * .22); k.racks(w * .2, d * .18); k.q(K0.wall, w * .4, 0, -d * .2, 2.2, 2.3, 1.7).s('#6f8f5a', w * .4, .1, -d * .2 + .87, .9, 1.8).post(w * .4, -d * .2, 1.1); if (chute) k.q('#5f8f57', w * .4 - .95, 0, -d * .2 + 1.2, .55, 1, .6); }; // table, letterboxes, bicycles, bin chute room

const TYPES = {
  // 1960s: long and plain, flats right down to the ground, one corridor the whole way along
  slab60(k, { w = 26, F = 9, num = '7' }) {
    const r = run(k, { w, d: 8.4, F, vd: .3, bay: 3.25, wall: '#efe9d8', cols: ['#f6f1e4'], trim: '#cfd6cf', band: '#d8d2c2' }), h = r.top; k.q(K0.grey, 0, 0, 0, w + .4, .32, 8.9).solid(-w / 2, w / 2, -4.3, 3);
    for (const s of [-1, 1]) { k.b('#efe9d8', s * (w / 2 - 1.6), .3, 5.1, 3.2, h + .6, 2.1).b('#b9c8c2', s * (w / 2 - 1.6), h + .9, 5.1, 3.6, .3, 2.5).solid(s * (w / 2 - 1.6) - 1.6, s * (w / 2 - 1.6) + 1.6, 4, 6.1); for (let i = 0; i < F; i++) for (let j = 0; j < 5; j++) k.s('#9fb0ac', s * (w / 2 - 1.6), .9 + i * FH + j * .34, 6.17, 1.9, .2); k.s(K0.dark, s * (w / 2 - 1.6), .02, 6.18, 1.5, 2.2); }
    for (let f = 0; f < F; f++) for (const s of [-1, 1]) k.s('#dfe5df', s * (w / 2 + .01), .3 + f * FH, -.6, .7, .5, s > 0 ? 1 : 3); k.b(K0.grey, 0, h + .3, -1, 5, 1.7, 3).b('#d8d2c2', -7, h + .3, -1, 2.4, 1.2, 2.4); numbers(k, w, h - 2.2, num, '#6d5a4b', '#efe9d8'); k.sign(num, w / 2 - 1.6, h - .8, 6.2, 2, 1.3, { bg: '#efe9d8', fg: '#6d5a4b' });
    for (let i = 0; i < 6; i++) k.cyl(i % 2 ? '#a9583f' : '#6f8f8a', -w / 2 + 5 + i * 1.1, 0, 4.9, .2, .15, .3, { n: 7 }).ball(i % 2 ? K0.green : K0.green2, -w / 2 + 5 + i * 1.1, .65, 4.9, [.3, .42, .3], { d: 0 }); k.post(-w / 2 + 6.2, 4.9, .4).post(-w / 2 + 8.4, 4.9, .4).post(-w / 2 + 10, 4.9, .4);
    k.bar(K0.steel, [3, 0, 7.4], [3, 2.1, 7.4], .05).bar(K0.steel, [7, 0, 7.4], [7, 2.1, 7.4], .05).bar(K0.steel, [3, 2.05, 7.4], [7, 2.05, 7.4], .025); for (let i = 0; i < 4; i++) k.q(['#7fb2d9', K0.white, '#f2c766', '#f0a9b8'][i], 3.7 + i * .85, 1.2, 7.4, .6, .8, .03); k.post(3, 7.4, .15).post(7, 7.4, .15);
  },
  // 1970s to 80s: open void deck, short lengths of corridor, a bright picture on the end wall
  slab80(k, { bare, w = 22, F = 10, num = '35', cols = ['#ee7f53', '#f3b13f', '#fbf3df', '#58b0a7'], d = 9 }) {
    const r = run(k, { w, d, F, seg: 4, cols, wall: '#fbf4e4', pillar: '#f7efdd' }), top = r.top; if (!bare) deck(k, w, d); core(k, w / 2 - 6.2, d / 2 + .3, top, { num, col: '#d8513f', c: '#fbf4e4', w: 4, d: 2.8 });
    for (const s of [-1, 1]) { const f = s > 0 ? 1 : 3, x = s * (w / 2 + .03), L = d - 1.7, z0 = -.72, H = F * FH; // sunrise over hills, painted in flat colour
      k.sb('#ffdf9a', x, VD, z0, L, H, f); const e = .015 * s; for (const [i, c, a, h] of [[1, '#f7a65b', 0, .62], [2, '#ee7f53', 0, .5]]) k.sb(c, x + e * i, VD, z0, L, H * h, f); k.add(G.cyl(1, 1, 24), '#e2503f', x + e * 3, VD + H * .62, z0, { s: [L * .3, .03, L * .3], r: [0, 0, PI / 2], far: 1 });
      [['#58b0a7', .34, -1], ['#3f8f88', .25, 1], ['#2f6f8a', .15, -1]].forEach(([c, h, m], i) => { const X = x + e * (4 + i), zz = z0 - m * L / 2, a = [X, VD, z0 - L / 2], b = [X, VD, z0 + L / 2], y1 = VD + H * h, y2 = VD + H * h * .5; k.face(c, m > 0 ? [a, b, [X, y2, z0 + L / 2], [X, y1 * 1.05, z0 - L * .1], [X, y1 * .9, z0 - L / 2]] : [a, b, [X, y1 * .92, z0 + L / 2], [X, y1 * 1.05, z0 + L * .15], [X, y2, z0 - L / 2]]); }); 
      k.sign(num, s * (w / 2 + .16), top - 2.4, z0, 3, 2, { ry: s * PI / 2, bg: '#ffdf9a', fg: '#8a3b2c' }); }
    k.b(K0.grey, -w * .2, top + .35, -1, 4, 1.6, 3); for (let i = 0; i < 4; i++) k.shrub(-w / 2 + 1.2 + i * 1.3, d / 2 + .9, i); k.post(-w / 2 + 1.8, d / 2 + .9, .6).post(-w / 2 + 4.4, d / 2 + .9, .6);
  },
  // point block: a tall square tower with only four homes to each floor
  point(k, { bare, F = 16, num = '52', w = 13, d = 12, cols = ['#4f9fc0', '#fbf6ea'] }) {
    const top = VD + F * FH, W = '#f7f2e6'; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * w * .27, z = sz * d * .27, A = w * .46, B = d * .46; k.b(W, x, VD, z, A, F * FH, B); const fx = sx > 0 ? 1 : 3, fz = sz > 0 ? 0 : 2, X = x + sx * (A / 2 + .02), Z = z + sz * (B / 2 + .02);
      for (let f = 0; f < F; f++) { const y = VD + f * FH; k.sb(cols[f % 2], x, y, Z, A, .9, fz).sb(cols[f % 2], X, y, z, B, .9, fx); for (const e of [-1, 1]) { window_(k, x + e * A * .25, y + .98, Z + sz * .01, A * .36, 1.3, fz, (f * 3 + sx + e + 4) % 4); k.sf(K0.glass2, x + e * A * .25, y + .98, Z, A * .36, 1.3, fz); window_(k, X + sx * .01, y + .98, z + e * B * .25, B * .36, 1.3, fx, (f * 5 + sz + e + 4) % 4); k.sf(K0.glass2, X, y + .98, z + e * B * .25, B * .36, 1.3, fx); }
        if (sz < 0 && (f + sx) % 3 === 0) k.pole(x + A * .1, y + .8, Z, f, -1); if ((f + sz) % 3 === 1) k.q(K0.slab, X + sx * .28, y, z, .56, .1, 1).q(K0.white, X + sx * .26, y + .1, z, .34, .55, .75); } k.b(cols[0], x, top, z, A + .3, .5, B + .3); }
    k.b('#e6dfcf', 0, 0, 0, 3.6, top + 2.6, d - .6).solid(-1.8, 1.8, -d / 2 + .3, d / 2 - .3).b(cols[0], 0, top + 2.6, 0, 4, .4, 6); k.lift(0, d / 2 - .28); for (let f = 0; f < F; f++) k.sb('#5d6f76', 0, VD + f * FH + .9, d / 2 - .27, 1.9, 1.2, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) for (const [a, b] of [[.47, .47], [.18, .47], [.47, .12]]) { k.b(W, x * w * a, 0, z * d * b, .5, VD, .5); k.post(x * w * a, z * d * b, .36); } k.s('#e9e3d3', 0, VD - .02, 0, w, d, 5).g(-3.6, VD - .1, 1, 1, .06, .14).g(3.6, VD - .1, 1, 1, .06, .14);
    if (!bare) k.table(-w * .32, 0).letterbox(w * .32, 0); k.sign(num, 0, top + 1, d / 2 - .24, 2.8, 1.8, { bg: '#e6dfcf', fg: '#2f6f8a' }).sign(num, 0, 2.8, d / 2 - .24, 1.1, .6, { bg: '#2f6f8a', fg: '#fffaf0' });
  },
  // 1990s: pitched roofs, framed gables and bay windows
  pitch90(k, { bare, w = 21, F = 10, num = '68', d = 9.5, c = ['#f3c7ae', '#f8ead2', '#c98a72'], T: tall = 5 }) {
    const top = VD + F * FH, n = 3, L = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * L, mid = i === 1, z = mid ? -.7 : .1, D = d - 1.4, H = top + (mid ? FH : 0), wall = mid ? c[1] : c[0]; k.b(wall, x, VD, z, L, H - VD, D);
      for (let f = 0; f < F + (mid ? 1 : 0); f++) { const y = VD + f * FH, Z = z + D / 2; if (mid) { k.b(K0.slab, x, y - .1, Z + .6, L, .16, 1.3).b(c[2], x, y, Z + 1.2, L, .95, .12).s(K0.door, x - 1.6, y, Z + .02, .95, 2.1).s('#4f7f7a', x + 1.6, y, Z + .02, .95, 2.1); window_(k, x, y + 1, Z + .02, 1.5, 1.1, 0, f % 3); k.sf(K0.dark, x, y + 1, Z + .03, L * .96, 1.4); }
        else { k.b(c[1], x - L * .22, y + .35, Z + .35, L * .4, 2.1, .7); window_(k, x - L * .22, y + 1, Z + .72, L * .33, 1.25, 0, (f + i) % 3); k.sf(K0.glass2, x - L * .22, y + 1, Z + .72, L * .33, 1.25); window_(k, x + L * .26, y + 1, Z + .02, L * .3, 1.25, 0, (f * 2 + i) % 4); k.sf(K0.glass2, x + L * .26, y + 1, Z + .02, L * .3, 1.25); if ((f + i) % 3 === 0) k.q(K0.slab, x + L * .26, y + .1, Z + .28, 1, .1, .56).cond(x + L * .26, y + .2, Z + .28, 0); }
        const zb = z - D / 2 - .02; for (const e of [-1, 1]) { window_(k, x + e * L * .24, y + 1, zb, L * .3, 1.25, 2, (f + i + e + 3) % 4); k.sf(K0.glass2, x + e * L * .24, y + 1, zb, L * .3, 1.25, 2); } if ((f * 2 + i) % 5 === 0) k.pole(x + L * .1, y + .8, zb, f + i);
        if (i !== 1) { const s = i ? 1 : -1; window_(k, x + s * (L / 2 + .02), y + 1, z, 1.7, 1.25, i ? 1 : 3, (f + i) % 3); } }
      k.gable(K0.roof, x, H, z, L, 2.9, D, mid ? 'x' : 'z', c[1], .55); if (!mid) { for (const e of [-1, 1]) k.bar(K0.white, [x + e * (L / 2 + .3), H, z + D / 2 + .3], [x, H + 2.9, z + D / 2 + .3], .12, { far: 1 }); k.add(G.cyl(1, 1, 18), c[2], x, H + 1, z + D / 2 + .05, { s: [.75, .08, .75], r: [PI / 2, 0, 0], far: 1 }); }
      for (const e of [-.46, 0, .46]) for (const zz of [z + D / 2 - .4, z - D / 2 + .4]) { k.b(c[1], x + e * L, 0, zz, .5, VD, .6).q(c[2], x + e * L, 0, zz, .56, .8, .66).post(x + e * L, zz, .36); } k.s('#e9e3d3', x, VD - .02, z, L, D, 5).g(x, VD - .1, z, 1.1, .06, .14); if (!mid) { k.add(G.torus(1, .06, PI), c[2], x, VD - 1.1, z + D / 2, { s: [L * .42, 1, 2] }); } }
    if (!bare) k.table(-w * .33, 0).letterbox(w * .3, -1).racks(w * .22, 2, 3); k.q(c[0], 0, 0, -.6, 3.4, VD, 3).solid(-1.7, 1.7, -2.1, .9).lift(0, .92); numbers(k, w, top - 1.9, num, '#8a4534', c[0]); k.sign(num, 0, VD + .55, -.7 + (d - 1.4) / 2 + 1.3, 2.2, .8, { bg: c[2], fg: '#fffaf0' });
  },
  // 2000s: taller, crisp and pale, after lift upgrading: glass lift shafts with a landing at every floor
  lift00(k, { bare, w = 21, F = 14, num = '216', d = 9, cols = ['#f8f7f2', '#7fb0cc', '#f8f7f2', '#e6e9e8'] }) {
    const r = run(k, { w, d, F, seg: 5, cols, wall: '#f8f7f2', trim: '#dfe4e4', pillar: '#e4e8e8' }); if (!bare) deck(k, w, d); for (const s of bare ? [1] : [-1, 1]) { const x = s * (w / 2 - 5.2); core(k, x, d / 2 + (bare ? .9 : 1.6), r.top, { num: s > 0 ? num : 0, w: 3.6, d: bare ? 2.2 : 3, c: '#e4e8e8', col: '#3a78a8', glass: 1 }); }
    numbers(k, w, r.top - 2.2, num, '#3a78a8', '#f8f7f2'); for (const s of [-1, 1]) for (let f = 0; f < F; f++) k.sb('#7fb0cc', s * (w / 2 + .03), VD + f * FH, -d * .33, 1.6, FH * .7, s > 0 ? 1 : 3);
    k.b('#3a78a8', 0, r.top + .85, -.4, w * .5, .2, 4).b(K0.white, 0, r.top + .35, -.4, w * .44, .5, 3.4); 
  },
};

/* ---------- where each building stands. c: cluster drawn together from afar ---------- */
export const SITES = [
  // four of the present flats become four different decades (same plots, same trees and tables)
  { id: 'slab80', type: 'slab80', x: -93, z: -28, c: 'w', o: { bare: 1, w: 18, d: 7, F: 10, num: '108' } },
  { id: 'point', type: 'point', x: -75, z: -28, c: 'w', o: { bare: 1, w: 12, d: 8.6, F: 15, num: '112' } },
  { id: 'pitch90', type: 'pitch90', x: -67.5, z: 1.4, c: 'w', o: { bare: 1, w: 15.6, d: 7.6, F: 8, num: '116' } },
  { id: 'lift00', type: 'lift00', x: 20, z: 10.3, c: 'e', o: { bare: 1, w: 17, d: 6.6, F: 13, num: '216' } },
];

/* ---------- one picture for every number and name ---------- */
export function signMesh(lists) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), cell = {}, P = [], N = [], Q = [], H = 60; let cx = 0, cy = 0;
  for (const b of lists.flat()) { const k = [b.t, b.bg, b.fg, (b.w / b.h).toFixed(1)].join(), w = Math.min(1000, Math.round(H * b.w / b.h));
    if (!cell[k]) { if (cx + w > 1024) { cx = 0; cy += H + 2; } g.fillStyle = b.bg; g.fillRect(cx, cy, w, H); const f = Math.min(H * .78, w * .9 / [...b.t].reduce((n, c) => n + (c < 'z' ? .6 : 1), 0)); g.font = `900 ${f}px "Noto Sans SC","PingFang SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b.fg; g.fillText(b.t, cx + w / 2, cy + H * .54); cell[k] = [(cx + 1) / 1024, 1 - (cy + 1) / 512, (cx + w - 1) / 1024, 1 - (cy + H - 1) / 512]; cx += w + 2; }
    const [u0, v1, u1, v0] = cell[k], c = cos(b.ry), s = sin(b.ry); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(b.x + i * b.w / 2 * c + s * .02, b.y + j * b.h / 2, b.z - i * b.w / 2 * s + c * .02); N.push(s, 0, c); Q.push(i < 0 ? u0 : u1, j < 0 ? v0 : v1); } }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const geo = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); geo.setAttribute('position', f(P, 3)); geo.setAttribute('normal', f(N, 3)); geo.setAttribute('uv', f(Q, 2)); geo.computeBoundingSphere();
  return new T.Mesh(geo, signMat(t));
}
const signMat = t => { const m = MAT.solid.clone(); m.vertexColors = false; m.map = t; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.onBeforeCompile = MAT.solid.onBeforeCompile; m.customProgramCacheKey = MAT.solid.customProgramCacheKey; return m; };

/* ---------- build: call before the trees are planted, so they keep clear ---------- */
export function buildEstate({ scene, tier = 'high' }) {
  const list = [], clusters = {}, signs = [], most = tier === 'high' ? 5 : tier === 'mid' ? 3 : 2, reachR = tier === 'high' ? 46 : tier === 'mid' ? 36 : 26;
  for (const s of SITES) {
    const k = new Kit({ lo: 1 }), ry = s.ry || 0, c = cos(ry), n = sin(ry), y = s.y ?? groundAt(s.x, s.z) - .03, out = (X, Z) => [s.x + X * c + Z * n, s.z - X * n + Z * c]; TYPES[s.type](k, { ...s.o }); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < k.far.p.length; i += 3) { const [X, , Z] = [k.far.p[i], 0, k.far.p[i + 2]]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); }
    for (const [, a, b, d, e, ox, oz, r, R] of k.walls) { if (!R && Math.abs(sin(2 * (r + ry))) < .02) { const cr = cos(r), sr = sin(r), pts = [[a, d], [b, e]].map(([X, Z]) => out(ox + X * cr + Z * sr, oz - X * sr + Z * cr)); boxes.push([Math.min(pts[0][0], pts[1][0]), Math.max(pts[0][0], pts[1][0]), Math.min(pts[0][1], pts[1][1]), Math.max(pts[0][1], pts[1][1])]); }
      else { const step = Math.min(1.2, (b - a) / 2, (e - d) / 2); for (let X = a + step / 2; X < b; X += step) for (let Z = d + step / 2; Z < e; Z += step) { if (X > a + step && X < b - step && Z > d + step && Z < e - step) continue; let u = X, v = Z; if (R) { const t = X / R; u = sin(t) * (R + Z); v = cos(t) * (R + Z) - R; } const p = out(ox + u * cos(r) + v * sin(r), oz - u * sin(r) + v * cos(r)); circles.push([...p, step * .72]); } } }
    for (const [X, Z, r] of k.posts) circles.push([...out(X, Z), r]);
    for (const q of k.signs) { const [X, Z] = out(q.x, q.z); signs.push({ ...q, x: X, y: q.y + y, z: Z, ry: q.ry + ry }); }
    const site = { ...s, y, ry, x0, x1, z0, z1, near: null }, K = clusters[s.c] ||= { sites: [], pen: [new Pen(), new Pen()] }; site.range = [k.far, k.farLit].map((pen, i) => { const D = K.pen[i], at = D.p.length / 3; for (let j = 0; j < pen.p.length; j += 3) { const [X, Z] = out(pen.p[j], pen.p[j + 2]); D.p.push(X, pen.p[j + 1] + y, Z); D.n.push(pen.n[j] * c + pen.n[j + 2] * n, pen.n[j + 1], -pen.n[j] * n + pen.n[j + 2] * c); D.c.push(pen.c[j], pen.c[j + 1], pen.c[j + 2]); } return [at, D.p.length / 3]; }); K.sites.push(site); list.push(site);
  }
  for (const K of Object.values(clusters)) K.mesh = K.pen.map((pen, i) => { if (!pen.p.length) return null; const geo = pen.geometry(), n = pen.p.length / 3; geo.setIndex(new T.BufferAttribute(new Uint32Array(n), 1)); const m = new T.Mesh(geo, i ? MAT.glow : MAT.solid); m.geometry.boundingSphere.radius += 25; m.receiveShadow = !i; m.castShadow = !i; scene.add(m); return m; });
  const refill = K => K.mesh.forEach((m, i) => { if (!m) return; const a = m.geometry.index; let n = 0; for (const s of K.sites) if (!s.near?.on) for (let j = s.range[i][0]; j < s.range[i][1]; j++) a.array[n++] = j; a.needsUpdate = true; m.geometry.setDrawRange(0, n); m.visible = n > 0; });
  if (signs.length) { const m = signMesh([signs]); m.geometry.boundingSphere.radius += 30; scene.add(m); }
  Object.values(clusters).forEach(refill);
  const away = (s, x, z) => { const a = x - s.x, b = z - s.z, c = cos(s.ry), n = sin(s.ry), X = a * c - b * n, Z = a * n + b * c; return Math.hypot(Math.max(s.x0 - X, 0, X - s.x1), Math.max(s.z0 - Z, 0, Z - s.z1)); };
  const show = (s, on) => { if (on && !s.near) { const k = new Kit(); TYPES[s.type](k, { ...s.o }); const g = new T.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = s.ry; for (const [pen, mat, sh] of [[k.near, MAT.solid, 1], [k.lit, MAT.glow, 0]]) if (pen.p.length) { const m = new T.Mesh(pen.geometry(), mat); m.geometry.boundingSphere.radius += 6; m.castShadow = !!sh; m.receiveShadow = !!sh; g.add(m); } scene.add(g); g.updateMatrixWorld(true); s.near = { g }; } if (s.near) { s.near.on = on; s.near.g.visible = on; } };
  const drop = s => { if (!s.near) return; scene.remove(s.near.g); s.near.g.traverse(o => o.geometry?.dispose()); s.near = null; };
  let wait = 0, px = 1e9, pz = 1e9;
  const settle = (x, z) => { const d = list.map(s => [away(s, x, z) - (s.near?.on ? 5 : 0), s]).sort((a, b) => a[0] - b[0]), want = new Set(d.slice(0, most).filter(q => q[0] < reachR).map(q => q[1])), dirty = new Set(); let made = 0;
    for (const s of list) { const on = want.has(s); if (on !== !!s.near?.on) { if (on && !s.near && made++ > 1) { px = 1e9; continue; } show(s, on); dirty.add(clusters[s.c]); } else if (!on && s.near && away(s, x, z) > 95) drop(s); } dirty.forEach(refill); };
  return { list, clusters, away, settle, update(dt, time, pos) { if ((wait -= dt) > 0 || Math.hypot(pos.x - px, pos.z - pz) < 2) return; wait = .25; px = pos.x; pz = pos.z; settle(px, pz); } };
}
export { Kit, TYPES, K0, FH, VD, run, core, window_ };
