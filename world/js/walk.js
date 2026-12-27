// What a walking body meets. The real shapes that js/solid.js reads are kept here once more on a finer grid (12.5 cm columns, 20 cm slices
// up to 6.4 m), so that anything drawn in the world stops the student by itself, with nothing to write by hand.
// Low things (under about 40 cm) are stepped over, things above the head are walked under, stairs and ramps are climbed.
// This file answers: is there room to stand here (stops), which way does a blocked step slide (slide), where is the nearest free
// place (nearest) and what is the way round (path). See docs/solid_integration.md.
import { T, WORLD, MAT, clamp } from './core.js?v=12271141';
import * as LAND from './world.js?v=12271141';
import { also, raster, baseAt } from './solid.js?v=12271141'; import { thin, fatten } from './kept.js?v=12271141';
import { movers, circles } from './props.js?v=12271141';
import { planted, SHRUBS } from './flora.js?v=12271141';

const FS = 8, SL = .2, NX = WORLD.w * FS, NZ = WORLD.d * FS; // finer than the .25 m of solid.js: a doorway needs it
const STEP = .36, HEAD = 1.45; // what the feet pass over, and how high the body reaches above the floor
export const BODY = .34; // the student, shoulder to shoulder, with a hand's width of clothes
const still = new Uint32Array(NX * NZ), feast = new Uint32Array(NX * NZ); // scenery; and what the present festival brings
let props = new Map(); // tables, easels and stalls of people who are out just now
const cell = (x, z) => { const i = Math.floor((x - WORLD.x0) * FS), j = Math.floor((z - WORLD.z0) * FS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
const bit = h => h < .02 || h >= SL * 32 ? 0 : 1 << (h / SL | 0);
const into = L => (x, y, z) => { const k = cell(x, z); if (k >= 0) L[k] |= bit(y - baseAt(x, z)); };
export const info = { ms: 0, moving: 0, bushes: 0, feast: 0, props: 0, room: 0 };

/* ---------- filling ---------- */
let feastRoot = null; const inFeast = o => { for (; o; o = o.parent) if (o === feastRoot) return true; return false; };
let skipMesh = null, skipIt = false; also.put = (x, h, z, mesh) => { if (mesh !== skipMesh) { skipMesh = mesh; skipIt = !!feastRoot && inFeast(mesh); } if (skipIt) return; const k = cell(x, z); if (k >= 0) still[k] |= bit(h); };
const real = () => new Set(Object.keys(MAT).filter(k => /solid|mark|body|pass|glow|flag/i.test(k)).map(k => MAT[k])); // also the city's own copies
const m4 = new T.Matrix4(), one = new T.Matrix4();
export function each(o, put) { if (!o.isInstancedMesh) return raster(o, put); const q = { geometry: o.geometry, matrixWorld: new T.Matrix4() }; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, one); q.matrixWorld.multiplyMatrices(o.matrixWorld, one); if (Math.abs(q.matrixWorld.determinant()) > 1e-9) raster(q, put); } }
// called once after initSolid: shapes that solid.js leaves out, namely seesaws and wheels that turn on the spot, rocks, and bushes above the knee
const DRIFT = [0, 6, 14, 22, 30, 38, 46, 54, 62, 70, 78, 86]; // a boat at its mooring: everywhere it drifts to
export function initWalk(scene, past = null) {
  const t0 = performance.now(), put = past ? () => { } : into(still), home = new T.Vector3(), solid = real(), mv = new Set(movers.map(q => q.m));
  for (const q of movers) { const o = q.m, all = []; if (!q.fn) continue; o.traverse(m => { if (m.isMesh && solid.has(m.material) && m.geometry.attributes.position?.count < 60000) all.push(m); }); if (!all.length) continue; const L = [], bin = (x, y, z) => { L.push(x, y, z); }; let far = false;
    for (const t of q.far ? DRIFT : [0, .7, 1.9, 3.1, 5.3]) { try { q.fn(o, t); } catch { far = true; break; } o.updateWorldMatrix(true, true); const p = home2.setFromMatrixPosition(o.matrixWorld); if (!t) home.copy(p); else if (p.distanceTo(home) > (q.far ? 3.2 : 1.6) || p.y > 9) { far = true; break; } if (!past) for (const m of all) each(m, bin); } if (far) continue; for (let i = 0; i < L.length; i += 3) put(L[i], L[i + 1], L[i + 2]); info.moving++; }
  if (past) { fatten(past.stillR, past.stillV, still); info.ms = performance.now() - t0; return api; }
  scene.traverse(o => { if (o.isInstancedMesh && !mv.has(o) && solid.has(o.material) && o.count < 400) each(o, put); });
  scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material === MAT.leaf && !mv.has(o)) raster(o, put); }); // hedges and flower beds; the crowns of trees are too high to matter
  { const P = new T.Vector3(); scene.traverse(o => { if (!o.isInstancedMesh || o.material !== MAT.leaf || !o.geometry.attributes.aTall) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.y > 2.2) return; const w = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, one); const e = one.elements, s = Math.hypot(e[0], e[1], e[2]); if (b.max.y * s < .6) continue; const r = w * s * .55, h = Math.min(b.max.y * s * .8, 1.6); P.setFromMatrixPosition(one); for (let a = -r; a <= r; a += .12) for (let c = -r; c <= r; c += .12) if (a * a + c * c <= r * r) for (let y = .1; y < h; y += .19) put(P.x + a, P.y + y, P.z + c); info.bushes++; } }); }
  info.ms = performance.now() - t0; return api;
}
export const walkOut = () => { const s = thin(still); return { stillR: s.runs, stillV: s.v }; };
const home2 = new T.Vector3();
// the festival's own things are kept apart, so that they go when it goes
export function setFeast(root) { feastRoot = root; const t0 = performance.now(); feast.fill(0); let n = 0; const put = into(feast), ok = real(); root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes.position && (ok.has(o.material) || o.material?.isMeshToonMaterial && !o.material.transparent) && o.position.lengthSq() < 1e-6) { each(o, put); n++; } }); info.feast = n; info.feastMs = performance.now() - t0; }
// things people brought along: L is a list of [x, y, z, x, y, z ...]
export function setProps(L) { props = new Map(); for (const a of L) for (let i = 0; i < a.length; i += 3) { const k = cell(a[i], a[i + 2]); if (k >= 0) props.set(k, props.get(k) | bit(a[i + 1] - baseAt(a[i], a[i + 2]))); } info.props = props.size; }

