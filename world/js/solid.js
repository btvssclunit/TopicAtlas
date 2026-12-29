// One record of what is solid, made from the real shapes in the scene, shared by the walker, the camera and everything placed later.
// The world is cut into .25 m columns; each column holds 32 bits, one for every .3 m above the ground (0 to 9.6 m).
// The ideas of one merged collider, a swept camera arm and capsule-sized checks come from studying three-player-controller
// (github.com/hh-hang/three-player-controller, MIT). None of its code is used here, and no library is needed.
import { T, WORLD, MAT, clamp, lerp } from './core.js?v=12300216';
import * as LAND from './world.js?v=12300216'; const { groundAt, floorAt, roadAt } = LAND;
import { circles, boxes, movers } from './props.js?v=12300216'; import { planted } from './flora.js?v=12300216'; import { thin, fatten } from './kept.js?v=12300216';

const CS = 4, NX = WORLD.w * CS, NZ = WORLD.d * CS, SL = .3, TOP = SL * 32;
let bits = null, base = null, pads = null, flat = false;
// The road for vehicles is LANE in js/world.js. js/rides.js drives along it; everything else keeps off it.
const at = (x, z) => { const i = (x - WORLD.x0) * CS | 0, j = (z - WORLD.z0) * CS | 0; return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
export const also = { put: null }, baseAt = (x, z) => { const k = at(x, z); return k < 0 || !base ? 0 : base[k]; }; let nowMesh = null; // walk.js listens here: the same shapes, read once
const mark = (x, y, z) => { const k = at(x, z); if (k < 0) return; const h = y - base[k]; if (also.put) also.put(x, h, z, nowMesh); if (h > .04 && h < TOP) bits[k] |= 1 << (h / SL | 0); if (flat && h > -.1 && h < .3 && pads) { const e = y - groundAt(x, z); if (e > .02 && e < .2) pads[k] = Math.max(pads[k], e * 200 | 0); } };
// all slices between two heights above ground, as a mask
const band = (a, b) => { const lo = clamp(Math.floor(a / SL), 0, 32), hi = clamp(Math.ceil(b / SL), 0, 32); let m = 0; for (let i = lo; i < hi; i++) m |= 1 << i; return m; };

export function raster(mesh, put = mark) {
  const p = mesh.geometry.attributes.position; if (!p) return; const ix = mesh.geometry.index, n = ix ? ix.count : p.count, m = mesh.matrixWorld.elements, a = p.array, st = p.itemSize, v = new Float64Array(9);
  for (let i = 0; i < n; i += 3) {
    for (let c = 0; c < 3; c++) { const k = (ix ? ix.getX(i + c) : i + c) * st, x = a[k], y = a[k + 1], z = a[k + 2]; v[c * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; v[c * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; v[c * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    if (Math.min(v[1], v[4], v[7]) > 16) continue;
    const l = Math.max(Math.abs(v[0] - v[3]) + Math.abs(v[1] - v[4]) + Math.abs(v[2] - v[5]), Math.abs(v[0] - v[6]) + Math.abs(v[1] - v[7]) + Math.abs(v[2] - v[8]), Math.abs(v[3] - v[6]) + Math.abs(v[4] - v[7]) + Math.abs(v[5] - v[8]));
    flat = false; if (l < .2) { put((v[0] + v[3] + v[6]) / 3, (v[1] + v[4] + v[7]) / 3, (v[2] + v[5] + v[8]) / 3); continue; }
    if (l > 160) continue; flat = Math.max(v[1], v[4], v[7]) - Math.min(v[1], v[4], v[7]) < .02; const q = Math.ceil(l / .22);
    for (let r = 0; r <= q; r++) for (let s = 0; s <= q - r; s++) { const e = r / q, f = s / q, g = 1 - e - f; put(v[0] * g + v[3] * e + v[6] * f, v[1] * g + v[4] * e + v[7] * f, v[2] * g + v[5] * e + v[8] * f); }
  }
}

/* ---------- questions about the field ---------- */
// is anything solid within r of (x, z), between two heights above the ground there?
export function hit(x, z, r = .2, lo = .35, hi = 1.6) { if (!bits) return false; const m = band(lo, hi), n = Math.ceil(r * CS), rr = (r + .1) * (r + .1); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = i / CS, b = j / CS; if (a * a + b * b > rr) continue; const k = at(x + a, z + b); if (k >= 0 && bits[k] & m) return true; } return false; }
// is this point in space inside something? y is the real height
export function inside(x, y, z, r = .25) { if (!bits) return false; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const k = at(x + a, z + b); if (k < 0) continue; const h = y - base[k]; if (h > TOP || h < 0) continue; if (bits[k] & band(Math.max(0, h - r), h + r)) return true; } return false; }

/* ---------- places already taken, for anything put down later ---------- */
const taken = [];
// on the asphalt, with r to spare
export const onRoad = (x, z, r = 0) => roadAt(x, z) < r + .3;
// true when a round thing of radius r fits here: no solid shape, no earlier claim, not on the road (o.road true allows the road)
export function ask(x, z, r = .5, o = {}) {
  if (o.water !== true && groundAt(x, z) < .3) return false; if (!o.road && onRoad(x, z, r)) return false; if (hit(x, z, r, .15, o.h || 2)) return false;
  for (const c of circles) if ((c[0] - x) ** 2 + (c[1] - z) ** 2 < (c[2] + r) ** 2) return false; for (const b of boxes) if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return false;
  for (const t of taken) if ((t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r) ** 2) return false; return true;
}
export function claim(x, z, r = .5, owner = '', o) { if (!ask(x, z, r, o)) return false; taken.push({ x, z, r, owner }); return true; }
export function force(x, z, r, owner = '') { taken.push({ x, z, r, owner }); } // for something that already stands there
export function free(owner = '') { for (let i = taken.length; i--;) if (taken[i].owner === owner) taken.splice(i, 1); }
export function find(x, z, r = .5, owner, far = 6, o) { for (let d = 0; d <= far; d += .5) for (let i = 0, n = d ? Math.ceil(d * 5) : 1; i < n; i++) { const X = x + Math.cos(i / n * 6.2832) * d, Z = z + Math.sin(i / n * 6.2832) * d; if (ask(X, Z, r, o)) { if (owner !== undefined) force(X, Z, r, owner); return [X, Z]; } } return null; }

let known = new WeakSet();
function scan(root, skip, info) { const moving = new Set([...movers.map(m => m.m), ...skip]), ok = new Set([MAT.solid, MAT.mark, MAT.body, MAT.pass, MAT.glow, MAT.flag, MAT.citySolid, MAT.cityMark, MAT.cityGlow, MAT.cityFlag]);
  const walk = o => { if (moving.has(o) || !o.visible) return; if (o.isMesh && !o.isInstancedMesh && o.geometry && ok.has(o.material) && !known.has(o)) { known.add(o); info.meshes++; nowMesh = o; raster(o); } for (const c of o.children) walk(c); }; walk(root); }

/* ---------- built once, after the scenery stands and before the walker's grid is made ---------- */
export let kept = null; const forest = scene => { const L = []; scene.traverse(o => { if (o.isInstancedMesh && o.material === MAT.leaf && o.geometry.attributes.aTall) L.push(o); }); return L; };
export function initSolid({ scene, fix = true, skip = [], past = null }) {
  const t0 = performance.now(), info = { meshes: 0, ms: 0, posts: 0, plants: 0 }; bits = new Uint32Array(NX * NZ); base = new Float32Array(NX * NZ); pads = new Uint8Array(NX * NZ); if (LAND.PAD) LAND.PAD.at = (x, z) => { const k = at(x, z); return k < 0 ? 0 : pads[k] / 200; };
  if (past) base.set(past.base); else for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) base[j * NX + i] = Math.max(0, groundAt(WORLD.x0 + (i + .5) / CS, WORLD.z0 + (j + .5) / CS));
  scene.updateMatrixWorld(true); known = new WeakSet(); if (past) again(scene, skip, info, past); else {
  scan(scene, skip, info);
  for (const b of boxes) for (let x = b[0] + .1; x < b[1]; x += .25) for (let z = b[2] + .1; z < b[3]; z += .25) { const k = at(x, z); if (k >= 0) bits[k] |= band(0, 3); }
  info.raster = performance.now() - t0; if (fix) { const n = circles.length, zero = o => { const a = o.instanceMatrix.array, L = []; for (let i = 0; i < o.count; i++) if (!a[i * 16] && !a[i * 16 + 1] && !a[i * 16 + 2] && !a[i * 16 + 5]) L.push(i); return L; }; posts(info); const more = circles.slice(n).flat(); plants(scene, info); const b = thin(bits), d = thin(pads); kept = { base: base.slice(), bitsR: b.runs, bitsV: b.v, padsR: d.runs, padsV: d.v, posts: Float64Array.from(more), gone: Int32Array.from(forest(scene).flatMap((o, k) => zero(o).flatMap(i => [k, i]))) }; } } info.ms = performance.now() - t0; 
  // things built after the start (airport, ride stands, festival stalls) join the field a moment later; give it everything that moves
  const late = (skip = []) => { const t = performance.now(), n = { meshes: 0, posts: 0, plants: 0 }; scene.updateMatrixWorld(true); scan(scene, skip, n); if (n.meshes) plants(scene, n); n.ms = performance.now() - t; return info.late = n; };
  return { info, late, hit, inside, ask, claim, force, free, find, onRoad, arm, seen, turn, settle, hover, taken };
}
// everything as it was worked out last time: the same marks, the same small circles, the same shrubs taken out
function again(scene, skip, info, past) {
  fatten(past.bitsR, past.bitsV, bits); fatten(past.padsR, past.padsV, pads); for (let i = 0; i < past.posts.length; i += 3) circles.push([past.posts[i], past.posts[i + 1], past.posts[i + 2]]); info.posts = past.posts.length / 3;
  { const moving = new Set([...movers.map(m => m.m), ...skip]), ok = new Set([MAT.solid, MAT.mark, MAT.body, MAT.pass, MAT.glow, MAT.flag, MAT.citySolid, MAT.cityMark, MAT.cityGlow, MAT.cityFlag]), look = o => { if (moving.has(o) || !o.visible) return; if (o.isMesh && !o.isInstancedMesh && o.geometry && ok.has(o.material)) { known.add(o); info.meshes++; } for (const c of o.children) look(c); }; look(scene); }
  const F = forest(scene), m4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0), g = past.gone; for (let k = 0; k < g.length; k += 2) { const o = F[g[k]], i = g[k + 1]; o.getMatrixAt(i, m4); const x = m4.elements[12], z = m4.elements[14]; o.setMatrixAt(i, zero); o.instanceMatrix.needsUpdate = true; info.plants++; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    for (const n in planted) { const q = planted[n].findIndex(p => Math.abs(p[0] - x) < .01 && Math.abs(p[1] - z) < .01); if (q >= 0) planted[n].splice(q, 1); } const q = circles.findIndex(c => Math.abs(c[0] - x) < .01 && Math.abs(c[1] - z) < .01); if (q >= 0) circles.splice(q, 1); }
}
// a shape at body height with no circle or box round it gets small circles of its own
function posts(info) {
  const m = band(.6, 1.5), G = new Map(), key = (x, z) => (x + 200 >> 2) * 1000 + (z + 200 >> 2); const add = c => { const n = Math.ceil((c[2] + .3) / 4); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = key(c[0] + a * 4, c[1] + b * 4); (G.get(k) || G.set(k, []).get(k)).push(c); } }; circles.forEach(add);
  for (let j = 2; j < NZ - 2; j++) for (let i = 2; i < NX - 2; i++) { const k = j * NX + i; if (!(bits[k] & m)) continue; const x = WORLD.x0 + (i + .5) / CS, z = WORLD.z0 + (j + .5) / CS; if (base[k] < .3 || floorAt(x, z) > base[k] + .3) continue; // stairs and decks look after themselves
    if ((G.get(key(x, z)) || []).some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .15) || boxes.some(b => x > b[0] - .2 && x < b[1] + .2 && z > b[2] - .2 && z < b[3] + .2)) continue; const c = [x, z, .16]; circles.push(c); add(c); info.posts++; }
}
// shrubs and trees that grew into a wall, a bench, a sign or the bus road are taken out
function plants(scene, info) {
  const m4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0); scene.traverse(o => { if (!o.isInstancedMesh || o.material !== MAT.leaf || !o.geometry.attributes.aTall) return; const tall = o.geometry.attributes.aTall.getY(0) > 2.2 && o.geometry.attributes.aTall.getX(0) > 0; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, R = tall ? .35 : Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * .34; let n = 0;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); const e = m4.elements, x = e[12], z = e[14], s = Math.hypot(e[0], e[1], e[2]); if (!hit(x, z, R * s, .2, tall ? 2.4 : Math.max(.5, b.max.y * s)) && !onRoad(x, z, R * s)) continue; o.setMatrixAt(i, zero); n++; info.plants++;
      for (const k in planted) { const q = planted[k].findIndex(p => Math.abs(p[0] - x) < .01 && Math.abs(p[1] - z) < .01); if (q >= 0) planted[k].splice(q, 1); } const q = circles.findIndex(c => Math.abs(c[0] - x) < .01 && Math.abs(c[1] - z) < .01); if (q >= 0) circles.splice(q, 1); } if (n) o.instanceMatrix.needsUpdate = true; });
}

