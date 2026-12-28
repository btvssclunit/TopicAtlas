// Tools for building the school campus (js/bvss.js): boxes and shapes gathered by place, one sheet of painted signs,
// a ground that knows grass from tiles, and exact solid boxes for walking, sitting and the camera.
import { T, U, G, Paint, MAT, soft, clamp } from './core.js?v=12282250';

export const OX = -1100, FY = 1; // where the campus stands, far beyond the main land; and the height of its ground
const { sin, cos, PI, abs, min, max, floor, ceil, hypot } = Math;
const TC = {}, tc = c => TC[c] ||= (() => { const k = new T.Color(c); return [k.r, k.g, k.b]; })();
const NRM = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]; // front, right, back, left, top, under

/* ---------- solids: walls, furniture, floors. Heights are measured from the school ground ---------- */
export const solids = [], floors = [], posts = [], seats = [];
const CELL = 4, gridB = new Map(), gridF = new Map(), gridP = new Map(), ck = (x, z) => floor(x / CELL) * 1000 + floor(z / CELL);
const enter = (g, o, x0, x1, z0, z1) => { for (let i = floor(x0 / CELL); i <= floor(x1 / CELL); i++) for (let j = floor(z0 / CELL); j <= floor(z1 / CELL); j++) { const k = i * 1000 + j; (g.get(k) || g.set(k, []).get(k)).push(o); } };
export const solid = (x0, x1, z0, z1, y0 = 0, y1 = 13, o = {}) => { const b = { x0: min(x0, x1), x1: max(x0, x1), z0: min(z0, z1), z1: max(z0, z1), y0, y1, cam: o.cam ?? 1, stand: o.stand ?? 0 }; solids.push(b); enter(gridB, b, b.x0 - 1, b.x1 + 1, b.z0 - 1, b.z1 + 1); return b; };
export const deck = (x0, x1, z0, z1, y, y2, along) => { const f = { x0: min(x0, x1), x1: max(x0, x1), z0: min(z0, z1), z1: max(z0, z1), y, y2: y2 ?? y, along }; floors.push(f); enter(gridF, f, f.x0, f.x1, f.z0, f.z1); return f; };
export const post = (x, z, r, y1 = 3) => { const p = { x, z, r, y1 }; posts.push(p); enter(gridP, p, x - r - 1, x + r + 1, z - r - 1, z + r + 1); return p; };
export const seat = (x, z, yaw, h = .44, out = [0, 1]) => seats.push({ x, z, yaw, h, out });
export const AREA = { x0: -63, x1: 65, z0: -65, z1: 45.6 };
// how deep a walker of radius r at (x, z), feet at y, would be inside something; 0 is free
export function deep(x, z, r, y) {
  let d = 0; if (x < AREA.x0 + r || x > AREA.x1 - r || z < AREA.z0 + r || z > AREA.z1 - r) return 9 + max(AREA.x0 - x, x - AREA.x1, AREA.z0 - z, z - AREA.z1);
  for (const b of gridB.get(ck(x, z)) || []) if (y + .36 < b.y1 && y + 1.55 > b.y0 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) d = max(d, min(x - b.x0 + r, b.x1 + r - x, z - b.z0 + r, b.z1 + r - z));
  for (const p of gridP.get(ck(x, z)) || []) if (y + .36 < p.y1) d = max(d, p.r + r - hypot(x - p.x, z - p.z));
  return d;
}
// a column or trunk right in front of the camera would fill the screen: how far back the camera may stand along (dx, dz) without one
export function slip(x, z, dx, dz, len) {
  let best = len; const see = (px, pz, r) => { const a = (px - x) * dx + (pz - z) * dz, c = abs((px - x) * dz - (pz - z) * dx); if (c < r + .32 && a > 1.9 + r && a < len + r + .15 && a > len - 2.2) best = min(best, a - r - .3); }, seen = new Set();
  for (let t = max(0, len - 2.4); t <= len + .6; t += .6) { const k = ck(x + dx * t, z + dz * t); if (seen.has(k)) continue; seen.add(k); for (const p of gridP.get(k) || []) if (p.y1 > 2.4 && p.r > .15) see(p.x, p.z, p.r); for (const b of gridB.get(k) || []) if (!b.cam && b.y1 - b.y0 > 2.4 && b.x1 - b.x0 < 1 && b.z1 - b.z0 < 1) see((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, max(b.x1 - b.x0, b.z1 - b.z0) / 2); }
  return best;
}
// thin upright things (columns, trunks, posts) near a line, which should not stand between the camera and the student
let thin = null; export const columns = (x, z, R) => { thin ||= [...posts.filter(p => p.y1 > 1.9 && p.r > .1).map(p => ({ x: p.x, z: p.z, r: p.w || p.r, w: p.w, y0: 0, y1: p.y1 })), ...solids.filter(b => !b.cam && b.y1 - b.y0 > 1.9 && b.x1 - b.x0 < 1 && b.z1 - b.z0 < 1).map(b => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, r: max(b.x1 - b.x0, b.z1 - b.z0) * .6, y0: b.y0, y1: b.y1 }))]; return thin.filter(p => abs(p.x - x) < R && abs(p.z - z) < R); };
export function floorY(x, z, y = .45) { // the highest floor a foot at height y can step on
  let h = 0; for (const f of gridF.get(ck(x, z)) || []) { if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const k = f.along === 'z' ? f.y + (f.y2 - f.y) * (z - f.z0) / (f.z1 - f.z0) : f.along === 'x' ? f.y + (f.y2 - f.y) * (x - f.x0) / (f.x1 - f.x0) : f.y; if (k <= y + .5) h = max(h, k); }
  for (const b of gridB.get(ck(x, z)) || []) if (b.stand && b.y1 <= y + .37 && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) h = max(h, b.y1); return h;
}
// how far a line runs before it meets a wall; m is the space kept around the line
export function clear(ox, oy, oz, dx, dy, dz, len, m = .28) {
  let best = len; for (const b of solids) { if (!b.cam) continue; let q = m; const inside = e => ox > b.x0 - e && ox < b.x1 + e && oy > b.y0 - e && oy < b.y1 + e && oz > b.z0 - e && oz < b.z1 + e; if (inside(q)) { q = .02; if (inside(q)) continue; }
    let a = 0, c = best; for (const [o, d, lo, hi] of [[ox, dx, b.x0 - q, b.x1 + q], [oy, dy, b.y0 - q, b.y1 + q], [oz, dz, b.z0 - q, b.z1 + q]]) { if (abs(d) < 1e-6) { if (o < lo || o > hi) { a = 1e9; break; } continue; } const s = (lo - o) / d, e = (hi - o) / d; a = max(a, min(s, e)); c = min(c, max(s, e)); if (a > c) break; } if (a <= c && a < best) best = a; }
  return best;
}

