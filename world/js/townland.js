// The town around the walking area: land to the horizon, roads, HDB precincts on their own ground, the wooded hill, the MRT line and the hedge.
// Every builder is a function of its own and can run by itself, in any order. Nothing here can be walked on.
import { T, WORLD, MAT, smooth, lerp, rnd, reseed } from './core.js?v=12291036';
import { groundAt, homeAt, pathAt, deckAt, roadAt, canalAt, noise, SPOT } from './world.js?v=12291036';
import { ROADS, townRoadAt, nearPts, LINE, railAt, farY, inWorld, Y0, REACH } from './townplan.js?v=12291036';
import { circles, boxes, movers } from './props.js?v=12291036';
import { G, Paint, C } from './singapore.js?v=12291036';
const { PI, sin, cos, abs, hypot, floor, round, min, max } = Math;

const landY = (x, z) => inWorld(x, z) ? groundAt(x, z) : farY(x, z);
// how far a place is from the walking area (looked up on an 8-ring star; enough for buildings and trees)
const RAYS = Array.from({ length: 16 }, (_, i) => [cos(i * PI / 8), sin(i * PI / 8)]);
const offHome = (x, z, r) => { if (homeAt(x, z) > .1 && inWorld(x, z)) return false; for (const s of [r, r * .6, r * .3]) for (const [a, b] of RAYS) { const X = x + a * s, Z = z + b * s; if (inWorld(X, Z) && homeAt(X, Z) > .1) return false; } return true; };

/* ---------- small helpers: flat colour, no texture ---------- */
const K = new T.Color(), col = c => K.set(c).toArray();
const tri = (p, c, a, b, d, n = [0, 1, 0]) => { p.p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { p.n.push(...n); p.c.push(...c); } };
const quad = (p, c, a, b, d, e) => { tri(p, c, a, b, d); tri(p, c, a, d, e); }; // anticlockwise seen from above
const pad = (p, c, x, z, w, d, y = Y0 + .05) => quad(p, col(c), [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]);
// a band along a line of points, from o0 to o1 to its left; skip(x, z) leaves a gap
function band(p, c, P, o0, o1, y, skip, dash) {
  const k = col(c), at = (i, o) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = hypot(u, v); return [P[i][0] + v / l * o, y, P[i][1] - u / l * o]; };
  for (let i = 0; i < P.length - 1; i++) { if (dash && i % 2) continue; const a = at(i, o0), b = at(i, o1), d = at(i + 1, o1), e = at(i + 1, o0); if (skip && (skip((a[0] + d[0]) / 2, (a[2] + d[2]) / 2))) continue; quad(p, k, a, e, d, b); }
}
const add = (scene, p) => { const m = p.mesh(MAT.far, false); m.frustumCulled = false; scene.add(m); return m; };
const many = (scene, p, L, tint) => { const m = new T.InstancedMesh(p.geometry(), MAT.far, L.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0); L.forEach((v, i) => { m.setMatrixAt(i, M.compose(new T.Vector3(v[0], v[1], v[2]), q.setFromAxisAngle(up, v[4] || 0), new T.Vector3(v[3], v[5] || v[3], v[6] || v[3]))); if (tint) m.setColorAt(i, K.set(tint(v, i))); }); m.frustumCulled = false; scene.add(m); return m; };

