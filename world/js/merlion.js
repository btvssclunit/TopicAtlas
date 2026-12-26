// 鱼尾狮: one statue for the whole game. It looks along +x, stands on y 0 and is 8.6 units high with its waves (one unit is one metre).
import { T, G, Paint, MAT, clamp } from './core.js?v=12270648';
import PACK from './merlion_data.js?v=12270648';

const { sin, cos, PI, hypot, max } = Math, made = {};
export const HIGH = 8.66, MOUTH = [2.0, 6.62]; // how far forward and how high the water starts
// near: 13,800 triangles with every scale raised; far: 2,200
export function merlionGeometry(far = 0, tone = '') {
  const key = far + tone; if (made[key]) return made[key]; const [n, t, b64] = PACK[far ? 1 : 0], raw = atob(b64), B = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) B[i] = raw.charCodeAt(i);
  const P = new Int16Array(B.buffer, 0, n * 3), N = new Int8Array(B.buffer, n * 6, n * 3), C = new Uint8Array(B.buffer, n * 9, n * 3), I = new Uint16Array(B.buffer, n * 12, t * 3), g = new T.BufferGeometry(), c = tone ? new T.Color(tone) : null, col = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) col[i] = C[i] / 255; if (c) for (let i = 0; i < n; i++) { const k = i * 3; if (col[k] > col[k + 2] * .97 && P[k + 1] > 2600) { col[k] *= c.r; col[k + 1] *= c.g; col[k + 2] *= c.b; } } // the stone takes the tone, the waves stay blue
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(P, v => v / 3500), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(N, v => v / 127), 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(I.slice(), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return made[key] = g;
}
// a standing statue. Places are thrown away on leaving and dispose their shapes: three.js then sends the shared one again when it is next seen
export function merlion({ s = 1, far = 0, tone = '', mat = MAT.body, ry = 0, x = 0, y = 0, z = 0 } = {}) { const m = new T.Mesh(merlionGeometry(far, tone), mat); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.userData.own = 1; return m; }

/* water from the mouth: a rounded stream that swells as it falls, drops round it, and rings where it lands. One mesh, one draw. */
export function waterJet({ s = 1, reach = 8, drop = 7, rise = 1.1, mat = MAT.glow } = {}) {
  const L = 20, S = 7, D = 30, R = 3, RS = 16, P = [], C = [], I = [], body = [['#ffffff'], ['#dff4fb'], ['#bfe4f2']].map(c => new T.Color(c[0])), put = (c, k = 1) => { P.push(0, 0, 0); C.push(c.r * k, c.g * k, c.b * k); };
  for (let i = 0; i <= L; i++) for (let j = 0; j < S; j++) { put(body[(i + j) % 3 ? 0 : 1]); if (i < L) { const a = i * S + j, b = i * S + (j + 1) % S; I.push(a, b, a + S, b, b + S, a + S); } }
  for (let i = 0; i < D; i++) { const b = P.length / 3; for (let k = 0; k < 6; k++) put(body[k % 3]); for (const f of [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) I.push(...f.map(v => v + b)); }
  const r0 = P.length / 3; for (let i = 0; i < R; i++) for (let j = 0; j < RS; j++) { const b = r0 + (i * RS + j) * 2, e = r0 + (i * RS + (j + 1) % RS) * 2; put(body[0]); put(body[2]); I.push(b, e, b + 1, e, e + 1, b + 1); }
  const g = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(P), 3).setUsage(T.DynamicDrawUsage), a = pos.array; g.setAttribute('position', pos); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); { const n = new Float32Array(P.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3)); } g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(reach / 2, -drop / 2, 0), hypot(reach, drop) * .62 + 1.5);
  const m = new T.Mesh(g, mat); m.scale.setScalar(s); m.userData.own = 1; const at = k => [reach * k, rise * k - (drop + rise) * k * k], OCT = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
  const tick = t => { let n = 0; for (let i = 0; i <= L; i++) { const k = i / L, [x, y] = at(k), vx = reach, vy = rise - 2 * (drop + rise) * k, l = hypot(vx, vy), r = .15 + .17 * k + .035 * sin(k * 26 - t * 11) + .02 * sin(k * 61 - t * 17); for (let j = 0; j < S; j++) { const q = j / S * 2 * PI, u = cos(q) * r; a[n++] = x - vy / l * u; a[n++] = y + vx / l * u; a[n++] = sin(q) * r * (1 + .5 * k); } }
    for (let i = 0; i < D; i++) { let x, y, z, r; const h = sin(i * 12.9) * .5 + .5, w = sin(i * 7.7); if (i < 16) { const k = (t * .62 + i / 16) % 1, q = at(k); x = q[0] + w * .1; y = q[1] + (h - .3) * .3 * k; z = w * (.1 + .45 * k); r = (.02 + .07 * k) * (.6 + h); } else { const k = (t * 1.25 + h + i * .37) % 1; x = reach + w * 1.1 * k; z = sin(i * 3.1) * 1.1 * k; y = -drop + 1.5 * k * (1 - k) * (2.2 + h); r = .11 * (1 - k * .6); } for (const o of OCT) { a[n++] = x + o[0] * r; a[n++] = y + o[1] * r * 1.35; a[n++] = z + o[2] * r; } }
    for (let i = 0; i < R; i++) { const k = (t * .5 + i / R) % 1, r = .3 + k * 1.9, w = .16 * (1 - k); for (let j = 0; j < RS; j++) { const q = j / RS * 2 * PI; for (const e of [r, r + w]) { a[n++] = reach + cos(q) * e; a[n++] = -drop + .04; a[n++] = sin(q) * e; } } } pos.needsUpdate = true; };
  tick(0); return { mesh: m, tick };
}