/* ---------- a room or a travel place: its own small field, made on arrival ---------- */
export const under = (Z, x, z, y) => Z.peek ? Z.peek(x, z, y) : Z.floorAt(x, z, y);
let room = null; const RS = 8, RN = 90 * RS;
export const inRoom = () => !!room?.bits;
const finder = (scene, pos) => f => { scene.updateMatrixWorld(true); scene.traverseVisible(o => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes.position || !ROOM_OK(o)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = o.matrixWorld.elements; if (Math.hypot(e[12] - pos.x, e[14] - pos.z) > 400) return; for (let p = o; p; p = p.parent) if (p.userData.body) return; f(o); }); };
const sig = o => { const e = o.matrixWorld.elements; let s = e[12] * 3.1 + e[13] * 7.7 + e[14] * 1.3 + e[0] * 5.9 + e[2] * 2.3 + e[5] * 9.1 + e[6] * 4.7; if (o.isInstancedMesh) { const a = o.instanceMatrix.array, m = Math.min(a.length, o.count * 16); for (let i = 0; i < m; i++) s += a[i] * (1 + i % 13); } return s; };
function fill(R, find) {
  R.used = new Map(); const t0 = performance.now(), b = new Uint32Array(RN * RN); let n = 0; find(o => { const s = R.seen.get(o); if (s === undefined || Math.abs(s - sig(o)) > 1e-3) return; n++; if (!o.isInstancedMesh) R.used.set(o, s); each(o, (x, y, z) => { const i = Math.floor((x - R.x0) * RS), j = Math.floor((z - R.z0) * RS); if (i < 0 || j < 0 || i >= RN || j >= RN) return; const h = y - R.y + .4; if (h > 0 && h < SL * 32) b[j * RN + i] |= 1 << (h / SL | 0); }); }); R.bits = b; info.room = n; info.roomMs = performance.now() - t0;
}
// Z: the place being visited (or null). It is looked at twice, a moment apart: what has moved in between is not a wall
export function visit(Z, key, scene, pos, dt) {
  if (!Z) { room = null; return; } if (!room || room.key !== key) { room = { key, Z, t: 0, t0: performance.now(), x0: pos.x - 45, z0: pos.z - 45, y: under(Z, pos.x + 1e-6, pos.z, pos.y), seen: new Map(), bits: null }; return; } const R = room, find = finder(scene, pos); const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  if (R.bits) { /* a gate or a door that has opened stops being a wall: whatever moves is left out from then on */ if ((R.look = (R.look || 0) + dt) < .4) return; R.look = 0; let moved = 0; for (const [o, s] of R.used) if (Math.abs(sig(o) - s) > 1e-3 || !shown(o)) { R.seen.delete(o); R.used.delete(o); moved++; } if (moved) fill(R, find); return; }
  R.t = Math.max(R.t + dt, (performance.now() - R.t0) / 1000); /* real time, so that a slow computer does not wait longer */ if (R.t < .35) return;
  if (!R.first) { R.first = 1; find(o => R.seen.set(o, sig(o))); return; } if (R.t < .9) return;
  fill(R, find);
}
const ROOM_OK = o => { const m = o.material; return !!m && !m.transparent && (m.isMeshToonMaterial || real().has(m)) && m.side !== T.BackSide; };
function roomStops(x, z, f, r) { const R = room, n = Math.ceil(r * RS), rr = r * r, ci = Math.floor((x - R.x0) * RS), cj = Math.floor((z - R.z0) * RS); if (ci < n || cj < n || ci >= RN - n || cj >= RN - n) return false;
  for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const v = R.bits[j * RN + i]; if (!v) continue; const X = R.x0 + (i + .5) / RS, Z = R.z0 + (j + .5) / RS, a = X - x, b = Z - z; if (a * a + b * b > rr) continue; const F = under(R.Z, X, Z, f), slope = F !== f && Math.abs(F - f) < .8; if (!(v & mask((slope ? Math.max(F, f) + .2 : f) - R.y + .4, 0))) continue; let up = f; for (const [e, h] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) { const q = under(R.Z, X + e, Z + h, f + 1); if (q > up && q < f + 1.2) up = q; } if (up < f + .25 || v & mask(up - R.y + .2, 0)) return true; /* steps drawn in front of a raised floor are for climbing */ } return false; }