/* ---------- 1. ground ---------- */
export function landGround(scene) {
  const p = new Paint(), line = (a, b) => { const L = [-REACH]; for (let v = -REACH; v < REACH;) { const s = abs(v) < 170 || v < 0 && abs(v) < 250 && a === WORLD.z0 ? 11 : 22; let n = min(REACH, v + s); for (const e of [a, b]) if (v < e - .01 && n > e - 3) n = e; v = n; L.push(v); } return L; };
  const X = line(WORLD.x0, WORLD.x0 + WORLD.w), Z = line(WORLD.z0, WORLD.z0 + WORLD.d), A = col('#8fab63'), B = col('#a9bd74'), D = col('#5f9454');
  const at = (x, z) => [x, farY(x, z), z], tone = (x, z) => { const k = smooth(.3, .75, noise(x * .03, z * .03) * .6 + noise(x * .09, z * .09) * .4), h = smooth(2, 9, farY(x, z)); return [0, 1, 2].map(i => lerp(lerp(A[i], B[i], k), D[i], h)); };
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; if (inWorld(x, z)) continue;
    const q = [[X[i], Z[j + 1]], [X[i + 1], Z[j + 1]], [X[i + 1], Z[j]], [X[i], Z[j]]], v = q.map(a => at(...a)), t = q.map(a => tone(...a)), nn = q.map(([a, b]) => { const n = new T.Vector3(farY(a - 2, b) - farY(a + 2, b), 4, farY(a, b - 2) - farY(a, b + 2)).normalize(); return [n.x, n.y, n.z]; });
    for (const k of [0, 1, 2, 0, 2, 3]) { p.p.push(...v[k]); p.n.push(...nn[k]); p.c.push(...t[k]); } }
  return add(scene, p);
}

/* ---------- 2. roads with lanes, kerbs and pavements, and the cars on them ---------- */
export function landRoads(scene) {
  const p = new Paint(); ROADS.forEach((r, k) => {
    const w = r.w, y = Y0 + .07 + (k ? 0 : .02), off = o => (x, z) => townRoadAt(x, z, r) < o; // a gap where another road joins
    band(p, '#6d7074', r.P, -w, w, y, k ? (x, z) => nearPts(ROADS[0].P, x, z) < ROADS[0].w - .6 : null);
    for (const s of [-1, 1]) { band(p, '#eee5ce', r.P, ...[s * w, s * (w + .3)].sort((a, b) => a - b), y + .05, off(.2)); band(p, '#d9cbb2', r.P, ...[s * (w + 1.6), s * (w + 3.4)].sort((a, b) => a - b), y - .01, off(.2)); band(p, '#f7f2e2', r.P, ...[s * (w - .45), s * (w - .3)].sort((a, b) => a - b), y + .03, off(1)); }
    band(p, '#fffaf0', r.P, -.09, .09, y + .03, off(2), 1);
  }); add(scene, p);
  // cars keep left, a gap apart, on the ring road
  const L = ROADS[0].c, N = 16, S = L.getLength(), car = new Paint(); car.box('#ffffff', 0, .3, 0, 3.1, .75, 1.5, .1).box('#7d95a5', -.1, 1, 0, 1.8, .6, 1.3, .1).q('#3b3b42', 0, .05, 0, 2.4, .32, 1.56);
  const m = new T.InstancedMesh(car.geometry(), MAT.far, N), a = new T.Vector3(), t = new T.Vector3(), one = new T.Vector3(1, 1, 1), q = new T.Quaternion(), e = new T.Euler(), M = new T.Matrix4(); for (let i = 0; i < N; i++) m.setColorAt(i, K.set([C.red, C.white, C.teal, C.gold, C.blue, C.coral][i % 6])); m.frustumCulled = false; scene.add(m);
  movers.push({ m, x: 0, z: 0, far: 1, fn: (o, tm) => { for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, u = (((i >> 1) / (N / 2) + (i % 4) * .021 + s * tm * 7 / S) % 1 + 1) % 1; L.getPointAt(u, a); L.getTangentAt(u, t); a.x += t.z * s * 1.75; a.z -= t.x * s * 1.75; a.y = Y0 + .09; q.setFromEuler(e.set(0, Math.atan2(-t.z, t.x) + (s < 0 ? PI : 0), 0)); o.setMatrixAt(i, M.compose(a, q, one)); } o.instanceMatrix.needsUpdate = true; } });
}