/* the open-world statue at 相约狮城: full size at the water's edge, looking over the bay, its cub back to back behind it */
export const QUAY = { x: 77.9, z: 14.2, cub: [77.9, 9.6], photo: [78.4, 31] }; // world places; js/props.js, js/main.js and the clearing lists use them
export function quayStatue(p, x0, y0, z0, py) { // p: solid paint of the topic group, whose middle is x0, y0, z0; py: ground at the photo spot
  const X = QUAY.x - x0, Z = QUAY.z - z0, [cx, cz] = [QUAY.cub[0] - x0, QUAY.cub[1] - z0], near = merlion({ mat: MAT.solid, ry: -PI / 2, x: X, z: Z }), cub = merlion({ s: .25, mat: MAT.solid, ry: PI / 2, x: cx, y: .28, z: cz }), jet = waterJet({ reach: 7.4, drop: MOUTH[1] + y0 + .3 });
  jet.mesh.rotation.y = -PI / 2; jet.mesh.position.set(X, MOUTH[1], Z + MOUTH[0]); near.geometry = merlionGeometry(1); cub.geometry = merlionGeometry(1);
  p.cyl('#e9dfca', cx, 0, cz, 1.25, 1.2, .34, {}, 22).cyl('#5fb6cf', cx, .3, cz, 1.08, 1.08, .06, {}, 22); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; p.ball(i % 3 ? '#5fa35d' : '#7dbb63', cx + cos(a) * 1.42, .24, cz + sin(a) * 1.42, [.3, .3, .3], { grad: [.7, 1.2] }, 1); }
  photoSpot(p, QUAY.photo[0] - x0, py + .05, QUAY.photo[1] - z0);
  return { statue: near, cub, jet, tick(t, px, pz, calm) { const d = hypot(px - QUAY.x, pz - QUAY.z), f = near.geometry === merlionGeometry(0) ? 1 : 0, w = d < 30 + f * 4 ? 0 : 1; if (near.geometry !== merlionGeometry(w)) { near.geometry = merlionGeometry(w); cub.geometry = merlionGeometry(w); } if (d < 60) jet.tick(calm ? t * .35 : t); } };
}
// a round of two footprints and a camera on the ground: stand here and the view opens
export function photoSpot(p, x, y, z, ry = 0) { const c = cos(ry), s = sin(ry), o = (u, v) => [x + u * c + v * s, z - u * s + v * c]; p.cyl('#f4bf4b', x, y, z, .95, .95, .05, {}, 28).cyl('#fffaf0', x, y + .02, z, .84, .84, .05, {}, 28); for (const e of [-1, 1]) { const [a, b] = o(e * .2, .18), [a2, b2] = o(e * .2, .46); p.ball('#e2604d', a, y + .07, b, [.13, .03, .2], {}, 1).ball('#e2604d', a2, y + .07, b2, [.1, .03, .1], {}, 1); } const [a, b] = o(0, -.34); p.q('#4a3a33', a, y + .05, b, .56, .04, .36).q('#4a3a33', a, y + .05, b - .2, .2, .04, .12).cyl('#a9d8e4', a, y + .06, b, .12, .12, .04, {}, 12); }

/* the view: when the student arrives, or stands on the photo spot, the camera eases back and turns to the statue; it hands back when the student walks on, talks or turns the view */
export function wideView(o) { // o: { x, z, r: arrive within, photo: [x, z], dist }
  let k = 0, hold = 0, was = false, off = 0; const spot = p => hypot(p.x - o.photo[0], p.z - o.photo[1]) < 1.25;
  return { get k() { return k; },
    step(dt, pos, free, dragged, moving) { const d = hypot(pos.x - o.x, pos.z - o.z), on = d < o.r, sp = spot(pos); if (d > o.r * 2.4) was = false; if (on && !was && free) { was = true; hold = 2.4; } if (!sp) off = 0; if (dragged) { hold = 0; if (sp) off = 1; } if (!free && k > 0) hold = 0; if (moving) hold = max(0, hold - dt * 2); const want = free && !dragged && (hold > 0 || sp && !off) ? 1 : 0; k = clamp(k + (want ? dt / 1.5 : -dt / 1.8)); return k * k * (3 - 2 * k); },
    aim: (pos, a) => spot(pos) ? [-.03, a < 1 ? 11 : 8] : [.32, a < 1 ? o.dist * 1.2 : o.dist] };
}