/* ---------- questions ---------- */
const mask = (up, low = 2) => { const a = Math.max(low, Math.round((up + STEP) / SL)), b = Math.min(32, Math.ceil((up + HEAD) / SL)); if (b <= a || b <= 0) return 0; return (b >= 32 ? -1 : (1 << b) - 1) & ~((1 << Math.max(0, a)) - 1); };
// is something solid in the way of a body of radius r whose feet are at height f here?
export function stops(x, z, f, r = BODY) {
  r += .05; if (room) return room.bits ? roomStops(x, z, f, r) : false;
  const n = Math.ceil(r * FS), rr = r * r, ci = Math.floor((x - WORLD.x0) * FS), cj = Math.floor((z - WORLD.z0) * FS); if (ci < n || cj < n || ci >= NX - n || cj >= NZ - n) return false; const some = props.size > 0;
  for (let j = cj - n; j <= cj + n; j++) { const Z = WORLD.z0 + (j + .5) / FS, b = Z - z; for (let i = ci - n, k = j * NX + i; i <= ci + n; i++, k++) { let v = still[k] | feast[k]; if (some && props.has(k)) v |= props.get(k); if (!v) continue; const X = WORLD.x0 + (i + .5) / FS, a = X - x; if (a * a + b * b > rr) continue; const g = baseAt(X, Z); if (!(v & mask(f - g))) continue;
      const F = LAND.floorAt(X, Z, f), slope = F !== f && Math.abs(F - f) < .8 && F > LAND.groundAt(X, Z) + .02, up = slope || F > f + .08 && F < f + .8 ? Math.max(F, f) : f; if (v & mask(up - g + (slope ? .2 : 0))) return true; } } return false; // the next stair up is not a wall
}
const land = (x, z) => { const f = LAND.floorAt(x, z), g = LAND.groundAt(x, z); return f < g + 2.4 ? f : LAND.floorAt(x, z, g + .3); };
export const solidAt = (x, z, r) => !room && stops(x, z, land(x, z), r); // for people and things on the ground