/* ---------- 3. HDB precincts: rows of slab blocks, each on its own paving, with car parks and courts between ---------- */
function farBlock() { // open void deck, corridors with doors in front, kitchens and bedrooms behind. Rows and columns match the night windows in js/lights.js
  const f = new Paint(), g = new T.PlaneGeometry(1, 1).toNonIndexed(), s = (c, x, y, z, w, h, k = 0) => f.add(g, c, [x, y + h / 2, z], { s: [w, h, 1], r: [0, k * PI / 2, 0], grad: [.97, 1.03], j: .02 });
  f.q('#fff6e6', 0, 2.4, 0, 14, 14.6, 4); for (const x of [-6.6, -2.2, 2.2, 6.6]) f.q('#efe4cd', x, 0, 0, .5, 2.4, 3.4);
  for (let k = 0; k < 9; k++) { const y = 2.4 + k * 1.6; s('#8d8f86', 0, y + .62, 2.012, 13.6, .86).add(g, '#f4a58c', [0, y + .3, 2.42], { s: [14, .62, 1], grad: [.97, 1.03], j: .02 }).add(g, '#fff6e6', [0, y + .61, 2.21], { s: [14, .42, 1], r: [-PI / 2, 0, 0], grad: [1, 1], j: 0 }); for (let i = 0; i < 6; i++) s(i % 2 ? '#dfe6e4' : '#a5694c', -6.6 + 1.67 * (i + .5), y + .62, 2.03, i % 2 ? .95 : .5, i % 2 ? .62 : .84);
    s('#d9cfbb', 0, y - .08, -2.012, 14, .14, 2); for (let i = 0; i < 8; i++) { const X = -6.5 + 1.625 * (i + .5), m = i % 4; s(m === 3 ? '#b9cfd3' : (i * 5 + k * 3) % 7 < 2 ? '#e8d3b4' : '#66828d', X, y + (m === 3 ? 1.05 : .8), -2.02, m === 3 ? .45 : 1.08, m === 3 ? .4 : .74, 2); }
    for (const e of [-1, 1]) s('#66828d', e * 7.03, y + .8, -.9, .95, .74, e); }
  for (const x of [-4.875, 0, 4.875]) s('#c9c3b4', x, 2.4, -2.03, .16, 14.6, 2); for (const e of [-1, 1]) s('#ffd98a', e * 7.02, 2.4, .8, 1.5, 14.6, e); return f.q('#ef9078', 4.4, 0, .5, 2.4, 18.6, 4).q('#d8cfbe', -2, 17, 0, 4, 1.1, 2.4);
}
// where they stand: a regular layout, minus every place that is a road, the line, the hill or too near the walking area
export const PLAN = (() => { let made = null; return () => { if (made) return made; const blocks = [], parks = [], DX = 21, DZ = 17;
  for (let j = -19; j <= 19; j++) for (let i = -15; i <= 15; i++) { const x = i * DX + (floor(j / 3) % 2 ? 5 : 0), z = j * DZ, park = ((j % 3) + 3) % 3 === 2, hw = park ? 9 : 8.6, hd = park ? 5.6 : 4; if (abs(x) > 300 || abs(z) > 300) continue;
    let ok = true; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const X = x + a * hw, Z = z + b * hd; if (townRoadAt(X, Z) < (park ? 3.8 : 5) || railAt(X, Z) < (park ? 5 : 15) || !(farY(X, Z) < Y0 + .01) || inWorld(X, Z) && groundAt(X, Z) < 1.2) ok = false; } if (!ok || !offHome(x, z, park ? 20 : 30)) continue;
    (park ? parks : blocks).push([x, z, floor((x + 330) / 84) * 7 + floor((j + 30) / 3), Math.max(abs(x) / 1.1, abs(z))]); }
  blocks.sort((a, b) => a[3] - b[3]); made = { blocks: blocks.slice(0, 180), parks: parks.sort((a, b) => a[3] - b[3]).slice(0, 60) }; return made; }; })();