/* ---------- camera arm ---------- */
let len = 0, up = 0; let low = 99, lowT = 0;
// the lower half of the picture: lines from the lens to the ground just in front of the student. A roof or an umbrella top on two of them means: come closer
function clear(o, yaw, pt, D) { const s = Math.sin(yaw), c = Math.cos(yaw), h = Math.cos(pt), v = Math.sin(pt), bad = d => { const X = o.x + s * h * d, Y = o.y + v * d, Z = o.z + c * h * d; let n = 0; for (const [f, w] of [[.6, 0], [2.4, -.9], [2.4, .9]]) { const x = o.x + s * f + c * w, y = o.y - 1.15, z = o.z + c * f - s * w; for (let k = 1, m = Math.ceil(d / .3); k < m; k++) { const u = k / m * .86; if (inside(X + (x - X) * u, Y + (y - Y) * u, Z + (z - Z) * u, .05)) { n++; break; } } } return n > 1; }; if (!bad(D)) return 99; for (let d = D - .5; d >= 5; d -= .5) if (!bad(d)) return d; return 99; }
// how far along this direction before something wide is met. Thin posts are let through: the picture fades those by itself
function sweep(o, yaw, pt, D) { const s = Math.sin(yaw), c = Math.cos(yaw), h = Math.cos(pt), v = Math.sin(pt); for (let q = 1; q <= D + .3; q += .22) { const x = o.x + s * h * q, y = o.y + v * q, z = o.z + c * h * q; if (inside(x, y, z, .2) && (inside(x + c * .45, y, z - s * .45, .12) || inside(x - c * .45, y, z + s * .45, .12))) return q - .45; } return D; }
// can the student be seen from there? false when something wider than a lamp post stands in the line of sight
export function seen(o, yaw, pt, D) { const s = Math.sin(yaw), c = Math.cos(yaw), h = Math.cos(pt), v = Math.sin(pt); for (let q = .9; q <= D; q += .2) { const x = o.x + s * h * q, y = o.y + v * q, z = o.z + c * h * q, w = .2; if (inside(x, y, z, .06) && inside(x + c * w, y, z - s * w, .06) && inside(x - c * w, y, z + s * w, .06)) return false; } return true; }
// the smallest turn that brings the student back into sight
export function turn(o, yaw, pt, D, list = [.25, -.25, .5, -.5, .75, -.75, 1.05, -1.05, 1.4, -1.4]) { if (seen(o, yaw, pt, D)) return 0; for (const m of [.2, .1, 0]) for (const a of list) if (seen(o, yaw + a, pt, D) && seen(o, yaw + a + m, pt, D) && seen(o, yaw + a - m, pt, D)) return a; return 0; }
const NEAR = 3.6; // never closer than this: a head filling the picture is worse than something fading in front of it
export function arm(o, yaw, pt, D, dt, snap) {
  let best = sweep(o, yaw, pt, D), lift = 0; if (best < D * .72) for (let u = .16; u < .9 && pt + u < 1.25; u += .16) { const h = sweep(o, yaw, pt + u, D); if (h > best + .6) { best = h; lift = u; } if (h > D * .8) break; }
  for (const e of [-.13, .13]) best = Math.min(best, Math.max(sweep(o, yaw + e, pt + lift, D), best * .8)); // feel a wall coming before it arrives
  // a roof or a bridge close overhead: look from lower down, under it, and never through it
  if (best < Math.min(D, 6)) for (let u = -.16; pt + u > .1; u -= .16) { const h = sweep(o, yaw, pt + u, D); if (h > best + .4) { best = h; lift = u; } if (h > Math.min(D, 6)) break; }
  if ((lowT -= dt) < 0 || snap) { lowT = .12; low = clear(o, yaw, pt + lift, best); } best = Math.min(best, low);
  best = Math.max(best, NEAR); if (snap || !len) { len = best; up = lift; } else { len = lerp(len, best, 1 - Math.exp(-dt * (best < len ? 13 : 1.8))); up = lerp(up, lift, 1 - Math.exp(-dt * (lift > up ? 7 : 1.8))); }
  let d = Math.min(D, len); const P = pt + up, s = Math.sin(yaw) * Math.cos(P), c = Math.cos(yaw) * Math.cos(P), v = Math.sin(P); for (let i = 0; i < 24 && d > 2.6 && inside(o.x + s * d, o.y + v * d, o.z + c * d, .2); i++) d -= .25; // never stop inside anything, thin or wide
  return [d, P];
}
// the camera glides after the arm, so make sure the glide itself never ends inside a wall
export function settle(c, look) { const dx = look.x - c.x, dy = look.y - c.y, dz = look.z - c.z, l = Math.hypot(dx, dy, dz); for (let i = 0, n = Math.max(0, l - NEAR) / .2; i < n && inside(c.x, c.y, c.z, .2); i++) { c.x += dx / l * .2; c.y += dy / l * .2; c.z += dz / l * .2; } }
// a height for something that flies: above any shape and any head near this spot
export function hover(x, y, z, people = []) { for (let i = 0; i < 12 && inside(x, y, z, .35); i++) y += .3; for (const n of people) { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < 1.7) y = Math.max(y, groundAt(n.x, n.z) + 2.5 - Math.max(0, d - 1) * 1.4); } return y; }
// the moving bus tells where it is (rides.js); people walking on the same path step to one side of it, and it stops for them
const B = { x: 0, z: 0, s: 0, c: 1, on: false, busy: 0, halt: 0 };
export function busAt(x, z, yaw, on) { B.x = x; B.z = z; B.s = Math.sin(yaw); B.c = Math.cos(yaw); B.on = on; B.busy = Math.max(0, B.busy - 1); B.halt = Math.max(0, B.halt - 1); return B.halt > 0 ? 2 : B.busy > 0 ? 1 : 0; }
export function aside(x, z) {
  if (!B.on) return [x, z]; const dx = x - B.x, dz = z - B.z, f = dx * B.s + dz * B.c, o = dx * B.c - dz * B.s, need = 1.75, far = Math.abs(f) - 3.75; if (far > 6 || Math.abs(o) >= need) return [x, z];
  if (f > 0 && far > .5) { if (Math.abs(o) < 1.8 && roadAt(x, z) < .1) B.halt = 15; return [x, z]; } // someone is crossing in front: the bus stops, they walk on
  if (f > 0) B.busy = 20; const k = clamp((6 - far) / 4.5), t = o >= 0 ? 1 : -1; let best = null; for (const s of [t, -t]) { const m = (s * need - o) * k, X = x + B.c * m, Z = z - B.s * m; if (!hit(X, Z, .2, .4, 1.5) && groundAt(X, Z) > .4) { best = [X, Z]; break; } } return best || [x + B.c * (t * need - o) * k, z - B.s * (t * need - o) * k];
}