// a step that meets something turns until it fits: along the wall, never into it and never stuck on its corner
let side = 1; const TURN = [.2, .4, .62, .85, 1.08, 1.3, 1.5];
export function slide(dx, dz, can) { for (const t of TURN) for (const s of [side, -side]) { const c = Math.cos(t), n = Math.sin(t) * s, k = c * .92 + .08, X = (dx * c - dz * n) * k, Z = (dz * c + dx * n) * k; if (can(X, Z)) { side = s; return [X, Z]; } } return null; }
export function nearest(x, z, can, far = 7) { for (let d = .15; d < far; d += d < 1.2 ? .15 : .4) for (let i = 0, n = Math.ceil(8 + d * 6); i < n; i++) { const a = i / n * 6.2832, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (can(X, Z)) return [X, Z]; } return null; }

/* ---------- the way round: A* on a 25 cm grid with the height carried along, then pulled straight ---------- */
// step(x, z, y) gives the floor height there for someone coming from height y, or null when there is no room
export function path(x0, z0, y0, x1, z1, step, { max = 16000, reach = .3, near = 2.6, edge = null } = {}) {
  const C = .25, open = [], best = new Map(), id = (i, j, y) => ((i + 9000) * 20000 + j + 9000) * 8 + (Math.floor(y / 2.4 + 100) & 7), E = [Math.round((x1 - x0) / C), Math.round((z1 - z0) / C)];
  const seen = new Map(), at = (i, j, y) => { const k = ((i + 9000) * 20000 + j + 9000) * 512 + (Math.round(y * 8) + 128 & 511); let v = seen.get(k); if (v === undefined) seen.set(k, v = step(x0 + i * C, z0 + j * C, y)); return v; }; // each place is asked once
  const push = v => { let i = open.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } }, pop = () => { const r = open[0], v = open.pop(); if (open.length) { open[0] = v; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[i][0] <= open[c][0]) break; [open[c], open[i]] = [open[i], open[c]]; i = c; } } return r; };
  const s = { i: 0, j: 0, y: y0, g: 0, from: null, done: 0 }; best.set(id(0, 0, y0), s); push([Math.hypot(...E), s]); let end = s, ed = 1e9, n = 0;
  while (open.length && n++ < max) { const c = pop()[1]; if (c.done) continue; c.done = 1; const d = Math.hypot(c.i - E[0], c.j - E[1]) * C; if (d < ed - 1e-6) { ed = d; end = c; if (d <= reach) break; }
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const i = c.i + a, j = c.j + b, y = at(i, j, c.y); if (y === null) continue; if (a && b && (at(c.i, j, c.y) === null || at(i, c.j, c.y) === null)) continue; const k = id(i, j, y), g = c.g + Math.hypot(a, b), o = best.get(k); if (o && (o.done || o.g <= g) || edge && !edge(x0 + i * C, z0 + j * C, y, Math.atan2(a, b))) continue; const q = { i, j, y, g, from: c, done: 0 }; best.set(k, q); push([g + Math.hypot(i - E[0], j - E[1]) * 1.5, q]); } }
  if (ed > near) return null; let L = []; for (let c = end; c; c = c.from) L.push([x0 + c.i * C, z0 + c.j * C, c.y]); L.reverse();
  const clear = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.ceil(l / .14), w = Math.atan2(q[0] - p[0], q[1] - p[1]); let y = p[2]; for (let i = 1; i <= m; i++) { y = step(p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m, y); if (y === null || edge && !edge(p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m, y, w)) return false; } return Math.abs(y - q[2]) < .5; };
  const out = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = Math.min(L.length - 1, i + 40); while (j > i + 1 && !clear(L[i], L[j])) j = j - i > 6 ? j - 3 : j - 1; out.push(L[j]); i = j; } out.short = ed; return out;
}
/* ---------- camera in rooms ---------- */
export function eye(look, yaw, pt, D) { if (!room?.bits) return D; const R = room, s = Math.sin(yaw) * Math.cos(pt), c = Math.cos(yaw) * Math.cos(pt), v = Math.sin(pt); const at = q => { const i = Math.floor((look.x + s * q - R.x0) * RS), j = Math.floor((look.z + c * q - R.z0) * RS), h = look.y + v * q - R.y + .4; return i >= 0 && j >= 0 && i < RN && j < RN && h > 0 && h < 6.4 && R.bits[j * RN + i] >>> (h / SL | 0) & 1; }; let d = D; for (let k = 0; k < 40 && d > 2.4; k++) { if (at(d) || at(d + .15) || at(d - .15)) d -= .15; else break; } return d; }
export const layers = { still, feast, get props() { return props; }, get room() { return room; } };
const api = { info, under, stops, solidAt, slide, nearest, path, visit, setFeast, setProps, eye, inRoom, layers, BODY };
export default api;