export function landBlocks(scene) {
  const { blocks, parks } = PLAN(), g = new Paint(), wide = 1.15, tints = ['#ffffff', '#ffe9c4', '#d3efe9', '#ffd9c9', '#dbe5ff', '#eef6cb'], h = [.86, 1.02, 1.2, 1.34];
  for (const [x, z] of blocks) { pad(g, '#dccfb6', x, z, 14 * wide + 2.6, 7.4); }
  many(scene, farBlock(), blocks.map(b => [b[0], Y0 + .05, b[1], wide, 0, h[(b[2] * 5) % 4], 1]), v => tints[(floor((v[0] + 330) / 84) * 3 + floor((v[2] + 330) / 51)) % 6]);
  // car parks: marked bays and parked cars on both sides of a drive; every fourth place is a ball court instead
  const cars = [], spin = (x, z, k) => (abs(round(x * 7 + z * 13 + k * 31)) * 7919) % 97; for (const [i, [x, z]] of parks.entries()) { if (i % 4 === 3) { pad(g, '#5fa88f', x, z, 17, 9.4); pad(g, '#d98a63', x, z, 14, 7.4, Y0 + .08); pad(g, '#fffaf0', x, z, .14, 7.4, Y0 + .11); for (const s of [-1, 1]) { pad(g, '#fffaf0', x, z + s * 3.7, 14, .14, Y0 + .11); pad(g, '#fffaf0', x + s * 7, z, .14, 7.4, Y0 + .11); } continue; }
    pad(g, '#7a7d80', x, z, 18, 11); for (let k = 0; k <= 6; k++) for (const s of [-1, 1]) pad(g, '#f3efe2', x - 8.1 + k * 2.7, z + s * 3.8, .13, 3.2, Y0 + .08); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) if (spin(x, z, k * s) % 5 > 1) cars.push([x - 6.75 + k * 2.7, Y0 + .05, z + s * 3.7, 1, s * PI / 2]); }
  const c = new Paint(); c.q('#ffffff', 0, .22, 0, 3, .62, 1.5).q('#9fb1bb', -.15, .84, 0, 1.6, .5, 1.3); many(scene, c, cars, (v, i) => ['#f4f1ea', '#c9cfd3', '#d8584a', '#4f7fae', '#f0c04e', '#8f979b'][(i * 7 + (i >> 2)) % 6]); add(scene, g); return { blocks, parks };
}

/* ---------- 4. trees: rain trees along the roads, planting between, woods on the hill ---------- */
export function landGreen(scene) {
  reseed(404); const { blocks, parks } = PLAN(), rain = new Paint(), wood = new Paint(), R = [], W = [], ok = (x, z, r) => R.every(t => (t[0] - x) ** 2 + (t[2] - z) ** 2 > r * r);
  rain.cyl('#8a6a4e', 0, 0, 0, .34, .24, 3.2, {}, 5); for (const [x, y, z, s, c] of [[0, 4.5, 0, [3.3, 1.35, 3.1], '#6fae52'], [1.5, 5.2, .9, [2, 1, 1.9], '#86c163'], [-1.4, 5.1, -.8, [2.1, 1, 2], '#7cb95a']]) rain.add(PUFF, c, [x, y, z], { s, grad: [.7, 1.12] });
  for (const [x, y, z, s, c] of [[0, 1.6, 0, [4.6, 3.6, 4.4], '#4f8d4a'], [2.6, 2.4, 1.6, [3, 2.6, 3], '#6aa757']]) wood.add(PUFF, c, [x, y, z], { s, grad: [.66, 1.14] });
  const free = (x, z, r) => townRoadAt(x, z) > 1.9 && railAt(x, z) > 4.6 && blocks.every(b => abs(b[0] - x) > 11 + r || abs(b[1] - z) > 5.4 + r) && parks.every(b => abs(b[0] - x) > 9.4 + r || abs(b[1] - z) > 5.9 + r);
  const inner = (x, z) => !inWorld(x, z) || groundAt(x, z) > 1.05 && offHome(x, z, 4.2);
  for (const r of ROADS) for (const s of [-1, 1]) { const n = floor(r.c.getLength() / 13); const P = r.c.getSpacedPoints(n); for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i], u = b.x - a.x, v = b.z - a.z, l = hypot(u, v), o = s * (r.w + 5.4), x = b.x + v / l * o, z = b.z - u / l * o; if (max(abs(x), abs(z)) > 250 || !free(x, z, 0) || townRoadAt(x, z) < 4 || !inner(x, z) || !ok(x, z, 8)) continue; R.push([x, landY(x, z) - .1, z, .9 + rnd() * .35, rnd() * 6.28]); } }
  for (let i = 0, n = 0; i < 6000 && n < 150; i++) { const x = WORLD.x0 - 20 + rnd() * (WORLD.w + 40), z = WORLD.z0 - 20 + rnd() * (WORLD.d + 40); if (!free(x, z, 1) || townRoadAt(x, z) < 4.5 || !inner(x, z) || !ok(x, z, 7.5)) continue; R.push([x, landY(x, z) - .1, z, .7 + rnd() * .5, rnd() * 6.28]); n++; } // between the hedge and the road
  for (let i = 0; i < 2600 && W.length < 250; i++) { const x = -150 + rnd() * 210, z = -250 + rnd() * 135, y = farY(x, z); if (y < 3.4 || railAt(x, z) < 9 || W.some(t => (t[0] - x) ** 2 + (t[2] - z) ** 2 < 42)) continue; W.push([x, y - .8, z, .95 + rnd() * .5, rnd() * 6.28]); }
  many(scene, rain, R, (v, i) => ['#ffffff', '#eef6d2', '#f8f0cf', '#dff0d8'][i % 4]); many(scene, wood, W, (v, i) => ['#ffffff', '#e8f4d0', '#d7ecd6', '#fbf3cf'][i % 4]); return { R, W };
}

