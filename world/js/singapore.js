// Singapore: estate, hawker centre, viaduct, bay, and everything beyond the playable edge. All shapes are original and built in code.
import { PLAY, FIT, TOWERS, drawPlay, drawFit, drawTower } from './playground_kit.js?v=12312111';
import { reads } from './signread.js?v=12312111'; import { T, U, G as G0, Paint as Paint0, MAT, soft, rnd, reseed, clamp, bendAt } from './core.js?v=12312111';
import { groundAt, pathAt, deckAt, PATHS, SPOT, FLAT, WALKS } from './world.js?v=12312111';
import { circles, boxes, movers } from './props.js?v=12312111'; import { onRoad } from './solid.js?v=12312111'; import { buildRoad } from './road.js?v=12312111'; import { buildBridgeLifts } from './bridge_lift.js?v=12312111'; import { buildTownland } from './townland.js?v=12312111'; import { buildCanal, buildGreens } from './canal.js?v=12312111';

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
export const boardCount = () => words.length, dropBoards = n => { words.length = n; };
export function board(t, x, y, z, w, h, o = {}) { const c = cos(TX.ry), s = sin(TX.ry); words.push({ t, w, h, bg: C.teal, fg: '#fffaf0', ...o, x: TX.x + x * c + z * s, y: TX.y + y, z: TX.z - x * s + z * c, ry: TX.ry + (o.ry || 0) }); }
function buildBoards(scene) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 2048; const g = cv.getContext('2d'), cell = {}, set = [0, 1].map(() => ({ P: [], N: [], Q: [] })), R = 72; let cx = 0, cy = 0;
  for (const b of words) { const { P, N, Q } = set[b.city ? 1 : 0];
    const k = [b.t, b.bg, b.fg, (b.w / b.h).toFixed(1)].join(), w = Math.min(1000, Math.round(R * b.w / b.h));
    if (!cell[k]) { if (cx + w > 1024) { cx = 0; cy += R + 2; } g.fillStyle = b.bg; g.fillRect(cx, cy, w, R); const f = Math.min(R * .72, w * .86 / [...b.t].reduce((n, c) => n + (c < 'z' ? .6 : 1), 0)); g.font = `900 ${f}px "Noto Sans SC","PingFang SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b.fg; if (b.t === '@') { g.save(); g.translate(cx + w / 2, cy + R / 2); g.strokeStyle = g.fillStyle; g.lineWidth = 5.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(-3, -23, 5.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(-3, -13); g.lineTo(-2, 4); g.lineTo(11, 4); g.lineTo(17, 20); g.lineTo(22, 18); g.moveTo(-3, -6); g.lineTo(9, -6); g.stroke(); g.beginPath(); g.arc(-2, 11, 14, -2.4, .75, true); g.stroke(); g.restore(); } else g.fillText(b.t, cx + w / 2, cy + R * .53); cell[k] = [cx + 1, cy + 1, cx + w - 1, cy + R - 1]; cx += w + 2; }
    const [u0, v0, u1, v1] = cell[k].map((v, i) => v / (i % 2 ? 2048 : 1024)), c = cos(b.ry), s = sin(b.ry), at = (i, j) => { P.push(b.x + i * b.w / 2 * c, b.y + j * b.h / 2, b.z - i * b.w / 2 * s); N.push(s, 0, c); Q.push(i < 0 ? u0 : u1, 1 - (j < 0 ? v1 : v0)); };
    at(-1, -1); at(1, -1); at(1, 1); at(-1, -1); at(1, 1); at(-1, 1);
  }
  if (cy > 2048 - R) console.error('boards: picture is full', cy);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const f = (a, n) => new T.Float32BufferAttribute(a, n); set.forEach(({ P, N, Q }, i) => { if (!P.length) return; const geo = new T.BufferGeometry(); geo.setAttribute('position', f(P, 3)); geo.setAttribute('normal', f(N, 3)); geo.setAttribute('uv', f(Q, 2));
  const m = new T.Mesh(geo, soft({ board: 1, see: 1, ...(i ? { city: 1 } : {}) }, { vertexColors: false, map: t, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; scene.add(m); reads(m, words.filter(b => !!b.city === !!i)); });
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

/* ---------- access for everyone: tactile paving, steps with nosing, ramps, handrails ---------- */
export const tactile = (p, x, y, z, w, d) => { p.q('#f2c230', x, y, z, w, .025, d); const n = Math.round(w / .3); for (let i = 0; i < n; i++) p.q('#d9a51c', x - w / 2 + (i + .5) * w / n, y + .025, z, .09, .02, d * .8); };
let WK = null; const wpt = (X, Z) => { const c = cos(TX.ry), s = sin(TX.ry); return [TX.x + X * c + Z * s, TX.z - X * s + Z * c]; };
const raised = r => { WK = { x: TX.x, z: TX.z, r, w: [], k: [] }; WALKS.push(WK); };
const walk = (X0, Z0, X1, Z1, hw, y0, y1) => WK.w.push([...wpt(X0, Z0), ...wpt(X1, Z1), hw, TX.y + y0, TX.y + y1]);
const guard = (X0, Z0, X1, Z1, y0, y1) => WK.k.push([...wpt(X0, Z0), ...wpt(X1, Z1), TX.y + y0, TX.y + y1]);
// railing from a to b, both given at floor height; balusters stand upright on a slope too
function railing(p, a, b, c, o = {}) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / (o.gap || .42))), h = o.h || .95, up = (q, y) => [q[0], q[1] + y, q[2]]; p.bar(c, up(a, h), up(b, h), .055, 6).bar(c, up(a, .16), up(b, .16), .03, 4); if (o.mid) p.bar(c, up(a, h * .62), up(b, h * .62), .035, 4); for (let i = 0; i <= n; i++) { const t = i / n, big = i % 4 === 0 || i === n; p.q(c, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, big ? .09 : .04, h, big ? .09 : .04, { r: [0, o.ry || 0, 0] }); } guard(a[0], a[2], b[0], b[2], a[1], b[1]); }
// a flight along x: from (x0, y0) to (x1, y1), centre line z, full width w. Every step has a yellow nosing.
function flight(p, x0, y0, x1, y1, z, w, n, rail) { const dx = (x1 - x0) / n, dy = (y1 - y0) / n; for (let i = 0; i < n; i++) { const X = x0 + dx * (i + .5), top = y0 + dy * (i + 1), full = top < 2.1; p.q(i % 2 ? '#e8dfce' : '#ddd3c0', X, full ? Math.min(0, y0) : top - .5, z, Math.abs(dx) + .01, full ? top - Math.min(0, y0) : .5, w).q('#f2c230', X - dx * .42, top + .002, z, .09, .02, w - .1); }
  walk(x0, z, x1, z, w / 2, y0, y1); for (const s of [-1, 1]) { const Z = z + s * (w / 2 - .06); railing(p, [x0, y0, Z], [x1, y1, Z], rail, { gap: .5, mid: 1 }); } }

/* ---------- 九重葛: a long trough that spills over both ways ---------- */
const BRACT = (() => { let g; return () => g ||= (() => { const P = [], N = [], t = (a, b, c) => { for (const q of [a, b, c, a, c, b]) { P.push(...q); N.push(0, .8, .6); } }; for (let i = 0; i < 3; i++) { const a = i * 2.094, b = a - .78, c = a + .78, m = [cos(a) * 1.12, sin(a) * 1.12, .62], u = [cos(b) * .72, sin(b) * .72, .3], v = [cos(c) * .72, sin(c) * .72, .3]; t([0, 0, 0], u, m); t([0, 0, 0], m, v); } /* three broad papery bracts, seen from both sides */ const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G2.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return G2; })(); })();
const BG = [['#e02f93', '#f04fae', '#c81f7e'], ['#ff9fc6', '#ffc0da', '#f77fb0'], ['#ff8a3c', '#ffab58', '#f56f2e'], ['#fffdf6', '#fff2ea', '#ffe3ee']];
export function bougTrough(p, f, a, b, y, out, k0 = 0, dense = 1) { // a, b: [x, z] ends; out: [x, z] pointing away from the walkway
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, X = t => a[0] + ux * t, Z = t => a[1] + uz * t, w = Math.abs(ux) > .5; p.q('#f1e8d6', X(L / 2), y, Z(L / 2), w ? L : .52, .4, w ? .52 : L).q('#d8cdb8', X(L / 2), y + .4, Z(L / 2), w ? L : .6, .06, w ? .6 : L);
  const n = Math.round(L / .46), face = Math.atan2(out[0], out[1]); for (let i = 0; i < n; i++) { const t = (i + .5) * L / n, hang = .5 + .45 * sin(i * 1.9) + rnd() * .3, pal = BG[(k0 + Math.floor((i + sin(i * .7) * 1.2) / 3.2 + 8)) % 4], hi = .16 * sin(i * 1.3);
    f.ball(i % 2 ? '#4c9f49' : '#64b551', X(t), y + .58 + hi * .5, Z(t), [.4, .33, .4], { grad: [.7, 1.12] }, 0).ball(i % 2 ? '#5aab4c' : '#468f45', X(t) + out[0] * .36, y + .3 - hang * .5, Z(t) + out[1] * .36, [w ? .34 : .2, .3 + hang * .42, w ? .2 : .34], { grad: [.62, 1.05] }, 0);
    const m = Math.round(22 * dense); for (let j = 0; j < m; j++) { const q = j / m, over = q > .42, u = (rnd() - .5) * .62, r = rnd() * 6.3, o1 = over ? .52 + rnd() * .1 : (rnd() - .68) * .8, yy = over ? y + .45 - (q - .42) / .58 * (.35 + hang) : y + .84 + hi + rnd() * .12 - Math.abs(o1) * .3; f.add(BRACT(), pal[j % 3], [X(t + u) + out[0] * o1, yy, Z(t + u) + out[1] * o1], { puff: [X(t) - out[0] * .5, y - .9, Z(t) - out[1] * .5], s: .12 + rnd() * .05, r: over ? [-.25, face + (rnd() - .5), r] : [-1.15 + rnd() * .5, face + (rnd() - .5) * 2, r], grad: [.94, 1.08], j: .07 }); } }
}
// 行人天桥: deck along z, a flight at each end going off to one side, planters all along. turn[0] is the far end (-z), turn[1] the near end.
function footbridge(p, g, f, o) {
  const { L, H = 4.7, run = 6.8, turn = [1, 1], green = '#3f9a6e', lift, pier } = o, e = L / 2, W = 1.35, sw = 2.1; raised(run + e + 4);
  p.q('#f3ead9', 0, H - .45, 0, W * 2 + .1, .4, L).q('#d9a48c', 0, H - .05, 0, W * 2 - .1, .05, L - .1).q('#c9beaa', 0, H - .8, 0, 1.2, .36, L - 1); walk(0, -e, 0, e, W, H, H);
  for (const z of [-1, 1]) { const Z = z * (pier || e - 3); p.box('#f3ead9', 0, -.4, Z, .95, H - .3, .8, .12).q('#e3d6bf', 0, H - 1.15, Z, 2.4, .36, .9); circles.push([0, Z, .62]); railing(p, [-W, H, z * e], [W, H, z * e], green); bougTrough(p, f, [lift ? -W + .35 : -W - .3, z * (e + .3)], [W + .3, z * (e + .3)], H - .12, [0, z], z + 1, .9); }
  for (const s of [-1, 1]) { if (lift && turn[0] !== s) { const c = e - sw / 2 - .1; for (const [a, b] of [[-e, -c - 1.05], [-c + 1.05, c - 1.05], [c + 1.05, e]]) if (b > a) railing(p, [s * W, H, a], [s * W, H, b], green); bougTrough(p, f, [s * (W + .3), -c + 1.7], [s * (W + .3), c - 1.7], H - .12, [s, 0], s + 1); continue; } // open at the two lift landings, js/bridge_lift.js
    const a = turn[0] === s ? -e + sw + .2 : -e, b = turn[1] === s ? e - sw - .2 : e; railing(p, [s * W, H, a], [s * W, H, b], green); bougTrough(p, f, [s * (W + .3), a], [s * (W + .3), b], H - .12, [s, 0], s + 1); }
  [-1, 1].forEach((z, i) => { const d = turn[i], Z = z * (e - sw / 2 - .1); flight(p, d * (W + run), 0, d * W, H, Z, sw, 18, green); p.bar('#e3d6bf', [d * (W + run - 1.6), 1, Z], [d * W, H - .75, Z], .3, 6); tactile(p, d * (W + run + .5), .0, Z, .6, sw); tactile(p, d * (W - .35), H, Z, .5, sw - .2); g.q('#fff3c4', 0, H + .02, z * (e - .12), 1.6, .1, .06); });
}
// many copies of one moving part in a single draw
function moving(scene, x, z, paint, n, fn) { const m = new T.InstancedMesh(paint.geometry(), MAT.solid, n), mt = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), at = (i, a, b, c, rx, ry, rz) => m.setMatrixAt(i, mt.compose(v.set(a, b, c), q.setFromEuler(EE.set(rx, ry, rz)), one)); fn(at, 0); m.computeBoundingSphere(); m.boundingSphere.radius += 6; m.receiveShadow = true; scene.add(m); movers.push({ m, x, z, fn: (o, t) => { fn(at, t); m.instanceMatrix.needsUpdate = true; } }); }

/* ---------- flats ---------- */
export function hdb(p, g, o) {
  if (/^(108|112|116|216)$/.test(o.num)) return; // these four stand in js/estate.js, each from a different decade
  const { x = 0, z = 0, w = 16, d = 4.4, F = 9, c = [C.coral, C.gold, C.teal], num = '', wall = '#fff2da', solid } = o, H = 1.6, vd = 2.9, top = vd + F * H, f = z + d / 2;
  p.q(wall, x, vd, z, w, F * H, d); p.q('#f0ddb8', x, 0, z, w + .6, .1, d + 1.6);
  const nc = Math.round(w / 3); for (let i = 0; i <= nc; i++) for (const s of [-1, 1]) { const X = x - w / 2 + .3 + i * (w - .6) / nc; p.q(C.white, X, 0, z + s * (d / 2 - .3), .5, vd, .5).q('#c0563f', X, .02, z + s * (d / 2 - .3), .54, .95, .54); if (!solid) circles.push([X, z + s * (d / 2 - .3), .34]); }
  const lx = x + (o.lift ?? w * .5 - 3.4); p.q(c[0], lx, 0, z, 2.6, top + 1.5, d + 1.5).q(wall, lx, top + 1.5, z, 3, .3, d + 1.9); if (!solid) boxes.push([lx - 1.3, lx + 1.3, z - d / 2 - .5, f + .75]);
  { const X = lx, Z = z + d / 2 + .77; p.q('#5d6b70', X, .1, Z, 1.9, 2, .05); for (const s of [-1, 1]) p.q('#c9d2d4', X + s * .45, .14, Z + .03, .86, 1.86, .04); p.q(C.white, X + 1.12, .85, Z + .02, .2, .5, .05); tactile(p, X, .1, Z + .55, 1.8, .6); if (!num) board('@', X, 2.45, Z + .05, .6, .6, { bg: '#2c6fb8' }); else board('@', X - 1.05, 1.5, Z + .04, .42, .42, { bg: '#2c6fb8' }); }
  if (solid) { const b = z - d / 2 + .16; p.q('#8a9a9c', x - w * .3, .1, b, 1, 2, .1).q('#c9b79a', x + w * .06, 0, b, w * .5, .8, .08); for (let i = 0; i < 3; i++) p.q(C.white, x - w * .1 + i * w * .16, 1.5, b, 1, .7, .1).q('#5f7f8b', x - w * .1 + i * w * .16, 1.56, b - .03, .86, .58, .1); } // ground floor rear: service door, dado, high windows
  for (let k = 0; k < F; k++) {
    const y = vd + k * H, col = c[k % c.length]; p.q(C.shade, x, y + .6, f + .015, w - .3, H - .72, .05); p.q(col, x, y, f + .62, w, .66, .12); p.q(wall, x, y - .08, f + .34, w, .13, .7).q(C.white, x, y + .8, f + .62, w, .06, .06);
    const n = Math.round(w / 2); for (let i = 0; i < n; i++) { const X = x - w / 2 + 1 + i * (w / n); { const back = z - d / 2, small = i % 3 === 2; p.q('#e9c9b3', X, y + .1, back - .02, 1.3, .4, .06).q(C.white, X, y + .52, back - .03, small ? .62 : 1.24, small ? .56 : .84, .07).q('#5f7f8b', X, y + .58, back - .05, small ? .5 : 1.12, small ? .44 : .72, .07); if (!small) { ((i + k) % 2 ? p : g).q(['#f0c8b4', '#ffe9ab', '#b9cfe0'][(i + k * 2) % 3], X - .3, y + .58, back - .07, .42, .72, .05); p.q(C.white, X, y + .58, back - .08, .05, .72, .05); } if (i % 3 === 0) p.q('#dcd8ca', X + .85, y, back - .07, .1, H, .1); } if (Math.abs(X - lx) < 1.5) continue; p.q([C.wood, C.teal, C.brick, C.navy][(i * 3 + k) % 4], X - .4, y + .1, f + .06, .5, 1.12, .06); ((i * 5 + k * 3) % 3 ? g : p).q((i * 5 + k * 3) % 3 ? '#ffe9ab' : C.navy, X + .35, y + .62, f + .06, .66, .52, .06);
      if ((i * 7 + k * 5) % 6 === 0) p.ball(C.green, X + .1, y + .76, f + .55, [.3, .2, .18], {}, 0).ball(C.mag, X + .25, y + .84, f + .6, .12, {}, 0);
      if ((i * 3 + k * 7) % 5 === 1) { p.bar(C.wood, [X, y + .72, f + .6], [X, y + .8, f + 2.1], .035, 5); for (let j = 0; j < 3; j++) p.q([C.red, C.white, C.blue, C.gold, C.pink][(i + k + j) % 5], X, y + .12 + (j % 2) * .12, f + .95 + j * .42, .05, .6 - (j % 2) * .12, .36); }
      if ((i + k) % 3 === 0) p.q(C.white, X + .75, y + .3, z - d / 2 - .18, .46, .4, .3); }
    p.q('#7c8b8e', lx, y + .5, z - d / 2 - .77, .5, .8, .08); p.q(C.white, x, y - .05, z - d / 2 - .06, w, .1, .2); for (const s of [-1, 1]) p.q(C.white, x + s * (w / 2 + .05), y + .52, z - d * .28, .09, .84, .9).q('#5f7f8b', x + s * (w / 2 + .07), y + .58, z - d * .28, .09, .72, .78);
    for (const s of [-1, 1]) p.q(c[(k + (s > 0 ? 1 : 0)) % c.length], x + s * (w / 2 + .03), y, z + d * (.24 - .04 * (k % 3)), .06, H, d * (.4 + .08 * (k % 3)));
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
export function supertree(p, g, f, x, z, h, c = C.mag) {
  const r = h * .33; p.add(G.lathe([[.95, 0], [.55, .12], [.42, .5], [.5, .72], [.95, .88], [1.35, .94]], 12), c, [x, 0, z], { s: [1, h, 1], grad: [.8, 1.1] });
  for (let i = 0; i < 14; i++) { const a = i * PI / 7, m = r * .55; p.bar(i % 2 ? c : C.lilac, [x + cos(a) * .48, h * .62, z + sin(a) * .48], [x + cos(a) * m, h * .9, z + sin(a) * m], .07, 5).bar(i % 2 ? c : C.lilac, [x + cos(a) * m, h * .9, z + sin(a) * m], [x + cos(a) * r, h, z + sin(a) * r], .06, 5); }
  p.add(G.torus(1, .025), c, [x, h, z], { s: r, r: [PI / 2, 0, 0] }).add(G.torus(1, .03), C.lilac, [x, h * .9, z], { s: r * .55, r: [PI / 2, 0, 0] }); g.add(G.torus(1, .022), '#ffd6f0', [x, h * .955, z], { s: r * .78, r: [PI / 2, 0, 0] }).add(G.torus(1, .05), '#fff0a8', [x, h * .3, z], { s: .56, r: [PI / 2, 0, 0] });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .3 + (i / 26) * h * .72, q = .5 + (y < 1.5 ? .25 : 0); f.ball([C.green, C.green2, '#a2d95f', C.mag, C.green, C.gold][i % 6], x + cos(a) * q, y, z + sin(a) * q, [.36, .42, .36], { j: .07 }, 0); } circles.push([x, z, 1]);
}
export const durian = (p, g, x, z, rx, ry, rz) => { p.add(G.dome(), '#9db9b4', [x, 1, z], { s: [rx, ry, rz], grad: [.8, 1.1] }); g.q('#ffe9ab', x, .9, z + rz * .72, rx * 1.1, .8, .1); for (let j = 0; j < 9; j++) { const e = .1 + j * .155, n = Math.round(26 * cos(e)) + 3; for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * PI * 2, X = cos(a) * cos(e), Z = sin(a) * cos(e), l = 1.03; p.add(G.cyl(0, 1, 4), (i + j) % 3 ? '#e2c16f' : '#f2d88f', [x + X * rx * l, 1 + sin(e) * ry * l, z + Z * rz * l], { s: [.34, .62, .34], r: [0, -a, e - PI / 2], grad: [.8, 1.12] }); } } };

/* ---------- viaducts ---------- */
function beyond(scene) { // the town around the walking area is in js/townland.js; here only the plane high above
  buildTownland(scene);
  const pl = new Paint(); pl.add(G.cap(1, 9), C.white, [0, 0, 0], { r: [0, 0, PI / 2] }).q(C.white, 0, -.3, 0, 2.2, .2, 13).q(C.white, -5, .2, 0, 1.2, .16, 5).add(G.rbox(1.7, 2.8, .2, .06), C.coral, [-5.2, 1.9, 0], { r: [0, 0, .3] }).q(C.navy, 1, .3, 0, 7, .3, 2.02); const pm = pl.mesh(MAT.body, false); pm.frustumCulled = false; scene.add(pm);
  movers.push({ m: pm, x: 0, z: 0, far: 1, fn: (o, tm) => { const k = (tm / 62) % 1, x = 210 - k * 420, z = 40 - k * 90; o.position.set(x, 62 + bendAt(x, z) * .6 + 16 * k, z); o.rotation.set(0, PI - .21, -.06); } });
}

/* ---------- street things seen on neighbourhood paths: drain gratings, slatted benches on concrete, green bins ---------- */
function streets(scene) {
  const seats = [], far = (x, z, r) => Object.values(SPOT).every(s => Math.hypot(x - s[0], z - s[1]) > r) && FLAT.every(q => Math.abs(x - q[0]) > q[2] + 1.4 || Math.abs(z - q[1]) > q[3] + 1.4) && !(x > -43 && x < 4 && z > -26 && z < 25);
  place(scene, 0, 0, p => { let run = 5; for (const L of PATHS) for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, ry = Math.atan2(-v, u);
    for (let k = 3; k < l - 3; k += 1) { run++; const X = a + u * k, Z = b + v * k, s = run % 2 ? 1 : -1; if (Z < -33) continue;
      if (run > 7) { const x = X - v * s * .78, z = Z + u * s * .78, y = groundAt(x, z); if (y > .8 && deckAt(x, z) < 0 && !onRoad(x, z, .8) && far(x, z, 3)) { run = run % 2; const o = { r: [0, ry, 0] }; p.q('#8d877b', x, y - .05, z, 1.15, .085, .46, o); for (let j = -3; j < 4; j++) p.q('#4f4c47', x + u * j * .145, y + .02, z + v * j * .145, .07, .03, .36, o); } }
      if ((k | 0) % 6 === 4) for (const e of [1, -1]) { const x = X - v * e * 3, z = Z + u * e * 3; if (seats.length < 14 && !onRoad(x, z, 1.9) && groundAt(x, z) > .95 && Math.abs(groundAt(x - 1, z) - groundAt(x + 1, z)) < .5 && pathAt(x, z) > 2.7 && far(x, z, 8.5) && seats.every(q => Math.hypot(q[0] - x, q[1] - z) > 15) && circles.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + 1.7)) { seats.push([x, z, ry + (e > 0 ? PI : 0)]); break; } } } } }, { y: 0, far: 1 });
  place(scene, 0, 0, p => seats.forEach(([x, z, ry], i) => { // one mesh for all of them, so they cost a single draw
    const cs = cos(ry), sn = sin(ry), y = groundAt(x, z), o = { r: [0, ry, 0] }, at = (X, Z) => [x + X * cs + Z * sn, z - X * sn + Z * cs], q = (c, X, Y, Z, w, h, d) => { const a = at(X, Z); p.q(c, a[0], y + Y, a[1], w, h, d, o); };
    q('#c3bcae', 0, -.06, 0, 2.7, .12, 1.3); for (const s of [-1, 1]) { q('#5b5a58', s * .75, .05, -.05, .09, .48, .5); q('#5b5a58', s * .75, .5, -.3, .09, .55, .08); circles.push([...at(s * .5, -.05), .42]); } for (let k = 0; k < 3; k++) { q('#a8693f', 0, .52, .14 - k * .17, 1.9, .06, .13); q('#a8693f', 0, .66 + k * .15, -.33, 1.9, .11, .05); }
    if (i % 2 === 0) { const a = at(1.75, 0); p.cyl('#1f8a63', a[0], y, a[1], .29, .27, .95, {}, 12).cyl('#17694c', a[0], y + .95, a[1], .33, .3, .14, {}, 12); q('#123f31', 1.75, .68, .27, .3, .14, .06); circles.push([...a, .34]); } }), { y: 0 });
}

/* ---------- neighbourhood life: playground, fitness corner, coffee shop, shelter, racks and bins ---------- */
const RING = (() => { let g; return () => g ||= flat(new T.TorusGeometry(1, .09, 4, 12)); })();
export const armBench = (p, x, z, ry) => { const c = cos(ry), s = sin(ry), q = (col, X, y, Z, w, h, d) => p.q(col, x + X * c + Z * s, y, z - X * s + Z * c, w, h, d, { r: [0, ry, 0] }); q('#b77a48', 0, .48, 0, 2, .08, .5); q('#b77a48', 0, .72, -.27, 2, .3, .06); for (const X of [-.95, 0, .95]) { q('#4d5a58', X, 0, 0, .07, .76, .46); q('#4d5a58', X, .74, .02, .1, .06, .52); } for (const X of [-.55, .55]) circles.push([x + X * c, z - X * s, .4]); };
const pebble = (p, x, z, i, y = .07) => p.add(G.cyl(.55, 1, 5), ['#8f8a80', '#c9c0ae', '#6f7f83', '#b98f6d', '#e6dfd0'][i % 5], [x, y, z], { s: [.1 + (i % 3) * .02, .09, .085], r: [0, i * 1.7, 0] });
const vivid = (p, k = 1.5) => { const c = p.c; for (let i = 0; i < c.length; i += 3) { const l = c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11; for (let j = 0; j < 3; j++) c[i + j] = Math.max(.004, Math.min(1, l + (c[i + j] - l) * k)); } }; // playground paint is bright
function estateLife(scene) {
  /* 游乐场, 健身角落: shapes in js/playground_kit.js, movement and children in js/playground.js */
  { const k = { circles, board, armBench, pebble }; place(scene, PLAY.x, PLAY.z, p => { drawPlay(p, k); vivid(p); }); place(scene, FIT.x, FIT.z, p => drawFit(p, k)); }
  /* 咖啡店: raised floor, steps and a ramp at the front, open sides */
  place(scene, 64.4, 17.2, (p, g, f) => {
    const H = .6, Y = H; raised(9); p.q('#e3dac8', 0, 0, -1.3, 9.2, H, 5.8); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) p.q('#c98f77', -3.8 + i * 1.52, H, -3.45 + j * 1.45, 1.5, .012, 1.43); walk(-4.6, -1.3, 4.6, -1.3, 2.9, H, H);
    p.q('#d9d0bd', .2, 0, 2.15, 3.4, H, 1.12); walk(-1.5, 2.1, 1.9, 2.1, .62, H, H); for (let i = 0; i < 3; i++) p.q(i % 2 ? '#e8dfce' : '#ddd3c0', -.4, 0, 2.86 + i * .36, 2, H - (i + 1) * .15, .37).q('#f2c230', -.4, H - (i + 1) * .15, 3.0 + i * .36, 1.9, .016, .08); walk(-.4, 4, -.4, 2.6, 1, 0, H);
    { const l = Math.hypot(2.9, H), a = -Math.atan2(H, 2.9); p.q('#d3c9b6', 3.3, H / 2 - .1, 2.1, l, .1, 1.1, { r: [0, 0, a] }); for (let i = 0; i < 6; i++) p.q('#c3b8a3', 2.1 + i * .48, 0, 2.1, .49, H * (1 - (i + .6) / 6), 1.04); } walk(4.75, 2.1, 1.85, 2.1, .56, 0, H); tactile(p, 4.95, .01, 2.1, .4, 1.1); board('@', 4.4, 1.35, 2.75, .5, .5, { bg: '#2c6fb8' }); p.q(C.white, 4.4, 0, 2.72, .06, 1.6, .05); circles.push([4.4, 2.85, .06]);
    const R = '#b9c4c6'; railing(p, [1.95, H, 2.66], [4.65, .02, 2.66], R, { gap: .55 }); railing(p, [1.95, H, 1.55], [4.6, H, 1.55], '#3f9a6e', { gap: .5 }); railing(p, [-4.55, H, 1.55], [-1.55, H, 1.55], '#3f9a6e', { gap: .5 }); railing(p, [-1.45, H, 1.6], [-1.45, H, 2.6], R); for (const x of [-1.36, .56]) railing(p, [x, 0, 3.95], [x, H, 2.7], R, { gap: .45 }); railing(p, [.7, H, 2.66], [1.8, H, 2.66], R); for (const x of [-4.55, 4.55]) railing(p, [x, H, -2.5], [x, H, 1.5], '#3f9a6e', { gap: .5 });
    for (const x of [-4.4, -1.6, 1.85, 4.4]) { p.q('#fff3d9', x, H, 1.35, .34, 3.1, .34).q('#c0563f', x, H, 1.35, .38, .9, .38); circles.push([x, 1.35, .2]); }
    p.q('#f7efe0', 0, H + 3.1, -1.1, 10, .3, 6.6).q('#e2604d', 0, H + 3.02, 2.24, 10.1, .55, .12); board('咖啡店', 0, H + 3.75, 2.2, 3.4, .95, { bg: '#c0392f', fg: '#ffe9ab' }); p.q('#c0392f', 0, H + 3.25, 2.1, 3.6, 1.05, .1); for (const s of [-1, 1]) p.q('#8a5140', 0, H + 3.4, -1.1 + s * 1.65, 10.2, .16, 3.6, { r: [s * .2, 0, 0] });
    p.q('#f2e2c4', 0, H, -4, 9.2, 3.1, .3); [['鸡饭', C.gold, C.ink], ['云吞面', C.red], ['煎饼', C.teal], ['饮料', '#2f6fae']].forEach(([t, c, fg], i) => { const x = -3.4 + i * 2.27; p.q('#dfe5e2', x, Y, -2.95, 2.1, .95, .75).q('#fffaf0', x, Y + .95, -2.95, 2.16, .07, .82).q(c, x, Y + 2.15, -2.85, 2.16, .62, .14); g.q('#ffeab0', x, Y + 1.05, -3.8, 2, 1.05, .05); board(t, x, Y + 2.46, -2.77, 1.9, .54, { bg: c, fg: fg || '#fffaf0' }); for (const s of [-1.08, 1.08]) p.q('#e8d5b2', x + s, Y, -3.3, .1, 2.8, 1.5); for (let k = 0; k < 4; k++) i === 3 ? p.cyl(['#8a4b2c', '#f6b26b', '#d9e3da', '#5b3a29'][k], x - .7 + k * .45, Y + 1.02, -2.9, .1, .08, .28, {}, 7) : p.cyl('#fffaf0', x - .7 + k * .45, Y + 1.02, -2.9, .19, .11, .1, {}, 9).ball(['#e8b04a', '#7fbf5a', '#d9764a'][(k + i) % 3], x - .7 + k * .45, Y + 1.13, -2.9, [.13, .06, .13], {}, 0); circles.push([x - .75, -2.95, .5], [x, -2.95, .5], [x + .75, -2.95, .5]); });
    [[-3.2, -.5], [-.3, -.75], [2.4, -.55]].forEach(([x, z], i) => { p.cyl('#cfc8bc', x, Y, z, .34, .3, .06, {}, 10).cyl('#8d989b', x, Y, z, .07, .07, .7, {}, 6).cyl('#f4f0e8', x, Y + .7, z, .72, .72, .08, {}, 20).cyl('#d5cec2', x, Y + .66, z, .69, .69, .04, {}, 20); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .5 + i * .3, X = x + cos(a) * 1.02, Z = z + sin(a) * 1.02; p.cyl([C.red, '#3c7ec0', C.gold, C.teal][(k + i) % 4], X, Y, Z, .2, .24, .44, {}, 9); } p.cyl('#fffaf0', x + .2, Y + .78, z + .1, .11, .08, .13, {}, 8).cyl('#6b3f26', x + .2, Y + .9, z + .1, .095, .095, .015, {}, 8).cyl(C.coral, x - .25, Y + .78, z - .12, .2, .13, .09, {}, 9); circles.push([x, z, 1.05]); });
    { const x = 4.0, z = .1; for (const a of [-.42, .42]) for (const b of [-.3, .3]) p.q('#8d989b', x + b, Y, z + a, .05, 1.7, .05); for (let k = 0; k < 4; k++) { p.q('#c2cbcd', x, Y + .25 + k * .38, z, .66, .03, .9); for (let j = 0; j < 2 + k % 2; j++) p.q([C.red, '#3c7ec0', '#7ccb5c', C.gold][(k + j) % 4], x, Y + .29 + k * .38 + j * .05, z, .56, .04, .78); } p.cyl('#fffaf0', x, Y + 1.72, z - .15, .18, .1, .1, {}, 8); board('托盘归还处', x - .02, Y + 2.15, z, 1.5, .42, { bg: '#2f9e62', ry: -PI / 2 }); p.q('#2f9e62', x + .03, Y + 1.94, z, .05, .44, 1.54); circles.push([x, z - .2, .38], [x, z + .2, .38]); }
    for (const x of [-2.2, 1.6]) p.cyl('#8d989b', x, Y + 2.6, -.4, .035, .035, .5, {}, 5); g.q('#fff6d8', 0, Y + 3.02, -1.6, 7.5, .05, .14);
  }, { ry: PI / 2 });
  { const y = groundAt(64.4, 17.2), q = new Paint(); q.cyl('#6b7478', 0, -.05, 0, .13, .13, .12, {}, 8); for (let i = 0; i < 4; i++) q.q('#a9764c', cos(i * 1.571) * .5, -.02, sin(i * 1.571) * .5, .78, .025, .17, { r: [.12, -i * 1.571, 0] }); moving(scene, 64.4, 17.2, q, 2, (at, t) => { at(0, 64, y + 3.18, 19.4, 0, t * 4.2, 0); at(1, 64, y + 3.18, 15.6, 0, -t * 4.6, 0); }); }
  /* 凉亭: brown tiled shelter on a low plinth, chess table, steps and ramp */
  place(scene, -95.5, 9.4, (p, g, f) => {
    const H = .42; raised(8); p.q('#d9d0bd', -.6, 0, -.7, 5.6, H, 3.8).q('#c98f77', -.6, H, -.7, 5.3, .012, 3.5); walk(-3.4, -.7, 2.2, -.7, 1.9, H, H); for (const x of [-3.1, 1.9]) for (const z of [-2.3, .9]) { p.q('#fbf6ea', x, H, z, .32, 2.5, .32); circles.push([x, z, .24]); }
    p.q('#6e3f31', -.6, H + 2.5, -.7, 6.4, .14, 4.6).add(G.cyl(.32, 1, 4), '#9a5a45', [-.6, H + 3.2, -.7], { s: [4.55, 1.15, 3.25], r: [0, PI / 4, 0], grad: [.86, 1.08] }).q('#7d4637', -.6, H + 3.75, -.7, 2.1, .12, .3);
    for (let i = 0; i < 2; i++) p.q(i ? '#e8dfce' : '#ddd3c0', -1.5, 0, 1.4 + i * .36, 1.8, H * (2 - i) / 3, .37).q('#f2c230', -1.5, H * (2 - i) / 3, 1.53 + i * .36, 1.7, .016, .08); walk(-1.5, 2.2, -1.5, 1.1, .9, 0, H); { const a = -Math.atan2(H, 2.6); p.q('#d3c9b6', 3.45, H / 2 - .1, -1.4, Math.hypot(2.6, H), .1, 1.2, { r: [0, 0, a] }); for (let i = 0; i < 5; i++) p.q('#c3b8a3', 2.4 + i * .5, 0, -1.4, .5, H * (1 - (i + .7) / 5), 1.12); } walk(4.75, -1.4, 2.15, -1.4, .6, 0, H);
    const R = '#c9d2d4'; for (const z of [-2, -.8]) railing(p, [2.25, H, z], [4.7, .02, z], R, { gap: .6 }); for (const x of [-2.38, -.62]) railing(p, [x, 0, 2.15], [x, H, 1.2], R, { gap: .45 }); railing(p, [-3.35, H, -2.55], [2.1, H, -2.55], R, { gap: .6 }); railing(p, [-3.35, H, -2.5], [-3.35, H, 1.1], R, { gap: .6 });
    { const t = { cyl(c, x, y, z, a, b, h, o, n) { p.cyl(c, x, y + H, z, a, b, h, o, n); return t; }, q(c, x, y, z, w, h, d) { p.q(c, x, y + H, z, w, h, d); return t; } }; stoneTable(t, -.6, -.7, []); circles.push([-.6, -.7, 1.05]); } armBench(p, 3.6, 1.9, 0); armBench(p, -4.6, .8, PI / 2); bloomBox(p, f, 1.2, 0, 1.7, 1.8); circles.push([.7, 1.7, .4], [1.6, 1.7, .4]); });
  /* racks, recycling bins and notice board by blocks 108 and 112 */
  place(scene, -97.6, -21.6, (p, g) => { for (let i = 0; i < 6; i++) p.add(RING(), '#9aa5a8', [-2 + i * .8, .1, 0], { s: [.42, .75, .5], r: [0, PI / 2, 0] }); [[-1.6, C.red], [0, '#3c7ec0'], [1.6, C.gold]].forEach(([x, c]) => { for (const z of [-.55, .55]) p.add(RING(), '#3b3b42', [x, .36, z], { s: .34, r: [0, PI / 2, 0] }); p.bar(c, [x, .36, -.55], [x, .82, -.2], .035, 5).bar(c, [x, .82, -.2], [x, .85, .38], .035, 5).bar(c, [x, .36, .0], [x, .85, .38], .035, 5).bar(c, [x, .36, .0], [x, .82, -.2], .035, 5).bar(c, [x, .36, .55], [x, 1.02, .38], .035, 5).bar('#3b3b42', [x - .25, 1.02, .38], [x + .25, 1.02, .38], .03, 5).q('#3b3b42', x, .88, -.24, .17, .07, .3); }); for (let i = 0; i < 6; i++) circles.push([-2.2 + i * .88, 0, .55]);
    [['#2f6fae', 2.9], ['#2f9e62', 3.75], ['#f0a53c', 4.6]].forEach(([c, x], i) => { p.box(c, x, 0, 0, .74, 1.15, .7, .08).q('#3b3b42', x, 1.15, -.02, .8, .1, .78).q('#26333a', x, .85, .36, .4, .1, .03); board(['纸', '塑料', '金属'][i], x, .52, .37, .56, .36, { bg: C.white, fg: C.ink }); circles.push([x, 0, .48]); }); });
  place(scene, -86.4, -20.6, (p, g, f) => { for (const s of [-1, 1]) { p.q('#5d6b70', s * 1.2, 0, 0, .1, 2.2, .1); } p.q('#c08a57', 0, .85, 0, 2.5, 1.35, .1).q('#6e8f86', 0, .93, .055, 2.3, 1.18, .02).q('#5d6b70', 0, 2.2, .1, 2.8, .1, .6); [[-.75, 1.2, C.cream], [-.1, 1.15, '#ffd98a'], [.62, 1.25, '#bfe0e6'], [-.6, 1, '#f7a3b6']].forEach(([x, y, c], i) => p.q(c, x, y - .1, .07, .5, .62 - (i % 2) * .2, .015)); board('告示板', 0, 2.42, .12, 1.4, .36, { bg: C.teal }); circles.push([-1, 0, .3], [0, 0, .3], [1, 0, .3]); });
  linkway(scene, -71.5, -22.2, -71.5, -10.4, C.teal);
}
// what stands where, for labels later. Chinese is 待审.
export const FIXTURES = [
  { id: 'bridge_road', x: 44.5, z: 37.7, zh: '行人天桥', en: 'overhead bridge' }, { id: 'bougainvillea', x: 45.9, z: 37.7, zh: '九重葛', en: 'bougainvillea' },
  { id: 'bridge_lift', x: 41.4, z: 32.4, zh: '电梯', en: 'lift' }, { id: 'zebra', x: 55, z: 36.5, zh: '斑马线', en: 'zebra crossing' }, { id: 'tactile', x: 55, z: 33, zh: '导盲砖', en: 'tactile paving' }, { id: 'busstop', x: 35, z: 33.4, zh: '巴士站', en: 'bus stop' },
  { id: 'playground', x: -91, z: -14.4, zh: '游乐场', en: 'playground' }, { id: 'swing', x: -85.7, z: -16.4, zh: '秋千', en: 'swings' }, { id: 'slide', x: -95.6, z: -15, zh: '滑梯', en: 'slide' }, { id: 'climbnet', x: -88.3, z: -16.8, zh: '攀爬网', en: 'climbing net' }, { id: 'springrider', x: -86.2, z: -12.3, zh: '弹簧摇椅', en: 'spring rider' }, { id: 'playground_park', x: -63, z: 65, zh: '游乐场', en: 'playground' },
  { id: 'fitness', x: -86.5, z: 47.4, zh: '健身角落', en: 'fitness corner' }, { id: 'airwalker', x: -89.8, z: 45.2, zh: '漫步机', en: 'air walker' }, { id: 'pullup', x: -83.1, z: 45.1, zh: '单杠', en: 'pull-up bar' }, { id: 'twister', x: -88.1, z: 45.2, zh: '扭腰器', en: 'waist twister' }, { id: 'armwheel', x: -85.3, z: 48.1, zh: '手摇车', en: 'hand cycle' }, { id: 'reflexology', x: -84.8, z: 50.1, zh: '鹅卵石健康步道', en: 'reflexology path' },
  { id: 'coffeeshop', x: 64.4, z: 17.2, zh: '咖啡店', en: 'coffee shop' }, { id: 'trayreturn', x: 64.5, z: 13.2, zh: '托盘归还处', en: 'tray return station' }, { id: 'ramp', x: 66.5, z: 13.9, zh: '轮椅坡道', en: 'wheelchair ramp' }, { id: 'handrail', x: 67.5, z: 17.6, zh: '扶手', en: 'handrail' },
  { id: 'shelter', x: -96.1, z: 8.7, zh: '凉亭', en: 'shelter' }, { id: 'chess', x: -96.1, z: 8.5, zh: '棋盘桌', en: 'chess table' }, { id: 'seniorbench', x: -91.9, z: 11.3, zh: '有扶手的长椅', en: 'bench with armrests' }, { id: 'bikerack', x: -97.6, z: -21.6, zh: '脚踏车架', en: 'bicycle rack' }, { id: 'recycling', x: -93.85, z: -21.6, zh: '回收箱', en: 'recycling bins' }, { id: 'notice', x: -86.4, z: -20.6, zh: '告示板', en: 'notice board' },
  { id: 'letterbox', x: -93, z: -28.7, zh: '信箱', en: 'letterboxes' }, { id: 'voiddeck', x: -96.8, z: -27.6, zh: '组屋底层', en: 'void deck' }, { id: 'linkway', x: -71.5, z: -16.3, zh: '有盖走道', en: 'covered linkway' }, { id: 'garden', x: -47.5, z: 57.8, zh: '社区园圃', en: 'community garden' }
];

/* ---------- everything inside, except the school (js/campus.js) ---------- */
export const DOORS = { club: [54, 28.8], gym: [-84, 71.8] };
export function buildSingapore(scene) {
  if (!MAT.far) { MAT.far = soft({ plain: 1, far: 1, see: 1 }); const before = MAT.far.onBeforeCompile; // distant towns keep their colour: haze stops at two thirds
    MAT.far.onBeforeCompile = s => { before(s); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(smoothstep(fogNear, fogFar, vFogDepth) * .8, .56));'); }; }
  reseed(808);
  /* 个人: gym, playground, park connector, community garden */
  place(scene, -84, 68.6, (p, g, f) => {
    p.box('#fff2da', 0, 0, 0, 9, 4.4, 5.6, .15).box(C.teal, 0, 4.3, .2, 9.8, .4, 6.6, .12).q(C.coral, -3.5, 0, 2.9, 1.6, 5.4, .5).q(C.gold, -2.5, 0, 2.86, .3, 4.9, .4); g.q('#bfeef0', 1.6, .5, 2.83, 5.2, 2.2, .06); for (let i = 0; i < 5; i++) p.q(C.white, -1 + i * 1.3, .4, 2.88, .1, 2.4, .08); p.q(C.navy, 0, .05, 2.87, 1.9, 2.5, .1); g.q('#d9f7f4', -.42, .2, 2.94, .74, 2.2, .05).q('#d9f7f4', .42, .2, 2.94, .74, 2.2, .05);
    for (const s of [-1, 1]) { p.q(C.teal, s * 4.52, 0, 0, .06, 1, 5.3).q(C.gold, s * 4.53, 1, 0, .06, .18, 5.3); for (let i = 0; i < 3; i++) g.q('#bfeef0', s * 4.52, 1.8, -1.6 + i * 1.6, .06, 1.5, 1.2); board('健身房', s * 4.58, .5, 0, 2.6, .8, { bg: C.teal, ry: s * PI / 2 }); }
    board('健身房', 1.2, 3.55, 2.86, 3.6, 1, { bg: C.teal }); p.bar(C.stone2, [2.6, .95, 3.5], [4.2, .95, 3.5], .05); for (const s of [2.7, 4.1]) p.add(G.cyl(1, 1, 14), C.navy, [s, .95, 3.5], { s: [.42, .16, .42], r: [0, 0, PI / 2] }); p.q(C.stone2, 3.4, 0, 3.5, .5, .9, .3); bloomBox(p, f, -3.4, 0, 3.7, 2.2); boxes.push([-4.6, 4.6, -2.9, 2.95]); circles.push([3.4, 3.5, .8], [-3.4, 3.7, .9]);
  });
  const climb = (p, g, f) => {
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) p.cyl(C.gold, x, 0, z, .12, .12, 4, {}, 8); p.box(C.blue, 0, 1.6, 0, 2.6, .18, 2.6, .05).add(G.cyl(0, 1, 4), C.coral, [0, 4.6, 0], { s: [2.2, 1.3, 2.2], r: [0, PI / 4, 0] }).box(C.red, 0, 1.8, -1.2, 2.4, .7, .1, .04);
    p.add(rbox(1, .14, 3.3, .05), C.gold, [0, .95, 2.65], { r: [.52, 0, 0] }); for (const s of [-.5, .5]) p.add(rbox(.13, .4, 3.3, .05), C.red, [s, 1.05, 2.65], { r: [.52, 0, 0] }); for (let i = 0; i < 5; i++) p.bar(C.lilac, [-2.3 + i * .22, .2 + i * .34, -.5], [-2.3 + i * .22, .2 + i * .34, .5], .05);
    p.bar(C.lilac, [-2.4, 0, -.5], [-1.2, 1.9, -.5], .06).bar(C.lilac, [-2.4, 0, .5], [-1.2, 1.9, .5], .06); circles.push([0, 0, 1.7], [0, 2.6, .7], [0, 3.6, .6], [-2, 0, .7]); for (const [x, c] of [[3.2, C.red], [3.9, C.teal]]) { p.cyl(C.stone2, x, 0, x - 5, .14, .1, .5, {}, 8).ball(c, x, .85, x - 5, [.28, .3, .55]).bar(C.white, [x - .3, 1.15, x - 4.8], [x + .3, 1.15, x - 4.8], .04); circles.push([x, x - 5, .45]); } vivid(p);
  }; void climb; for (const D of TOWERS) place(scene, D.x, D.z, p => { drawTower(p, D, circles); vivid(p); }); // two playgrounds of the same kind
  place(scene, -69.3, 57.5, p => { p.cyl(C.green2, 0, 0, 0, .09, .09, 2.7, {}, 8).box(C.green2, 0, 2.2, 0, 2.1, .7, .14, .06); board('公园连道', 0, 2.55, .08, 1.95, .58, { bg: '#2f9e62' }); board('公园连道', 0, 2.55, -.08, 1.95, .58, { bg: '#2f9e62', ry: PI }); circles.push([0, 0, .14]); });
  place(scene, -47.5, 57.8, (p, g, f) => { for (let i = 0; i < 4; i++) { const x = (i % 2) * 2.6, z = (i >> 1) * 2; p.box(C.brick, x, 0, z, 2, .5, 1, .06).q('#7a5a42', x, .45, z, 1.8, .08, .8); for (let k = 0; k < 5; k++) { f.ball(k % 2 ? C.green : '#9bd65f', x - .7 + k * .35, .72, z, [.24, .28, .3], {}, 0); if (i % 2) f.ball([C.red, C.gold][i >> 1], x - .7 + k * .35, .86, z + .2, .1, {}, 0); } boxes.push([x - 1, x + 1, z - .5, z + .5]); } p.q(C.dark, 1.3, 0, -1.06, .12, 1.3, .08).q(C.wood, 1.3, 1.1, -1.06, 2.2, .7, .06); board('社区园圃', 1.3, 1.45, -1.02, 2.1, .6, { bg: '#2f9e62' }); });
  /* 家庭: three blocks with open void decks */
  const estate = (x, z, o, fn) => place(scene, x, z, (p, g, f) => { hdb(p, g, o); fn(p, g, f); });
  estate(-93, -27.5, { w: 18, F: 11, c: [C.coral, C.gold, '#ffd9a0'], num: '108' }, (p, g, f) => { stoneTable(p, -3.8, -.1); letterbox(p, 0, -1.2); for (let i = 0; i < 6; i++) pot(p, f, -8 + i * .8, .1, 3.2, i); bloomBox(p, f, -2.4, 0, 3.6, 5); circles.push([-6, 3.2, .4], [-7.5, 3.2, .5], [-.8, 3.6, .5], [.6, 3.6, .5], [2, 3.6, .5]); });
  estate(-75, -29, { w: 14, F: 14, c: [C.teal, '#a5dcd4', C.gold], num: '112', lift: -3.6 }, (p, g, f) => { stoneTable(p, 2.6, 0); bloomBox(p, f, 3, 0, 3.5, 5); circles.push([1.4, 3.5, .5], [3, 3.5, .5], [4.6, 3.5, .5]); });
  estate(-67.5, 1.6, { w: 15, F: 7, c: [C.lilac, C.pink, C.gold], num: '116' }, (p, g, f) => { stoneTable(p, -4.6, 0); /* the middle of this block is its lift lobby (js/flats.js), so no table or shop sign there */ for (let i = 0; i < 5; i++) pot(p, f, -6.8 + i * .9, .1, 3.1, i + 1); circles.push([-6, 3.1, .4], [-4.6, 3.1, .5], [-3.6, 3.1, .35]); });
  linkway(scene, -86, -3, -76.5, -6.2, C.coral);
  place(scene, -101.6, 4.6, (p, g, f) => { board('邻里公园', 0, 1.25, .1, 2.6, .7, { bg: '#2f9e62' }); p.box(C.stone, 0, 0, 0, 3.2, 1.7, .16, .06); bloomBox(p, f, 0, 0, .5, 3.4); circles.push([-1, .3, .6], [0, .3, .6], [1, .3, .6]); });
  /* 社区: market, club, bus stop, overhead bridge, viaduct with a moving train */
  place(scene, 36, 13, (p, g) => { p.box(C.cream, 0, 0, -1.6, 9.4, 3, 1.4, .1); for (const x of [-4.4, -1.5, 1.5, 4.4]) { p.q(C.white, x, 0, 2.1, .26, 3.1, .26); circles.push([x, 2.1, .2]); } /* 1 m between the stalls and the pillars */ for (let k = 0; k < 3; k++) { const x = -3.1 + k * 3.1; p.add(rbox(3, .2, 2.9, .06), k % 2 ? C.gold : C.teal, [x, 3.7, 1], { r: [.34, 0, 0] }).add(rbox(3, .2, 2.9, .06), k % 2 ? '#ffd678' : '#64c6bf', [x, 3.7, -1.6], { r: [-.34, 0, 0] }); p.box(C.white, x, 0, .3, 2.6, .8, 1, .08); g.q('#ffe9ab', x, 1.1, -.86, 2.4, 1.2, .06); for (let i = 0; i < 9; i++) p.ball([[C.red, C.gold, C.coral], ['#8fd062', C.green2, C.lilac], ['#9fc4d8', '#f2a78f', '#cfe0e8']][k][i % 3], x - 1 + (i % 5) * .5, .92, .1 + (i > 4 ? .42 : 0), [.23, .16, .2], {}, 1); } boxes.push([-4.7, 4.7, -2.4, .85]); board('巴刹', 0, 3.02, 2.44, 2.4, .8, { bg: C.red }); p.q(C.red, 0, 2.6, 2.36, 2.5, .85, .1); });
  place(scene, 54, 26, (p, g, f) => { p.box('#fff2da', 0, 0, 0, 11, 6.2, 5.2, .16).box(C.coral, -4, 0, .35, 3.2, 7.6, 5.2, .16).box(C.white, 0, 6.1, 0, 11.4, .4, 5.8, .1).box(C.teal, 1.8, 2.9, 3, 7, .3, 1.9, .08).q(C.gold, 1.8, 6.5, .2, 6.6, .6, 4.6); for (const x of [-1.5, 5]) p.cyl(C.white, x, 0, 3.7, .14, .14, 2.9, {}, 8); circles.push([5, 3.7, .2], [-1.5, 3.7, .2]); for (let i = 0; i < 4; i++) g.q('#bfeef0', -.9 + i * 1.75, 4, 2.62, 1.3, 1.5, .06); p.q(C.navy, 0, .05, 2.62, 2.3, 2.5, .08); for (const s of [-.52, .52]) g.q('#d9f7f4', s, .2, 2.68, .92, 2.2, .05); g.q('#ffe9ab', 3.4, .9, 2.62, 2.6, 1.3, .06); for (let i = 0; i < 5; i++) p.q([C.gold, C.cream, C.teal, C.cream, C.gold][i], -4, 4.2 + i * .55, 2.97, 2.4, .5, .06);
    p.q(C.red, 1.9, 2.75, 3.94, 5.4, 1, .1); board('民众俱乐部', 1.9, 3.25, 4.02, 5.2, .92, { bg: C.red }); boxes.push([-5.6, 5.6, -2.7, 2.7]); circles.push([-4, 2.4, .8]); bloomBox(p, f, -4, 0, 3.5, 2.8); circles.push([-4.6, 3.5, .5], [-3.4, 3.5, .5]); });
  buildRoad(scene, { place, board, tactile, C }); // kerbs, lines, crossings, turning islands and the bus stops
  linkway(scene, 6.4, 20.6, 11.4, 25.7, C.gold);
  place(scene, 44.5, 37.7, (p, g, f) => footbridge(p, g, f, { L: 13, pier: 3.75, turn: [1, 1], lift: 1 })); buildBridgeLifts(scene); // over the road, both ends on pavement; the lifts are in js/bridge_lift.js
  place(scene, 33, 4.9, (p, g) => { for (const s of [-1, 1]) p.box(C.stone, 0, 7, s * 2.8, 15, .5, 2.1, .06).q(C.gold, 0, 7.5, s * 1.85, 15, .03, .16); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.q(C.white, -6.6 + i * 3.3, 7.5, s * 3.6, .22, 3, .22); for (const s of [-1, 1]) p.add(rbox(16, .22, 4.5, .08), C.white, [0, 10.9, s * 2.1], { r: [s * .16, 0, 0] }).q(C.teal, 0, 10.32, s * 4.32, 16, .3, .12); for (const x of [-6, 6]) for (const s of [-1, 1]) p.cyl(C.cream, x, -2, s * 3, .4, .4, 9, {}, 10); p.q(C.red, 0, 8.1, 3.86, 4.3, 1.25, .1); board('地铁站', 0, 8.72, 3.94, 4, 1.05, { bg: C.red }); g.q('#fff0c0', 0, 9.75, 2.7, 13, .08, .3); }, { y: 0 }) // the line itself is landRail in js/townland.js
  estateLife(scene);
  buildCanal(scene); buildGreens(scene); parkCorners(scene); streets(scene); beyond(scene); buildBoards(scene);
}

/* ---------- corners of the town with nothing to read: a ball court and two rest shelters ---------- */
function parkCorners(scene) {
  place(scene, 83, 13.4, p => { // half a basketball court with a low fence at the back
    const w = '#fffaf0'; for (const [x, z, a, b] of [[0, -4.6, 13.6, .1], [0, 4.6, 13.6, .1], [-6.8, 0, .1, 9.3], [6.8, 0, .1, 9.3], [4.7, -1.8, 4.2, .1], [4.7, 1.8, 4.2, .1], [2.6, 0, .1, 3.7]]) p.q(w, x, .02, z, a, .015, b);
    p.cyl('#5d6b70', 7.2, 0, 0, .12, .1, 3.3, {}, 8).bar('#5d6b70', [7.2, 3.2, 0], [6.3, 3.4, 0], .06, 6).q(w, 6.25, 2.75, 0, .08, 1.05, 1.7).q(C.red, 6.2, 2.95, 0, .06, .45, .6).add(G.torus(1, .08), C.coral, [5.95, 2.9, 0], { s: .28, r: [PI / 2, 0, 0] }); circles.push([7.2, 0, .3]);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p.cyl('#4c9a72', s * (1.6 + i * 1.6), 0, 5.1, .05, .05, 1.2, {}, 5); for (const y of [.4, .8, 1.18]) p.q('#4c9a72', s * 4, y, 5.1, 4.8, .05, .05); boxes.push([Math.min(s * 1.6, s * 6.4), Math.max(s * 1.6, s * 6.4), 5, 5.2]); } }); // the way in from the covered walk is in the middle
  for (const [x, z] of [[58, -47], [106, -45]]) place(scene, x, z, p => { p.q('#d8cdb8', 0, -.4, 0, 5, .46, 4); for (const a of [-1, 1]) for (const b of [-1, 1]) { p.q(C.wood, a * 2, 0, b * 1.5, .2, 2.7, .2); circles.push([a * 2, b * 1.5, .2]); } for (const s of [-1, 1]) p.add(rbox(5.6, .16, 2.7, .05), s > 0 ? C.teal : '#4aa79f', [0, 3.05, s * 1.15], { r: [s * .38, 0, 0] }); for (const s of [-.9, .9]) { p.q('#a8693f', s, .42, -.9, 1.6, .09, .5); for (const e of [-.6, .6]) p.q('#8d877b', s + e, .06, -.9, .12, .38, .42); } boxes.push([-1.8, 1.8, -1.2, -.6]); });
}