/* ---------- one painted sheet for every sign, poster and banner ---------- */
const SW = 2048, SH = 2048, sheet = document.createElement('canvas'); sheet.width = SW; sheet.height = SH; const sg = sheet.getContext('2d'); sg.fillStyle = '#fffaf0'; sg.fillRect(0, 0, SW, SH);
let sx = 4, sy = 4, sr = 0; const made = {}, FONT = f => `900 ${f}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`; let tex, signMat;
function cell(key, w, h, draw) { return made[key] ||= (() => { if (sx + w + 4 > SW) { sx = 4; sy += sr + 4; sr = 0; } if (sy + h > SH) console.warn('school signs: the sheet is full', key); const c = { x: sx, y: sy, w, h }; sx += w + 4; sr = max(sr, h); sg.save(); sg.translate(c.x, c.y); sg.beginPath(); sg.rect(-2, -2, w + 4, h + 4); sg.clip(); draw(sg, w, h); sg.restore(); return c; })(); }
export const WORDS = new Set(); // every Chinese text shown on a sign, for vetting
export function words(g, t, x, y, w, f, c, align = 'center') { WORDS.add(t); g.font = FONT(f); const m = g.measureText(t).width; if (m > w) g.font = FONT(floor(f * w / m)); g.fillStyle = c; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); }