/* ---------- 5. the MRT line ---------- */
export const COLUMNS = [];
export function landRail(scene) {
  const p = new Paint(), a = new T.Vector3(), t = new T.Vector3(), S = LINE.getLength(), at = u => { LINE.getPointAt(u, a); LINE.getTangentAt(u, t); return [a.x, a.y, a.z, hypot(t.x, t.z), t.x, t.z]; };
  const N = round(S / 5); let last = -99; for (let i = 0; i < N; i++) { const A = at(i / N), B = at((i + 1) / N), l = hypot(B[0] - A[0], B[2] - A[2]), dx = (B[0] - A[0]) / l, dz = (B[2] - A[2]) / l, ry = Math.atan2(-dz, dx), rz = Math.atan2(B[1] - A[1], l), x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2, z = (A[2] + B[2]) / 2, L = l + .22;
    const bar = (c, o, h, w, H) => p.add(BOX, c, [x + dz * o, y + h, z - dx * o], { s: [L, H, w], r: [0, ry, rz], grad: [.92, 1.04], j: .01 }); bar('#efe6d2', 0, -.3, 3.3, .5); bar('#cfc6b4', 0, -.85, 1.7, .7); for (const s of [-1, 1]) bar('#fff8e8', s * 1.66, .05, .16, .9); for (const s of [-1, 1]) bar('#8f8a80', s * .5, -.02, .1, .09); }
  // columns: about 15 apart, moved along the line until the foot stands on free, dry ground
  const free = (x, z) => { const g = landY(x, z); if (g < (inWorld(x, z) ? .9 : 1) || canalAt(x, z) < 5.8 || townRoadAt(x, z) < 1.4 || inWorld(x, z) && (homeAt(x, z) > .16 && pathAt(x, z) < 2.7 || roadAt(x, z) < 1.8 || deckAt(x, z) > -50)) return false; return circles.every(c => hypot(c[0] - x, c[1] - z) > c[2] + .95) && boxes.every(b => x < b[0] - .9 || x > b[1] + .9 || z < b[2] - .9 || z > b[3] + .9) && Object.values(SPOT).every(s => hypot(s[0] - x, s[1] + 1 - z) > 5); };
  for (let s = 4; s < S - 4; s += .5) { if (s - last < 14.5) continue; const q = at(s / S); if (hypot(q[0] - 33, q[2] - 4.9) < 9) continue; if (!free(q[0], q[2])) continue; last = s; COLUMNS.push([q[0], q[2]]); const g = landY(q[0], q[2]), h = q[1] - 1.2 - g + .5, ry = Math.atan2(-q[5], q[4]);
    p.add(CYL, '#e6dcc8', [q[0], g - .5 + h / 2, q[2]], { s: [.62, h, .62], grad: [.9, 1.02] }).add(BOX, '#e6dcc8', [q[0], q[1] - 1.45, q[2]], { s: [1.5, .55, 3], r: [0, ry, 0] }); if (inWorld(q[0], q[2]) && homeAt(q[0], q[2]) > .1) circles.push([q[0], q[2], .75]); }
  add(scene, p);
  // one train at a time: in from the north, a stop at the platform, out to the south, then the other way
  const c = new Paint(), len = 5.4, n = 6; c.box(C.white, 0, .1, 0, len, 1.75, 1.8, .22).q(C.red, 0, .36, .92, len - .3, .3, .05).q(C.red, 0, .36, -.92, len - .3, .3, .05).q('#4b6b86', 0, .92, .92, len - .9, .6, .05).q('#4b6b86', 0, .92, -.92, len - .9, .6, .05).q(C.stone2, 0, 1.85, 0, len * .5, .18, 1).q('#4b6b86', len / 2, .8, 0, .05, .75, 1.3).q('#4b6b86', -len / 2, .8, 0, .05, .75, 1.3).q('#3b3b42', 0, .02, 0, len * .8, .2, 1.2);
  const m = new T.InstancedMesh(c.geometry(), MAT.solid, n); m.frustumCulled = false; scene.add(m); let stop = 0, best = 1e9; for (let i = 0; i <= 2000; i++) { const q = at(i / 2000), d = hypot(q[0] - 33, q[2] - 4.8); if (d < best) { best = d; stop = i / 2000 * S; } }
  const half = n * (len + .25) / 2, from = half + 2, to = S - half - 2, go = 34, wait = 9, off = 12, turn = go * 2 + wait + off, M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), none = new T.Vector3(0, 0, 0), out = k => 1 - (1 - k) ** 2.2;
  movers.push({ m, x: 0, z: 0, far: 1, fn: (o, tm) => { tm += go; const back = floor(tm / turn) % 2, k = tm % turn, A = back ? to : from, B = back ? from : to, s = k < go ? lerp(A, stop, out(k / go)) : k < go + wait ? stop : k < go * 2 + wait ? lerp(stop, B, ((k - go - wait) / go) ** 2.2) : -1;
    for (let i = 0; i < n; i++) { if (s < 0) { o.setMatrixAt(i, M.compose(a.set(0, -50, 0), q, none)); continue; } const u = (s + (i - (n - 1) / 2) * (len + .25)) / S; LINE.getPointAt(max(0, min(1, u)), a); LINE.getTangentAt(max(0, min(1, u)), t); q.setFromEuler(e.set(0, Math.atan2(-t.z, t.x), Math.asin(t.y), 'YXZ')); o.setMatrixAt(i, M.compose(a, q, one)); } o.instanceMatrix.needsUpdate = true; } });
}
const LUMP = (() => { const g = new T.SphereGeometry(1, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = q => Math.sign(q) * Math.abs(q) ** .62; p.setXYZ(i, f(p.getX(i)), f(p.getY(i)), f(p.getZ(i))); } g.computeVertexNormals(); return g.toNonIndexed(); })();
const BOX = (() => { const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(); return g; })(), PUFF = new T.SphereGeometry(1, 6, 3).toNonIndexed(), CYL = new T.CylinderGeometry(1, 1, 1, 8, 1, true).toNonIndexed();

/* ---------- 6. the edge of the walking area: a clipped hedge on dry land, a railing round the pond. The canal has its own in js/canal.js ---------- */
export function landEdge(scene) {
  const h = new Paint(), rail = new Paint(), st = 2, X0 = WORLD.x0, Z0 = WORLD.z0, lv = .13, out = [];
  const cut = (ax, az, bx, bz) => { const a = homeAt(ax, az) - lv, b = homeAt(bx, bz) - lv; if ((a > 0) === (b > 0)) return null; const t = a / (a - b); return [ax + (bx - ax) * t, az + (bz - az) * t]; };
  for (let z = Z0; z < Z0 + WORLD.d; z += st) for (let x = X0; x < X0 + WORLD.w; x += st) { const e = [cut(x, z, x + st, z), cut(x + st, z, x + st, z + st), cut(x + st, z + st, x, z + st), cut(x, z + st, x, z)].filter(Boolean); for (let i = 0; i + 1 < e.length; i += 2) { const [a, b] = [e[i], e[i + 1]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = hypot(a[0] - b[0], a[1] - b[1]); if (l < .05 || deckAt(mx, mz) > -50 || canalAt(mx, mz) < 5.4) continue; const g = groundAt(mx, mz); out.push([mx, mz]);
    if (g > .95) { const v = abs((mx * 7.31 + mz * 3.17) % 1), H = .95 + v * .12, n = l > 1.3 ? 3 : l > .7 ? 2 : 1, ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let k = 0; k < n; k++) { const u = (k + .5) / n, w = abs((mx * 3.7 + mz * 5.3 + k * .618) % 1), oz = (w - .5) * .16; h.add(LUMP, ['#78ac60', '#7fb267', '#73a65b'][floor(w * 3)], [a[0] + (b[0] - a[0]) * u + sin(ry) * oz, g + H * .4 - .06, a[1] + (b[1] - a[1]) * u + cos(ry) * oz], { s: [l / n / 2 + .3 + w * .1, H * (.48 + w * .14), .46 + w * .08], r: [0, ry + (w - .5) * .3, (w - .5) * .16], grad: [.8, 1.1], j: .02 }); } } /* a clipped hedge made of soft clay lumps */ } }
  add(scene, h); // pond: green rails on the bank, just outside the feet
  const G2 = '#3f9a6e', lvl = 1; const cut2 = (ax, az, bx, bz) => { const a = groundAt(ax, az) - lvl, b = groundAt(bx, bz) - lvl; if ((a > 0) === (b > 0)) return null; const t = a / (a - b); return [ax + (bx - ax) * t, az + (bz - az) * t]; };
  for (let z = Z0; z < Z0 + WORLD.d; z += st) for (let x = X0; x < X0 + WORLD.w; x += st) { const e = [cut2(x, z, x + st, z), cut2(x + st, z, x + st, z + st), cut2(x + st, z + st, x, z + st), cut2(x, z + st, x, z)].filter(Boolean); for (let i = 0; i + 1 < e.length; i += 2) { const [a, b] = [e[i], e[i + 1]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (canalAt(mx, mz) < 6 || deckAt(mx, mz) > -50 || deckAt(mx + 1, mz) > -50 || deckAt(mx - 1, mz) > -50 || deckAt(mx, mz - 1) > -50 || deckAt(mx, mz + 1) > -50 || Object.entries(SPOT).some(([k, s]) => hypot(s[0] - mx, s[1] - mz) < (k === 's4G11' ? 3 : 5))) continue;
    const l = hypot(a[0] - b[0], a[1] - b[1]) + .06, r = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (const y of [.95, .5]) rail.add(BOX, G2, [mx, lvl + y, mz], { s: [l, .08, .08], r: [0, r, 0], grad: [1, 1], j: 0 }); rail.add(BOX, G2, [a[0], lvl + .45, a[1]], { s: [.1, 1.1, .1], grad: [1, 1], j: 0 }); } }
  add(scene, rail); return out;
}
export function buildTownland(scene) { landGround(scene); landRoads(scene); landRail(scene); landBlocks(scene); landGreen(scene); landEdge(scene); }