/* ---------- the ground: what each part is made of is told by a number ---------- */
export const GRASS = 1, SLAB = 2, TILE = 3, COURT = 4, ROAD = 5, GREEN = 6, STONE = 7, BOARD = 8, TURF = 9;
export function groundMaterial(shade) {
  const m = soft({ ground: 1, bvss: 1 }), before = m.onBeforeCompile;
  m.onBeforeCompile = s => { before(s); s.uniforms.uShade = { value: shade };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK;').replace('#include <project_vertex>', 'vK = aK;\n#include <project_vertex>'); if (!s.vertexShader.includes('vK = aK')) s.vertexShader = s.vertexShader.replace('void main() {', 'void main() { vK = aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vK; uniform sampler2D uShade;
      float h2_(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float n2_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2_(i), h2_(i + vec2(1., 0.)), f.x), mix(h2_(i + vec2(0., 1.)), h2_(i + 1.), f.x), f.y); }
      float line_(float v, float w, float a){ v = abs(v); return 1. - smoothstep(w, w + a, v); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g_ = vec2(vWp.x + ${(-OX).toFixed(1)}, vWp.z); float a_ = length(fwidth(g_)) * .75 + .001, far_ = smoothstep(.35, .05, a_); vec3 c_ = diffuseColor.rgb; float k_ = floor(vK + .5);
        float big_ = n2_(g_ * .21) * .6 + n2_(g_ * .73 + 5.) * .4;
        if (k_ == 1. || k_ == 9.) { float f_ = n2_(g_ * vec2(7., 3.1)) * .55 + n2_(g_ * vec2(17., 7.)) * .45; c_ = mix(c_ * vec3(.80, .88, .80), c_ * vec3(1.16, 1.09, .92), smoothstep(.25, .75, big_)); c_ *= 1. + (f_ - .5) * (k_ == 1. ? .30 : .16) * far_; if (k_ == 9.) c_ *= mod(floor(g_.y / 4.), 2.) < .5 ? .965 : 1.035; }
        else if (k_ == 2.) { vec2 q_ = g_ / vec2(1.5, 1.); q_.x += mod(floor(q_.y), 2.) * .0; vec2 i_ = floor(q_), e_ = min(fract(q_), 1. - fract(q_)) * vec2(1.5, 1.); float j_ = 1. - min(1., line_(e_.x, .012, a_) + line_(e_.y, .012, a_)) * .34 * clamp(.03 / a_, .15, 1.); c_ *= (.955 + .09 * h2_(i_ + 3.)) * j_ * (.97 + .06 * big_); c_ *= 1. + (n2_(g_ * 9.) - .5) * .05 * far_; }
        else if (k_ == 3.) { vec2 q_ = g_ / .6, i_ = floor(q_), e_ = min(fract(q_), 1. - fract(q_)) * .6; float j_ = 1. - min(1., line_(e_.x, .008, a_) + line_(e_.y, .008, a_)) * .26 * clamp(.02 / a_, .1, 1.); c_ *= (.965 + .07 * h2_(i_)) * j_; }
        else if (k_ == 4.) c_ *= .955 + .09 * big_ + (n2_(g_ * vec2(3., 11.)) - .5) * .05 * far_;
        else if (k_ == 5.) c_ *= .95 + .08 * big_ + (n2_(g_ * 15.) - .5) * .12 * far_;
        else if (k_ == 6.) c_ *= .97 + (n2_(g_ * 23.) - .5) * .16 * far_ + .04 * big_;
        else if (k_ == 7.) { vec2 q_ = g_ * 1.35, i_ = floor(q_), f_ = fract(q_); float d1_ = 9., d2_ = 9.; vec2 w_ = vec2(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o_ = vec2(x, y), r_ = o_ + vec2(h2_(i_ + o_), h2_(i_ + o_ + 17.)) * .85 - f_; float d_ = dot(r_, r_); if (d_ < d1_) { d2_ = d1_; d1_ = d_; w_ = i_ + o_; } else if (d_ < d2_) d2_ = d_; } float e_ = sqrt(d2_) - sqrt(d1_); c_ *= (.87 + .24 * h2_(w_ + 9.)) * mix(.66, 1., smoothstep(.03, .10 + a_, e_)); }
        else if (k_ == 8.) { float q_ = g_.y / .16, i_ = floor(q_), e_ = min(fract(q_), 1. - fract(q_)) * .16; c_ *= (.9 + .2 * h2_(vec2(i_, floor(g_.x / 2.4 + h2_(vec2(i_, 1.)))))) * (1. - line_(e_, .006, a_) * .4 * clamp(.02 / a_, .1, 1.)); }
        else c_ *= .97 + .06 * big_;
        // shade kept in one small picture: r under walls and eaves, g under trees, broken into leaf light
        vec4 s_ = texture2D(uShade, (g_ + 70.) / 140.); float leaf_ = n2_(g_ * 1.7 + vec2(uTime * .10, 0.) * uWind) * .6 + n2_(g_ * 4.1 - vec2(uTime * .13, uTime * .05) * uWind) * .4, dap_ = s_.g * smoothstep(.60, .42, leaf_ - (1. - s_.g) * .12);
        c_ *= mix(vec3(1.), vec3(.60, .66, .74), s_.r * .85); c_ *= mix(vec3(1.), vec3(.56, .66, .66), dap_ * .78 * (1. - uNight * .8)); c_ *= mix(vec3(1.), vec3(1.05, 1.03, .95), s_.g * (1. - dap_));
        c_ *= mix(vec3(1.), vec3(.60, .58, .62), s_.b); // the soft dark line where things meet the floor
        diffuseColor.rgb = c_; }`); };
  return m;
}
export class Ground { // flat painted pieces of floor
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; }
  tri(c, k, y, a, b, d, m = [1, 1, 1]) { const [r, g, l] = tc(c); if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0) { [b, d] = [d, b]; m = [m[0], m[2], m[1]]; } [a, b, d].forEach((q, i) => { this.p.push(q[0], y, q[1]); this.n.push(0, 1, 0); this.c.push(r * m[i], g * m[i], l * m[i]); this.k.push(k); }); return this; }
  rect(c, k, x0, x1, z0, z1, y = 0) { return this.tri(c, k, y, [x0, z0], [x0, z1], [x1, z0]).tri(c, k, y, [x1, z0], [x0, z1], [x1, z1]); }
  poly(c, k, pts, y) { for (let i = 1; i < pts.length - 1; i++) this.tri(c, k, y, pts[0], pts[i], pts[i + 1]); return this; }
  disc(c, k, x, z, r, y, r0 = 0, a0 = 0, a1 = PI * 2, n = 28, rz = 1) { const P = (a, q) => [x + cos(a) * q, z + sin(a) * q * rz]; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; if (r0) this.tri(c, k, y, P(a, r0), P(a, r), P(b, r0)).tri(c, k, y, P(b, r0), P(a, r), P(b, r)); else this.tri(c, k, y, [x, z], P(a, r), P(b, r)); } return this; }
  frame(c, x0, x1, z0, z1, w, y) { return this.rect(c, 0, x0, x1, z0, z0 + w, y).rect(c, 0, x0, x1, z1 - w, z1, y).rect(c, 0, x0, x0 + w, z0 + w, z1 - w, y).rect(c, 0, x1 - w, x1, z0 + w, z1 - w, y); }
  // a footpath through points, with the red edge band and pale kerb of a Singapore park path
  path(c, k, pts, w, y, { band, kerb, closed } = {}) { let P = pts; for (let r = 0; r < 3; r++) { const q = closed ? [] : [P[0]]; for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } if (!closed) q.push(P[P.length - 1]); P = q; }
    const n = P.length, N = P.map((p, i) => { const a = P[closed ? (i + n - 1) % n : max(0, i - 1)], b = P[closed ? (i + 1) % n : min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const strip = (c, k, o0, o1, y) => { for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n, A = [P[i][0] + N[i][0] * o0, P[i][1] + N[i][1] * o0], B = [P[i][0] + N[i][0] * o1, P[i][1] + N[i][1] * o1], C = [P[j][0] + N[j][0] * o0, P[j][1] + N[j][1] * o0], D = [P[j][0] + N[j][0] * o1, P[j][1] + N[j][1] * o1]; this.tri(c, k, y, A, B, C).tri(c, k, y, C, B, D); } };
    const h = w / 2, e = (kerb ? .16 : 0) + (band ? .3 : 0); if (kerb) { strip(kerb, 0, -h, -h + .16, y); strip(kerb, 0, h - .16, h, y); } if (band) { strip(band, 0, -h + (kerb ? .16 : 0), -h + e, y); strip(band, 0, h - e, h - (kerb ? .16 : 0), y); } strip(c, k, -h + e, h - e, y); this.last = P; return this; }
  mesh(mat) { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aK', this.k, 1); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}

/* ---------- a place: its shapes gather here and become a few meshes ---------- */
// layers: s solid, d small things (drawn near only), g glowing at night, f leaves, w cloth in the wind
export class Place {
  constructor(name, far = 48) { this.name = name; this.far = far; this.L = { s: new Paint(), d: new Paint(), g: new Paint(), f: new Paint(), w: new Paint() }; this.S = { p: [], n: [], uv: [] }; this.ox = this.oy = this.oz = 0; this.k = 0; }
  // stand somewhere, facing a side: 0 the road (+z), 1 right (+x), 2 the back (-z), 3 left (-x)
  at(x, y, z, k, fn) { const s = [this.ox, this.oy, this.oz, this.k], [X, Z] = this.xz(x, z); this.ox = X; this.oz = Z; this.oy += y; this.k = (this.k + k) % 4; fn(this); [this.ox, this.oy, this.oz, this.k] = s; return this; }
  xz(x, z) { const k = this.k; return k === 0 ? [this.ox + x, this.oz + z] : k === 1 ? [this.ox + z, this.oz - x] : k === 2 ? [this.ox - x, this.oz - z] : [this.ox - z, this.oz + x]; }
  // box standing on y, by centre and size. o.l layer, o.skip faces left out, o.g light at foot and top, o.t top colour
  b(c, x, y, z, w, h, d, o = {}) { const P = this.L[o.l || 's'], [X, Z] = this.xz(x, z), Y = this.oy + y, sw = this.k & 1, W = (sw ? d : w) / 2, D = (sw ? w : d) / 2, col = tc(c), top = o.t ? tc(o.t) : col, [lo, hi] = o.g || [.93, 1.03]; let skip = o.skip || 0; if (this.k && skip) { let r = skip & 48; for (let i = 0; i < 4; i++) if (skip >> i & 1) r |= 1 << (i + this.k) % 4; skip = r; } if (Y < .02) skip |= 32;
    for (let f = 0; f < 6; f++) { if (skip >> f & 1) continue; const [nx, ny, nz] = NRM[f], q = ny ? [[-W, ny, D * ny], [W, ny, D * ny], [W, ny, -D * ny], [-W, ny, -D * ny]] : nz ? [[-W * nz, -1, D * nz], [W * nz, -1, D * nz], [W * nz, 1, D * nz], [-W * nz, 1, D * nz]] : [[W * nx, -1, D * nx], [W * nx, -1, -D * nx], [W * nx, 1, -D * nx], [W * nx, 1, D * nx]]; const u = f === 4 ? top : col;
      for (const i of [0, 1, 2, 0, 2, 3]) { const v = q[i], e = ny > 0 ? hi : ny < 0 ? lo * .86 : v[1] < 0 ? lo : hi; P.p.push(X + v[0], Y + (v[1] + 1) * h / 2, Z + v[2]); P.n.push(nx, ny, nz); P.c.push(u[0] * e, u[1] * e, u[2] * e); } }
    return this; }
  add(geo, c, x, y, z, o = {}) { const [X, Z] = this.xz(x, z), e = o.r || [0, 0, 0], q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), this.k * PI / 2).multiply(new T.Quaternion().setFromEuler(new T.Euler(...e))), E = new T.Euler().setFromQuaternion(q); this.L[o.l || 's'].add(geo, c, [X, this.oy + y, Z], { j: 0, ...o, r: [E.x, E.y, E.z] }); return this; }
  cyl(c, x, y, z, r0, r1, h, o = {}) { const m = max(r0, r1); return this.add(G.cyl(r1 / m, r0 / m, o.n || 12), c, x, y + h / 2, z, { ...o, s: [m, h, m] }); }
  ball(c, x, y, z, s, o = {}) { return this.add(G.ball(o.d ?? 1), c, x, y, z, { ...o, s }); }
  bar(c, a, b, r, o = {}) { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); return this.add(G.cyl(1, 1, o.n || 6), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { ...o, s: [r, l, r], r: [e.x, e.y, e.z] }); }
  // a flat piece from its corners, seen from both sides
  face(c, pts, o = {}) { const P = this.L[o.l || 's'], k = tc(c), Q = pts.map(([x, y, z]) => { const [X, Z] = this.xz(x, z); return new T.Vector3(X, y + this.oy, Z); }), n = Q[1].clone().sub(Q[0]).cross(Q[2].clone().sub(Q[0])).normalize(); for (const s of o.one ? [1] : [1, -1]) for (let i = 1; i < Q.length - 1; i++) for (const v of s > 0 ? [Q[0], Q[i], Q[i + 1]] : [Q[0], Q[i + 1], Q[i]]) { const e = s * n.y < -.2 ? o.e || .8 : 1; P.p.push(v.x, v.y, v.z); P.n.push(n.x * s, n.y * s, n.z * s); P.c.push(k[0] * e, k[1] * e, k[2] * e); } return this; }
  // four corners with their own light: soft shade running into a corner. o.to is the side it is seen from
  quad(c, pts, k, o = {}) { const P = this.L[o.l || 's'], q = tc(c), Q = pts.map(([x, y, z]) => { const [X, Z] = this.xz(x, z); return new T.Vector3(X, y + this.oy, Z); }), n = Q[1].clone().sub(Q[0]).cross(Q[2].clone().sub(Q[0])).normalize(); if (o.to) { const [a, b] = this.xz(o.to[0], o.to[2]); if ((a - this.ox) * n.x + o.to[1] * n.y + (b - this.oz) * n.z < 0) { Q.reverse(); k = [...k].reverse(); n.negate(); } } for (const i of [0, 1, 2, 0, 2, 3]) { const v = Q[i], e = k[i]; P.p.push(v.x, v.y, v.z); P.n.push(n.x, n.y, n.z); P.c.push(q[0] * e, q[1] * e, q[2] * e); } return this; }
  // shade on a floor of colour c, darkest along one side: b back, f front, l left, r right
  ao(c, x0, x1, z0, z1, y, side, k = .7) { return this.quad(c, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { b: [1, 1, k, k], f: [k, k, 1, 1], l: [k, 1, 1, k], r: [1, k, k, 1] }[side]); }
  // the same all round the foot of a column
  foot(c, x, z, w, d, y, r = .3, k = .68) { const a = w / 2, b = d / 2; for (const [A, B] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) this.quad(c, [[x + A[0] * (a + r), y, z + A[1] * (b + r)], [x + B[0] * (a + r), y, z + B[1] * (b + r)], [x + B[0] * a, y, z + B[1] * b], [x + A[0] * a, y, z + A[1] * b]], [1, 1, k, k]); return this; }
  // a lit ceiling seen from below: brighter round its lamps
  ceil(c, x0, x1, z0, z1, y, lamps, o = {}) { const nx = o.nx || 3, nz = o.nz || 3, e = (x, z) => { let d = 9; for (const [a, b, w, h] of lamps) d = min(d, hypot(max(0, abs(x - a) - (w || .1)), max(0, abs(z - b) - (h || .1)))); const f = min(x - x0, x1 - x, z - z0, z1 - z); return (o.lo ?? .84) + ((o.hi ?? 1.12) - (o.lo ?? .84)) * Math.exp(-d * d * (o.k ?? 1.1)) - (f < .01 ? .07 : 0); }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, p = z0 + (z1 - z0) * j / nz, q = z0 + (z1 - z0) * (j + 1) / nz; this.quad(c, [[a, y, p], [b, y, p], [b, y, q], [a, y, q]], [e(a, p), e(b, p), e(b, q), e(a, q)], { l: 'g' }); } return this; }
  // a sloping slab: four top corners and a thickness
  slab(c, pts, t, under) { const lo = pts.map(([x, y, z]) => [x, y - t, z]); this.face(c, pts, { one: 1 }).face(under || c, [...lo].reverse(), { one: 1, e: under ? 1.08 : .8 }); for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; this.face(c, [pts[i], lo[i], lo[j], pts[j]]); } return this; }
  // walls and floors in this place's own directions
  solid(x0, x1, z0, z1, y0 = 0, y1 = 13, o) { const [a, b] = this.xz(x0, z0), [c, d] = this.xz(x1, z1); solid(a, c, b, d, this.oy + y0, this.oy + y1, o); return this; }
  deck(x0, x1, z0, z1, y) { const [a, b] = this.xz(x0, z0), [c, d] = this.xz(x1, z1); deck(a, c, b, d, this.oy + y); return this; }
  post(x, z, r, h) { const [a, b] = this.xz(x, z); post(a, b, r, this.oy + (h || 3)); return this; }
  seat(x, z, yaw, h) { const [a, b] = this.xz(x, z); seat(a, b, yaw + this.k * PI / 2, this.oy + h); return this; }
  // a picture from the sheet, flat on a wall that faces front (ry turns it). draw(g, w, h) paints it once
  pic(key, x, y, z, w, h, draw, o = {}) { const q = o.px || 90, c = cell(key, ceil(w * q), ceil(h * q), draw), [X, Z] = this.xz(x, z), a = this.k * PI / 2 + (o.ry || 0), C = cos(a), S = sin(a), t = o.tilt || 0; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const f = v * h / 2 * sin(t); this.S.p.push(X + u * w / 2 * C - f * S, this.oy + y + v * h / 2 * cos(t), Z - u * w / 2 * S - f * C); this.S.n.push(S, 0, C); this.S.uv.push((c.x + (u + 1) / 2 * c.w) / SW, 1 - (c.y + (1 - v) / 2 * c.h) / SH); } return this; }
  sign(t, x, y, z, w, h, o = {}) { const bg = o.bg || '#fffaf0', fg = o.fg || '#3a3a36'; return this.pic(o.key || `t${t}${bg}${fg}${w.toFixed(1)}`, x, y, z, w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(-2, -2, W + 4, H + 4); words(g, t, W / 2, H * .53, W * .9, H * (o.f || .66), fg); }, o); }
  build(root) { const out = []; for (const [k, mat] of [['s', MAT.solid], ['d', MAT.solid], ['g', MAT.glow], ['f', MAT.leaf], ['w', MAT.flag]]) { const p = this.L[k]; if (!p.p.length) continue; const m = p.mesh(mat, k === 's' || k === 'd' && !this.dim); m.name = this.name + ' ' + k; m.matrixAutoUpdate = false; m.userData.far = k === 'd' ? this.far : k === 'g' ? this.far * 1.6 : 0; root.add(m); out.push(m); }
    if (this.S.p.length) { tex ||= (() => { const t = new T.CanvasTexture(sheet); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })(); signMat ||= soft({ sign: 1, see: 1, bvss: 2 }, { vertexColors: false, map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.S.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.S.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.S.uv, 2)); g.computeBoundingSphere(); const m = new T.Mesh(g, signMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.far = this.far * 2; root.add(m); out.push(m); } return out; }
}
export const refreshSheet = () => { if (tex) tex.needsUpdate = true; }; // after a room has added its own signs
export const sheetInfo = () => ({ y: sy + sr, of: SH, canvas: sheet });

/* ---------- plants that share one shape ---------- */
export class Planting {
  constructor(shapes) { this.shapes = shapes; this.bank = {}; this.crowns = []; }
  put(kind, x, z, s = 1, r = x * 7.3 + z * 3.1, y = 0) { const c = `${floor(x / 34)},${floor(z / 34)}`; ((this.bank[kind] ||= {})[c] ||= []).push([x, y, z, s, r]); return this; }
  build(root, tier) { const M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), out = []; for (const k in this.bank) { const p = this.shapes[k](), g = p.geometry(); g.computeBoundingBox(); const b = g.boundingBox, n = g.attributes.position.count, tall = b.max.y > 1.6, r = tall ? min(5.2, max(b.max.x - b.min.x, b.max.z - b.min.z) / 2) : 0, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = r; a[i * 2 + 1] = b.max.y; } g.setAttribute('aTall', new T.BufferAttribute(a, 2));
      for (const c in this.bank[k]) { const L = this.bank[k][c], m = new T.InstancedMesh(g, MAT.leaf, L.length); L.forEach((t, i) => m.setMatrixAt(i, M4.compose(new T.Vector3(t[0], t[1], t[2]), Q.setFromAxisAngle(UP, t[4]), new T.Vector3(t[3], t[3], t[3])))); m.castShadow = tall && tier !== 'low'; m.receiveShadow = true; m.computeBoundingSphere(); m.name = k; m.userData.back = c === '0,-1' || c === '0,-2'; m.userData.far = tall ? 0 : 42; /* back: wholly behind the four-storey blocks when seen from the front */ m.matrixAutoUpdate = false; root.add(m); out.push(m); } } return out; }
}
// soft shade under walls and trees, painted once for the whole campus: 140 x 140 metres
export function shadePicture(trees, walls, touch = []) {
  const n = 1024, k = n / 140, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }), X = v => (v + 70) * k; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter';
  for (const b of walls) for (let i = 0; i < 6; i++) { const e = (i - 2) * .28; g.fillStyle = `rgb(${floor(255 * clamp(b[4] ?? .6) / 6)},0,0)`; g.fillRect(X(b[0] - e), X(b[2] - e), (b[1] - b[0] + 2 * e) * k, (b[3] - b[2] + 2 * e) * k); } // soft edges in six steps
  for (const [a, b, p, q, s] of touch) for (let i = 0; i < 5; i++) { const e = i * .13; g.fillStyle = `rgb(0,0,${floor(255 * (s ?? .8) / 5)})`; g.fillRect(X(a - e), X(p - e), (b - a + 2 * e) * k, (q - p + 2 * e) * k); } // where walls, columns and tables meet the floor
  g.globalCompositeOperation = 'lighten'; for (const [x, z, r] of trees) { const q = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), r * k); q.addColorStop(0, 'rgb(0,235,0)'); q.addColorStop(.7, 'rgb(0,200,0)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(X(x), X(z), r * k, 0, 7); g.fill(); }
  const t = new T.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t;
}
