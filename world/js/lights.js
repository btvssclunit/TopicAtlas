// Singapore after dark. Real lamp posts for each kind of way, light that falls on ground, walls, trees and people,
// HDB corridors and void decks, homes that light up and go dark at their own times, far towns, and light on water.
// How it works: every fixed light is painted once into one map of the island ("the field": warm, cool, order of switching on, height).
// All existing materials read that map, so lit ground, faces and walls cost no draw call and no point light is used at all.
// Heights, brackets, siting and 3,000 K / 4,000 K follow LTA's Public Street Lighting System Guidelines (June 2025); see docs/20261226_新加坡灯光_研究.md
import { T, U, GLSL, MAT, WORLD, Paint, G, clamp, smooth, lerp } from './core.js?v=12262237';
import { PATHS, SPOT, FLAT, WALKS, SPAWN, groundAt, pathAt, deckAt, STOPS, ZEBRA, laneAt, roadAt } from './world.js?v=12262237'; 
import { circles, boxes, drums, lamps as lanterns } from './props.js?v=12262237';
import { DOORS } from './singapore.js?v=12262237';
import { SITES, FH, VD } from './estate.js?v=12262237';

const { sin, cos, PI, hypot, atan2, abs, max, min, round, floor } = Math;
const hash = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };

// Flats are read from SITES in estate.js, so a new block there is lit here without any change.
const FLATS = { slab60: { w: 26, d: 8.4, F: 9, vd: .3, bay: 3.25 }, slab80: { w: 22, d: 9, F: 10, seg: 4, core: o => [o.w / 2 - 6.2, 1.72] }, lift00: { w: 21, d: 9, F: 14, seg: 5, core: o => [o.w / 2 - 5.2, 2.02] }, point: { w: 13, d: 12, F: 16, core: () => [0, -.2] }, pitch90: { w: 21, d: 9.5, F: 10, core: () => [0, -3.6] } };
const homes = () => SITES.filter(s => FLATS[s.type]).map(s => { const o = { vd: VD, bay: 3.1, cor: 1.45, ...FLATS[s.type], ...s.o }, ry = s.ry || 0, c = cos(ry), n = sin(ry); return { ...o, type: s.type, ry, y: (s.y ?? groundAt(s.x, s.z) - .03), out: (X, Z) => [s.x + X * c + Z * n, s.z - X * n + Z * c], x: s.x, z: s.z }; });
// Lit places without a post: [x, z, half width, half depth, turn, warm, cool, lamp height above ground, order 0..1]
export const AREAS = [
  [-81.25, -4.6, 5.6, 2.6, .327, .75, 0, 2.9, .3], [-71.5, -16.3, 2.6, 6.8, 0, .75, 0, 2.9, .32], [8.9, 23.15, 4.2, 2.6, -.796, .75, 0, 2.9, .5], // covered linkways, 3,000 K
  ...STOPS.map(q => [q.x, q.z, 4.2, 2.4, q.ry, .95, .1, 2.8, .55]),                                  // bus shelters, 3,000 K, 30 lux
  [36, 13.4, 6.2, 4, 0, .3, .95, 3.4, .5], [64.6, 17.2, 4.6, 6, 0, .35, .85, 3.9, .52],              // market stalls and coffee shop: white tubes, warm signs
  [55.8, 30.6, 5.6, 3, 0, .8, .1, 3, .54], [-83, 73.2, 5, 3, 0, .55, .35, 3.4, .12],                  // club porch, gym front
  [-15.2, -9.8, 4.6, 3, 0, .3, .6, 3.6, .42], [-26, -11.6, 5.6, 1.8, 0, .15, .55, 2.7, .4], [-7.4, -11.6, 4.6, 1.8, 0, .15, .55, 2.7, .44], [-37.2, -9.2, 4.8, 4.8, 0, .2, .75, 3.4, .38], // school porch, walkways, canteen
  [-95.9, 8.8, 3.6, 2.8, 0, .85, 0, 2.7, .2],                                                        // tiled shelter
  [66, -17, 8, 3.4, 0, .85, 0, 9, .6], [133.2, 24, 2.6, 13, 0, .9, 0, 4.4, .66],                      // white house front, shophouses on the quay
  [33, 6.4, 8, 5, 0, .35, .5, 9.6, .5], [119, 12.4, 5, 3, 0, .5, .2, 5, .7], [66, 1.8, 6, 3, 0, .7, 0, 4, .6]
];

/* ---------- posts ---------- */
// height, reach of the arm, spread along and across the way, warm, cool. A person here is about 1.7 high, so one unit is one metre.
export const KIND = {
  road: { h: 8.5, arm: 1.9, along: 2.0, across: 1.25, w: .34, c: .62 },   // main road: tapered steel column, F bracket, 5 degree tilt, white
  path: { h: 4.6, arm: .8, along: 1.95, across: 1.5, w: 1, c: .06 },     // footpath: 3,000 K
  park: { h: 3.7, arm: 0, along: 2.2, across: 2.2, w: .92, c: 0 }        // park: one round lamp on a grey post, warm for wildlife
};
export const POSTS = []; // { x, z, y, ry, kind, on, hx, hy, hz }: ry points the arm at the way
const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); return hypot(x - a - u * t, z - b - v * t); };
function clear(x, z, o = {}) {
  if (groundAt(x, z) < .85 || deckAt(x, z) > 0 || hypot(x - SPAWN[0], z - SPAWN[1]) < 3 || roadAt(x, z) < .45) return false;
  for (const [a, b] of Object.values(SPOT)) { if (hypot(x - a, z - b) < 5.6) return false; const f = z - b - 2.6; if (f > 0 && f < 10 && (abs(x - a - 3.9) < 1 + f * .22 || abs(x - a) < 1.6)) return false; } // never between a reader and a topic board, nor in front of the place itself
  for (const [a, b] of Object.values(DOORS)) if (hypot(x - a, z - b) < 5) return false;
  for (const S of WALKS) for (const q of S.w) if (seg(x, z, q[0], q[1], q[2], q[3]) < q[4] + 1.1) return false; // ramps, stairs and bridge decks
  for (const c of circles) if (hypot(x - c[0], z - c[1]) < c[2] + .75) return false;
  for (const b of boxes) if (x > b[0] - 1.1 && x < b[1] + 1.1 && z > b[2] - 1.1 && z < b[3] + 1.1) return false;
  for (const d of drums) if (hypot(x - d.x, z - d.z) < 2.4) return false;
  for (const q of FLAT) if (q[4] !== 'pave' && q[4] !== 'green' && q[4] !== 'lawn' && abs(x - q[0]) < q[2] + .4 && abs(z - q[1]) < q[3] + .4) return false; // rubber floors, track and drive stay empty
  return POSTS.every(p => hypot(p.x - x, p.z - z) > (o.gap || 7));
}
function add(x, z, kind, dx, dz, on) { const k = KIND[kind], ry = atan2(-dz, dx), y = groundAt(x, z); POSTS.push({ x, z, y, ry, kind, on, hx: x + dx * k.arm, hy: y + k.h, hz: z + dz * k.arm }); circles.push([x, z, .16]); }
// Call once after the buildings are up and before trees are planted. Returns a function to call after the trees: until then each lamp keeps a wide circle free, so no lamp ends up inside a crown.
const ROADLAMPS = [.06, .16, .27, .36, .46, .6, .72, .83, .92].map(k => { const p = laneAt(k), [x, z] = p.at(p.w + 1.15); return [x, z, -p.u[1], p.u[0]]; }); // tall white lamps on the kerb, arms over the road
export function plantLamps() {
  if (POSTS.length) return () => {}; const n0 = circles.length;
  const total = 520; let run = 0, next = 6;
  for (const [x, z, dx, dz] of ROADLAMPS) if (clear(x, z, { gap: 5 })) add(x, z, 'road', dx, dz, .5);
  PATHS.forEach((L, li) => { next = run + (li ? 9 : 6); for (let i = 1; i < L.length; i++) {
    const [a, b] = L[i - 1], [c, d] = L[i], l = hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l;
    while (next < run + l) { const s0 = next - run; next += 15; if (b + v * s0 < -33) continue; let done = false; // single side, against the edge of the way, about 15 m apart
      for (let k = 0; k < 11 && !done; k++) { const s = s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.1; if (s < 0 || s > l) continue;
        for (const e of [1, -1]) { const off = 2.5, x = a + u * s - v * e * off, z = b + v * s + u * e * off, pd = pathAt(x, z); if (z < -33 || pd < 2.15 || !clear(x, z)) continue; add(x, z, x < -38 && z > 24 ? 'park' : 'path', v * e, -u * e, clamp((run + s) / total) * .8 + .05); done = true; break; } } }
    run += l; } });
  // a lamp near every topic place that is still in the dark, and by the two playgrounds and the fitness corner
  const near = [...Object.values(SPOT).map(([x, z]) => [x, z + 4.6, 7.5]), [-91, -10, 9], [-63, 60, 8], [-86.5, 43.4, 8], [-20, 14, 9], [-30, 3, 9], [72, 10, 9]];
  for (const [x, z, r] of near) { if (z < -30 || POSTS.some(p => hypot(p.hx - x, p.hz - z) < r)) continue; let done = false;
    for (let q = 3.6; q < 9 && !done; q += .6) for (let k = 0; k < 18; k++) { const an = k * .349 + q, X = x + cos(an) * q, Z = z + sin(an) * q, pd = pathAt(X, Z); if (pd < 2.2 || Z < -31 || !clear(X, Z, { gap: 6 })) continue; const l = hypot(x - X, z - Z); add(X, Z, X < -38 && Z > 24 ? 'park' : 'path', (x - X) / l, (z - Z) / l, .3 + hash(X, Z) * .4); done = true; break; } }
  POSTS.forEach((o, i) => { circles[n0 + i][2] = 2.2; }); const mine = circles.slice(n0, n0 + POSTS.length); return () => mine.forEach(c => { c[2] = .16; });
}
function postMeshes() {
  const p = new Paint(), g = new Paint(), on = [], steel = '#a9b0b1', dark = '#6f787a', plain = { j: .01, grad: [.94, 1.04] }; let from = 0; const mark = v => { while (from < g.p.length / 3) { on.push(v); from++; } };
  const box = new T.BoxGeometry(1, 1, 1).toNonIndexed(), oct = G.cyl(.62, 1, 8), tube = G.cyl(1, 1, 5), UP = new T.Vector3(0, 1, 0), v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  const bar = (c, a, b, r) => { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(); e.setFromQuaternion(q.setFromUnitVectors(UP, v.normalize())); p.add(tube, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], { ...plain, s: [r, l, r], r: [e.x, e.y, e.z] }); };
  for (const o of POSTS) { const { x, y, z, ry, kind } = o, K = KIND[kind], dx = cos(ry), dz = -sin(ry), at = (a, h, s = 0) => [x + dx * a - dz * s, y + h, z + dz * a + dx * s], put = (P, c, a, h, w, t, d, tilt = 0) => P.add(box, c, at(a, h), { ...plain, s: [w, t, d], r: [0, ry, tilt] });
    if (kind === 'road') { // octagonal tapered column, base plate, door, F bracket, flat LED head
      p.add(oct, steel, [x, y + K.h / 2 - .1, z], { ...plain, s: [.17, K.h, .17] }); p.add(box, dark, [x, y + .03, z], { ...plain, s: [.5, .1, .5], r: [0, ry, 0] }); put(p, dark, -.13, .85, .06, .55, .16);
      bar(steel, at(0, K.h - .12), at(K.arm - .1, K.h + .12), .055); bar(steel, at(0, K.h - .75), at(K.arm * .55, K.h + .02), .04); bar(steel, at(0, K.h - .3), at(0, K.h + .12), .06);
      put(p, '#c9cfcf', K.arm + .15, K.h + .16, .95, .1, .34, .087); put(g, '#fff6e6', K.arm + .18, K.h + .09, .72, .05, .26, .087);
    } else if (kind === 'path') { p.add(oct, steel, [x, y + K.h / 2 - .1, z], { ...plain, s: [.1, K.h, .1] }); p.add(box, dark, [x, y + .02, z], { ...plain, s: [.32, .08, .32], r: [0, ry, 0] }); put(p, dark, -.08, .7, .04, .4, .1);
      bar(steel, at(0, K.h - .16), at(K.arm - .15, K.h + .03), .035); put(p, '#c9cfcf', K.arm, K.h + .07, .62, .08, .26, .06); put(g, '#ffe3ae', K.arm + .02, K.h + .01, .48, .05, .2, .06);
    } else { p.add(oct, '#8f9896', [x, y + K.h / 2 - .1, z], { ...plain, s: [.085, K.h, .085] }); p.add(tube, dark, [x, y + .05, z], { ...plain, s: [.17, .16, .17] }); p.add(G.ball(1), '#ffdfa4', [x, y + K.h + .1, z], { s: .001 }); g.add(G.ball(2), '#ffdba0', [x, y + K.h + .1, z], { s: .25, ...plain }); p.add(G.cyl(.35, 1, 10), '#7e8785', [x, y + K.h + .3, z], { ...plain, s: [.33, .12, .33] }); }
    mark(o.on); }
  return { p, g, on, mark, box };
}

/* ---------- the field ---------- */
const RES = 2, FW = WORLD.w * RES, FD = WORLD.d * RES, TOP = 24;
const L = { uLamp: { value: null }, uOn: { value: 0 }, uWet: { value: 0 }, uWin: { value: 0 }, uSunny: { value: new T.Color(1, 1, 1) }, uShady: { value: new T.Color(1, 1, 1) } };
// colour of the light on sunlit and shaded faces through the day: [day, sunlit, shaded]. Overcast is flat, cool and even.
const HOURS = [[0, [1.03, .98, .92], [1, 1, 1.02]], [.25, [1.03, 1.02, .99], [.98, 1, 1.02]], [.5, [1.04, .99, .90], [1, .99, .98]], [.57, [1.18, .90, .60], [.94, .80, .86]], [.64, [.98, .62, .50], [.58, .53, .74]], [.71, [.5, .46, .68], [.36, .38, .62]], [.92, [.5, .5, .7], [.36, .38, .62]], [1, [1.08, .93, .78], [.9, .9, .98]]], CLOUD = [[.71, .80, .97], [.92, .92, 1.0]];
const GREY = ['#7f929f', '#a9b8bf', '#c6d0d0'].map(h => new T.Color(h));
const LIT = `uniform vec3 uSunny, uShady; uniform sampler2D uLamp; uniform float uOn, uWet;
  vec4 lampRaw(vec2 p){ vec2 u = (p - vec2(${WORLD.x0}., ${WORLD.z0}.)) / vec2(${WORLD.w}., ${WORLD.d}.); vec2 e = step(vec2(0.), u) * step(u, vec2(1.)); return texture2D(uLamp, u) * (e.x * e.y); }
  vec3 lampTint(vec4 f){ return (vec3(1., .64, .29) * f.r + vec3(.86, .90, .80) * f.g) * smoothstep(f.b, f.b + .06, uOn * 1.08); }
  vec3 lampAt(vec3 w){ if (uOn <= 0.) return vec3(0.); vec4 f = lampRaw(w.xz); vec3 l = lampTint(f); l /= 1. + .32 * (l.r + l.g); return l * smoothstep(f.a * ${TOP}. + .35, f.a * ${TOP}. - .45, w.y); }`;
function field() {
  const d = new Float32Array(FW * FD * 4), best = new Float32Array(FW * FD);
  const splat = (x, z, rx, rz, ry, w, c, top, on, shape) => { const R = hypot(rx, rz), cs = cos(ry), sn = sin(ry);
    for (let j = max(0, floor((z - R - WORLD.z0) * RES)); j < min(FD, (z + R - WORLD.z0) * RES); j++) for (let i = max(0, floor((x - R - WORLD.x0) * RES)); i < min(FW, (x + R - WORLD.x0) * RES); i++) {
      const X = WORLD.x0 + (i + .5) / RES - x, Z = WORLD.z0 + (j + .5) / RES - z, a = (X * cs - Z * sn) / rx, b = (X * sn + Z * cs) / rz; const k = shape(a, b); if (k <= .002) continue; const n = j * FW + i, I = k * (w + c);
      d[n * 4] = 1 - (1 - d[n * 4]) * (1 - k * w); d[n * 4 + 1] = 1 - (1 - d[n * 4 + 1]) * (1 - k * c); if (I > best[n]) { best[n] = I; d[n * 4 + 2] = on; d[n * 4 + 3] = top; } } };
  const pool = (a, b) => { const r = a * a + b * b; return r >= 1 ? 0 : (1 - r) * (1 - r) * .92 + .08 * (1 - r); }, room = (a, b) => { const e = max(abs(a), abs(b)); return smooth(1, .62, e); };
  for (const o of POSTS) { const k = KIND[o.kind]; splat(o.hx, o.hz, k.h * k.across, k.h * k.along, o.ry, k.w, k.c, o.y + k.h + .3, o.on, pool); }
  for (const [x, z] of lanterns) if (z < -34) splat(x + .6, z, 6.4, 6.4, 0, .95, 0, groundAt(x, z) + 3.2, .55 + hash(x, z) * .3, pool); // red lanterns in the world region
  for (const [x, z, rx, rz, ry, w, c, h, on] of AREAS) splat(x, z, rx, rz, ry, w, c, max(groundAt(x, z), .9) + h, on, room);
  for (const b of homes()) { splat(b.x, b.z, b.w / 2 + 1.3, b.d / 2 + 1.9, b.ry, .14, .74, b.y + b.vd, .15, room); const [X, Z] = b.out(b.core?.(b)[0] ?? 0, b.d / 2 + 2.6); splat(X, Z, 3, 2.6, b.ry, .1, .62, b.y + 3.2, .1, room); }
  for (const id in SPOT) { const [x, z] = SPOT[id]; if (z > -34) splat(x, z + 1.6, 6, 5.4, 0, .26, 0, groundAt(x, z) + 5, .35 + hash(x, z) * .3, pool); else splat(x, z + 1.9, 8, 7, 0, .85, 0, groundAt(x, z) + 5, .5 + hash(x, z) * .3, pool); } // each topic place has its own soft light
  const px = new Uint8Array(FW * FD * 4); for (let i = 0; i < px.length; i += 4) { px[i] = min(255, d[i] * 255); px[i + 1] = min(255, d[i + 1] * 255); px[i + 2] = d[i + 2] * 255; px[i + 3] = clamp(d[i + 3] / TOP) * 255; }
  // carry order and height a little past each pool, so its edge does not pick up zeros
  for (let r = 0; r < 2; r++) { const s = px.slice(); for (let j = 1; j < FD - 1; j++) for (let i = 1; i < FW - 1; i++) { const n = (j * FW + i) * 4; if (s[n + 3]) continue; for (const m of [n - 4, n + 4, n - FW * 4, n + FW * 4]) if (s[m + 3]) { px[n + 2] = s[m + 2]; px[n + 3] = s[m + 3]; break; } } }
  const t = new T.DataTexture(px, FW, FD); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; L.uLamp.value = t;
}

/* ---------- teach the existing materials to read the field ---------- */
const seen = new WeakSet(), ANCHOR = 'outgoingLight = lookTone(outgoingLight);';
function teach(m) {
  if (!m || seen.has(m)) return; seen.add(m); if (m.isShaderMaterial || !m.onBeforeCompile || !(m.isMeshToonMaterial || m.isMeshLambertMaterial || m === MAT.glow || m === MAT.cityGlow)) return;
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), glow = m === MAT.glow || m === MAT.cityGlow, kind = key ? key() : ''; if (!kind || kind.includes('disc')) return; // only this game's own patched materials
  const board = kind.includes('board') || kind.includes('"sign"'), face = kind.includes('face');
  m.customProgramCacheKey = () => kind + '|lamps'; m.onBeforeCompile = (s, r) => { before(s, r); if (!s.fragmentShader.includes('varying vec3 vWp')) return; Object.assign(s.uniforms, L);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${LIT}\n${glow ? 'uniform float uWin; varying vec2 vLit;' : ''}\nvoid main() {`);
    const at = s.fragmentShader.includes(ANCHOR) ? ANCHOR : '#include <opaque_fragment>';
    s.fragmentShader = s.fragmentShader.replace('vec3 formed_ = diffuseColor.rgb * light_', 'light_ *= mix(uShady, uSunny, max(mid_ * .55, high_)); vec3 formed_ = diffuseColor.rgb * light_').replace('outgoingLight, uNight * .85);', 'outgoingLight, smoothstep(0., .9, uNight));'); // golden hour and true night on every painted face
    if (glow) { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 aLit; varying vec2 vLit;\nvoid main() { vLit = aLit;');
      // 1 home window: on and off by its own clock. 3 school glass: dark after hours
      s.fragmentShader = s.fragmentShader.replace(at, `if (vLit.y > .5) { float h_ = vLit.x, q_ = fract(h_ * 7.13 + uTime / (80. + 90. * fract(h_ * 31.7))), on_ = vLit.y > 2.5 ? .12 : smoothstep(uWin, uWin - .02, q_);
          vec3 w_ = h_ < .22 ? vec3(.92, .97, 1.) : h_ < .3 ? vec3(.62, .80, 1.) : vec3(1., .80, .50); outgoingLight = mix(outgoingLight, mix(vec3(.045, .06, .105), w_ * .95, on_), uNight * .96); }\n${at}`);
    } else s.fragmentShader = s.fragmentShader.replace(at, `{ vec3 l_ = lampAt(vWp);
        ${face ? '' : 'l_ *= .74 + .26 * clamp(dot(normalize(normal), viewMatrix[1].xyz), -.6, 1.);'}
        l_ += vec3(1., .86, .70) * uNight * .15 * smoothstep(4.2, .6, length(vWp - uFocus - vec3(0., 1., 0.))); // so the student and whoever they talk to are always clear
        ${board ? 'l_ += vec3(.40) * uNight;' : ''}
        ${kind.includes('ground') ? `if (uWet * uOn > 0.) { vec2 v_ = normalize(vWp.xz - uEye.xz + .001); float g_ = fract(sin(dot(floor(vWp.xz * 5.), vec2(12.99, 78.23))) * 437.58); vec3 r_ = vec3(0.); for (int i = 1; i < 4; i++) r_ += lampTint(lampRaw(vWp.xz + v_ * float(i) * 2.2)); outgoingLight += r_ * r_ * uWet * .10 * (.6 + .4 * g_); }` : ''}
        outgoingLight += diffuseColor.rgb * l_ * .78; }\n${at}`); };
  m.needsUpdate = true;
}
function teachPainted(o) { // meadow and water are written by hand in world.js
  const m = o.material; if (seen.has(m)) return; seen.add(m); if (m.fragmentShader?.includes('mix(1., .38, uNight), k')) { m.fragmentShader = m.fragmentShader.replace('mix(1., .38, uNight), k', 'mix(vec3(1.), vec3(.05, .06, .10), uNight), k'); m.needsUpdate = true; } if (!m.fragmentShader?.includes('inkwash')) return; let f = m.fragmentShader;
  if (f.includes('vec3 c = vC;')) f = f.replace(/(c = mix\(c, c \* vec3\([^)]*\), uNight \* [.\d]+\);)/, '$1 c += vC * lampAt(vWp) * .5;');
  else if (f.includes('dep')) f = f.replace(/(c = mix\(c, c \* vec3\([^)]*\), uNight \* [.\d]+\);)/, `$1
        if (uOn > 0.) { vec2 v_ = normalize(p - uEye.xz + .001), s_ = vec2(-v_.y, v_.x) * (n2(vec2(dot(p, v_) * 1.7 - uTime * .5, dot(p, vec2(-v_.y, v_.x)) * .7)) - .5) * 1.5; vec3 r_ = vec3(0.); // each lamp on the bank draws a broken streak towards the eye
          for (int i = 0; i < 6; i++) { vec3 k_ = lampTint(lampRaw(p + s_ + v_ * (1. + float(i) * 2.4))); r_ += k_ * k_ * (1. - float(i) * .11); }
          c += r_ * .20 * smoothstep(3., 14., length(p - uEye.xz)) * (.35 + .65 * smoothstep(.3, .8, n2(vec2(dot(p, v_) * 2.2 - uTime * .6, dot(p, vec2(-v_.y, v_.x)) * 1.1)))) + lampAt(vWp) * .05; }`);
  else return;
  m.fragmentShader = f.replace('void main()', `${LIT}\nvoid main()`); Object.assign(m.uniforms, L); m.needsUpdate = true;
}
function markWindows(mesh) { // finds every painted window box inside a glowing mesh and gives it its own number
  const a = mesh.geometry.attributes.position; if (!a || mesh.geometry.attributes.aLit) return 0; const n = a.count, out = new Float32Array(n * 2), P = a.array, campus = !!mesh.userData.campus; let made = 0;
  if (n % 6 === 0) for (let i = 0; i + 6 <= n; i += 6) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = i * 3; k < (i + 6) * 3; k++) { const c = k % 3; if (P[k] < lo[c]) lo[c] = P[k]; if (P[k] > hi[c]) hi[c] = P[k]; } const w = hypot(hi[0] - lo[0], hi[2] - lo[2]), h = hi[1] - lo[1]; if (h > 1 && h < 1.5 && w > .6 && w < 3.2 && min(hi[0] - lo[0], hi[2] - lo[2]) < .02 && lo[1] > 1.7) { made++; const r = hash(lo[0] * 1.7 + lo[2], lo[1] * 3.1 + mesh.id * .37); for (let k = 0; k < 6; k++) { out[(i + k) * 2] = r; out[(i + k) * 2 + 1] = 1; } } }
  for (let i = 0; i + 36 <= n;) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = i * 3; k < (i + 36) * 3; k++) { const c = k % 3; if (P[k] < lo[c]) lo[c] = P[k]; if (P[k] > hi[c]) hi[c] = P[k]; }
    let ok = true; for (let k = i * 3; k < (i + 36) * 3 && ok; k++) { const c = k % 3; if (P[k] - lo[c] > 2e-3 && hi[c] - P[k] > 2e-3) ok = false; } if (!ok) { i += 3; continue; }
    const w = max(hi[0] - lo[0], hi[2] - lo[2]), t = min(hi[0] - lo[0], hi[2] - lo[2]), h = hi[1] - lo[1]; let kind = 0; if (t < .12 && h > .45 && h < 1.7) kind = campus && w > 1.1 ? 3 : w > .4 && w < 1.4 && lo[1] > 1.7 ? 1 : 0;
    if (kind) { made++; const r = hash(lo[0] * 1.7 + lo[2], lo[1] * 3.1 + mesh.id * .37); for (let k = 0; k < 36; k++) { out[(i + k) * 2] = r; out[(i + k) * 2 + 1] = kind; } } i += 36; }
  mesh.geometry.setAttribute('aLit', new T.BufferAttribute(out, 2)); return made;
}

/* ---------- everything together ---------- */
export function initLights({ scene, cam, tier = 'high', calm = false, sky, sun, hemi }) {
  plantLamps()(); field(); const root = new T.Group(); root.name = 'lights'; scene.add(root); const low = tier === 'low', hi = tier === 'high';
  const uni = { uTime: U.time, uBend: U.bend, uFocus: U.focus, uEye: U.eye, uWind: U.wind, uAir: U.air, uNight: U.night, uCity: U.city, ...L, fogColor: { value: new T.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
  const FOG = 'uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vF; float haze(){ return smoothstep(fogNear, fogFar, vF); }';
  const shader = (o, extra) => new T.ShaderMaterial({ fog: true, uniforms: uni, ...extra, vertexShader: `${GLSL.uni} uniform float uNight, uOn, uWin; varying float vF; ${o[0]}`, fragmentShader: `uniform float uTime, uNight, uOn, uWin; ${FOG} ${o[1]}` });

  /* posts, and every lamp, tube and beacon that shines by itself */
  const { p, g, on, mark, box } = postMeshes(), glowBox = (c, x, y, z, w, h, d, v, ry = 0) => { g.add(box, c, [x, y, z], { s: [w, h, d], r: [0, ry, 0], j: 0, grad: [1, 1] }); mark(v); };
  const sheet = [], dot = (x, y, z, s, c, v, m = 0) => sheet.push([x, y, z, v, s, s, m, 0, ...c]), wall = (x, y, z, w, h, c, v, ry = 0) => sheet.unshift([x, y, z, v, w, h, 1, ry, ...c]);
  const WARM = [1, .60, .26], COOL = [.80, .90, .86], AMBER = [1, .55, .12];
  const F = [], face = (x, y, z, w, h, ry, cw, ch, k) => F.push([x, y, z, ry, w, h, cw, ch, k, hash(x + ry, z + y)]), one = (b, X, y, Z, w, h, t) => { const [x, z] = b.out(X, Z); face(x, b.y + y + h / 2, z, w, h, b.ry + t, 9, 9, .74); }; // cw, ch: size of one window cell
  for (const b of homes()) { const n = max(1, round(b.w / b.bay)), W = b.w / n, zf = b.d / 2, zw = zf - b.cor, zb = -b.d / 2, core = b.core?.(b), run = b.type !== 'point' && b.type !== 'pitch90';
    for (let k = 0; k < b.F; k++) { const y = b.vd + k * FH, v = .05 + (b.F - k) / b.F * .3; // corridor lamps: one floor after another, one fitting to each home
      if (run) for (let i = 0; i < n; i++) { const X = -b.w / 2 + (i + .5) * W; if (b.seg && i % b.seg === b.seg - 1) one(b, X, y + .95, zf + .315, W * .58, 1.3, 0);
        else { one(b, X + W * .2, y + 1.05, zw + .06, W * .38, 1.1, 0); if (!core || abs(X - core[0]) > 2.4) { const [x, z] = b.out(X, zf - .72), [u, w] = b.out(X, zw + .1); glowBox('#fff8ea', x, b.y + y + FH - .24, z, 1.1, .06, .13, v + hash(i, k) * .05, b.ry); wall(u, b.y + y + 1.3, w, W * 1.12, 2.3, [.12, .115, .09], v + .02, b.ry); } }
        one(b, X, y + .9, zb - .052, W * .58, 1.26, PI); }
      else if (b.type === 'point') { for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const e of [-1, 1]) { const A = b.w * .46, B = b.d * .46, x = sx * b.w * .27, z = sz * b.d * .27; one(b, x + e * A * .25, y + .98, z + sz * (B / 2 + .06), A * .36, 1.3, sz > 0 ? 0 : PI); one(b, x + sx * (A / 2 + .06), y + .98, z + e * B * .25, B * .36, 1.3, sx * PI / 2); } }
      else { const l = b.w / 3; for (let i = 0; i < 3; i++) { const X = -b.w / 2 + (i + .5) * l, D = (b.d - 1.4) / 2, z = i === 1 ? -.7 : .1; if (i === 1) { one(b, X, y + 1, z + D + .06, 1.5, 1.1, 0); const [x, w] = b.out(X, z + D + .6), [u, q] = b.out(X, z + D + .1); glowBox('#fff8ea', x, b.y + y + FH - .24, w, 1, .06, .13, v, b.ry); wall(u, b.y + y + 1.3, q, l * .96, 2.3, [.12, .115, .09], v, b.ry); } else { one(b, X - l * .22, y + 1, z + D + .77, l * .33, 1.25, 0); one(b, X + l * .26, y + 1, z + D + .06, l * .3, 1.25, 0); } for (const e of [-1, 1]) one(b, X + e * l * .24, y + 1, z - D - .07, l * .3, 1.25, PI); } }
      if (core && run) { const [x, z] = b.out(core[0], zf + core[1]); glowBox('#eaf2ea', x, b.y + y + 1.65, z, 1.2, .5, .05, v, b.ry); } } // lit stair and lift tower
    const m = max(2, round(b.w / 3)); if (b.vd > 2) for (let i = 0; i < m; i++) for (const e of [-1, 1]) { const [x, z] = b.out(-b.w / 2 + (i + .5) * b.w / m, e * b.d * .22); glowBox('#f6fbf2', x, b.y + b.vd - .09, z, 1.2, .08, .15, .12 + i * .012, b.ry); } // void deck tubes
    if (core) { const [x, z] = b.out(core[0], zf + core[1] + .06), top = b.vd + b.F * FH; wall(x, b.y + 1.9, z, 3.6, 2.8, [.10, .105, .09], .1, b.ry); wall(x, b.y + top - .4, z + .02, 4.4, 3, [.15, .15, .12], .12, b.ry); } } // lift lobby, and the block number high on the wall
  for (const o of POSTS) { const w = o.kind === 'road'; dot(o.hx, o.hy + (o.kind === 'park' ? .1 : 0), o.hz, w ? 3.6 : 2.9, w ? COOL.map(v => v * .8) : WARM, o.on); }
  for (const q of ZEBRA) q.posts.forEach(([x, z], i) => dot(x, groundAt(x, z) + 2.72, z, 2.2, AMBER, i ? 2 : 2.5)); // zebra crossing beacons flash in turn
  for (const q of STOPS) glowBox('#fff1d2', q.x, groundAt(q.x, q.z) + 2.66, q.z, 4.2, .05, .14, .5, q.ry); // tube under each bus shelter roof
  for (const [x, z, h, c] of [[93.5, -21, 11, 0], [91, -26, 8, 1], [103.5, -18, 9, 0], [103, -24, 13, 1], [108, -21, 8, 0], [76.5, -26, 10, 1]]) { const y = groundAt(x, z), q = c ? [.55, .22, 1] : [1, .22, .62]; for (const t of [.12, .4, .68, .93]) dot(x, y + h * t, z, t > .9 ? h * .8 : h * .34 + 1.4, q.map(v => v * (t > .9 ? .34 : .42)), .55 + t * .3); } // great garden trees light from the foot up
  for (let i = 0; i < 20; i++) { const a = i * PI / 10; dot(119, 13, 8.05, 2.1, [[1, .5, .3], [.3, .9, .8], [1, .75, .3], [.7, .5, 1]][i % 4].map(v => v * .5), .6 + i * .015); Object.assign(sheet[sheet.length - 1], { 6: 3, 7: a }); } // wheel cabins, turning with the wheel
  for (const [x, z] of lanterns) if (z < -34) dot(x + .6, groundAt(x, z) + 1.75, z, 0, WARM, 0); // already have a halo in atmosphere.js

  const pm = p.mesh(MAT.solid, tier !== 'low'); pm.frustumCulled = false; root.add(pm);
  const gg = g.geometry(); gg.setAttribute('aOn', new T.Float32BufferAttribute(on, 1));
  const gm = new T.Mesh(gg, shader([`attribute vec3 color; attribute float aOn; varying vec3 vC; varying float vL; void main(){ vC = color; vL = smoothstep(aOn, aOn + .05, uOn * 1.08); vec4 wp = vec4(position, 1.); ${GLSL.bend} vec4 mv = viewMatrix * wp; vF = -mv.z; gl_Position = projectionMatrix * mv; }`,
    'varying vec3 vC; varying float vL; void main(){ vec3 c = mix(mix(vec3(.62,.66,.66), vec3(.16,.19,.27), uNight), min(vC * 1.12, 1.), vL); gl_FragColor = vec4(mix(c, fogColor, haze() * mix(1., .55, vL)), 1.); \n#include <colorspace_fragment>\n }'], {})); gm.frustumCulled = false; root.add(gm);

  /* soft light on corridor walls, then halos: one draw. Low quality stops after the walls */
  const quad = () => { const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0], 3)); q.setIndex([0, 1, 2, 2, 1, 3]); return q; };
  const S = sheet.filter(s => s[4] > 0), walls = S.filter(s => s[6] === 1).length, sq = quad(), at = (geo, k, rows, a, n) => geo.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(a, a + n))), n)); const inBay = r => (r[0] > 113 && r[2] > 5 && r[2] < 40) || r[2] < -16 && r[2] > -30 && r[0] > 70 && r[0] < 115 && r[5] === r[4] && r[8] > r[9] || (r[0] > 58 && r[0] < 74 && r[2] < -16 && r[2] > -26) ? 1 : 0, bay = (geo, rows) => geo.setAttribute('aBay', new T.InstancedBufferAttribute(new Float32Array(rows.map(inBay)), 1)); at(sq, 'aP', S, 0, 4); bay(sq, S); at(sq, 'aS', S, 4, 4); at(sq, 'aC', S, 8, 3); sq.instanceCount = low ? walls : S.length;
  const sm = new T.Mesh(sq, shader([`attribute vec4 aP, aS; attribute vec3 aC; attribute float aBay; uniform float uCity; varying vec3 vC; varying vec2 vU; varying float vM;
      void main(){ vU = position.xy * 2.; vM = aS.z; float on = aP.w > 1.5 ? step(.05, uOn) * step(.5, fract(uTime * .8 + aP.w)) : smoothstep(aP.w, aP.w + .06, uOn * 1.08); vC = aC * on * mix(.45, 1., uNight) * mix(1., uCity, aBay); vec3 c = aP.xyz; vec4 wp;
        if (aS.z > 2.5) { float a = aS.w + uTime * .06; c.xy += vec2(cos(a), sin(a)) * 11.1; }
        if (aS.z > .5 && aS.z < 1.5) { wp = vec4(c + vec3(cos(aS.w) * position.x * aS.x, position.y * aS.y, -sin(aS.w) * position.x * aS.x), 1.); ${GLSL.bend} wp = viewMatrix * wp; }
        else { wp = vec4(c, 1.); float d = length(c - uEye); ${GLSL.bend} wp = viewMatrix * wp; wp.xy += position.xy * aS.xy * (1. + min(d, 90.) * .003); wp.z += .35; }
        vF = -wp.z; gl_Position = vC.r + vC.g + vC.b < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * wp; }`,
    'varying vec3 vC; varying vec2 vU; varying float vM; void main(){ float k; if (vM > .5 && vM < 1.5) { vec2 q = vec2(vU.x, (vU.y - .85) * .62); k = max(1. - dot(q, q), 0.); k *= k * smoothstep(1., .8, abs(vU.y)); } else { float r = max(1. - length(vU), 0.); k = r * r * r * .20 + pow(r, 10.) * .8; } gl_FragColor = vec4(vC * k * (1. - haze() * .7), 1.); \n#include <colorspace_fragment>\n }'],
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sm.frustumCulled = false; sm.renderOrder = 4; root.add(sm);

  /* homes and offices whose windows were only painted: far towns, backs of flats, towers by the bay. One draw */
  [[-11, -1, 3, 17], [-7.4, -3.4, 3.6, 25], [-3.8, .2, 3, 20], [-2.6, -4.6, 3.4, 30], [1.4, -1.6, 3.4, 23], [4.6, -4.6, 3, 27]].forEach(([x, z, w, h]) => { for (let s = 0; s < 4; s++) face(138 - z + sin(s * PI / 2) * (w / 2 + .08), 1.12 + h / 2, 24 + x + cos(s * PI / 2) * (w / 2 + .08), w, floor(h / 1.35) * 1.35, s * PI / 2, .6, 1.35, .62); });
  const M4 = new T.Matrix4(), po = new T.Vector3(), qu = new T.Quaternion(), sc = new T.Vector3(); scene.children.forEach(o => { if (!o.isInstancedMesh || o.material !== MAT.far) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y; if (h < 12) return; const tower = h > 24;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); M4.decompose(po, qu, sc); if (tower) for (let s = 0; s < 4; s++) face(po.x + sin(s * PI / 2) * 2.95 * sc.x, po.y + (1.2 + 12.4) * sc.y, po.z + cos(s * PI / 2) * 2.95 * sc.z, 5.6 * sc.x, 24.75 * sc.y, s * PI / 2, 1.1 * sc.x, 1.65 * sc.y, .6); else for (const s of [1, -1]) face(po.x - 1.6 * (s > 0 ? 1 : 0) * sc.x, po.y + (2.9 + 7.2) * sc.y, po.z + (s > 0 ? 2.2 : -2.12) * sc.z, (s > 0 ? 10 : 13) * sc.x, 14.4 * sc.y, s > 0 ? 0 : PI, 1.67 * sc.x, 1.6 * sc.y, s > 0 ? 1.55 : .6); } });
  const fq = quad(); at(fq, 'aP', F, 0, 4); bay(fq, F); at(fq, 'aS', F, 4, 4); at(fq, 'aK', F, 8, 2); fq.instanceCount = F.length;
  const fm = new T.Mesh(fq, shader([`attribute vec4 aP, aS; attribute vec2 aK; attribute float aBay; uniform float uCity; varying vec2 vU, vN, vK; void main(){ vN = max(floor(aS.xy / aS.zw + .5), 1.); vU = (position.xy + .5) * vN; vK = aK; vec4 wp = vec4(aP.xyz + vec3(cos(aP.w) * position.x * aS.x, position.y * aS.y, -sin(aP.w) * position.x * aS.x), 1.); vec3 nn = vec3(sin(aP.w), 0., cos(aP.w)); ${GLSL.bend} vec4 mv = viewMatrix * wp; vF = -mv.z; gl_Position = uNight < .02 || mix(1., uCity, aBay) < .5 || dot(nn, uEye - aP.xyz) < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; gl_Position.z -= .0004 * gl_Position.w; }`,
    `varying vec2 vU, vN, vK; float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec2 id = floor(vU), f = fract(vU); bool one = vN.x < 1.5 && vN.y < 1.5; float h = h1(id + vK.y * 91.), q = fract(h * 7.13 + uTime / (80. + 90. * fract(h * 31.7))), dens = fract(vK.x) * (uWin / .74), on = smoothstep(dens, dens - .02, q);
        float m = one ? 1. : smoothstep(.12, .2, f.x) * smoothstep(.88, .8, f.x) * smoothstep(.24, .32, f.y) * smoothstep(.86, .78, f.y); float cor = vK.x > 1. ? smoothstep(.86, .9, f.y) * .75 : 0.; // corridor line on the front of each far block
        vec3 w = h < .24 ? vec3(.86, .94, 1.) : vec3(1., .76, .44); vec3 c = w * on * m + vec3(.90, .92, .80) * cor * step(.1, uOn); float a = max(on * m, cor * step(.1, uOn)) * smoothstep(.05, .5, uNight); if (one) { a = smoothstep(.05, .5, uNight); c = mix(vec3(.05, .065, .11), w * .9, on); } if (a < .02) discard;
        gl_FragColor = vec4(mix(c, fogColor, haze() * .42), a * mix(1., .8, haze())); \n#include <colorspace_fragment>\n }`], { transparent: true, depthWrite: false })); fm.frustumCulled = false; fm.renderOrder = 3; root.add(fm);

  /* a few insects round every third lamp */
  let bugs = null; if (!low && !calm) { const B = [], src = POSTS.filter((o, i) => i % 3 === 1 && o.kind !== 'road'); src.forEach((o, i) => { for (let k = 0; k < (hi ? 8 : 5); k++) B.push([o.hx, o.hy, o.hz, k + i * 1.7 + hash(i, k)]); }); const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(B.flatMap(b => b.slice(0, 3)), 3)); bg.setAttribute('aI', new T.Float32BufferAttribute(B.map(b => b[3]), 1));
    bugs = new T.Points(bg, shader([`attribute float aI; void main(){ float t = uTime * (1.1 + fract(aI * 3.7)) + aI * 9.; vec4 wp = vec4(position + vec3(sin(t * 2.3) * cos(t * .71), .12 + .5 * sin(t * 1.7 + aI), cos(t * 1.9) * sin(t * .53 + 1.)) * (.35 + .5 * fract(aI * 5.3)), 1.); float d = length(position - uEye); ${GLSL.bend} vec4 mv = viewMatrix * wp; vF = -mv.z; gl_Position = d > 34. || uOn < .9 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; gl_PointSize = clamp(46. / -mv.z, 1.5, 5.); }`,
      'void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(1., .90, .66, .75 * (1. - r)); \n#include <colorspace_fragment>\n }'], { transparent: true, depthWrite: false })); bugs.frustumCulled = false; bugs.renderOrder = 5; root.add(bugs); }

  let windows = 0; const scan = first => scene.traverse(o => { if (!o.material || root === o.parent && o !== pm) return; if (o.isMesh && (o.material === MAT.glow || o.material === MAT.cityGlow) && !o.geometry.attributes.aLit) windows += markWindows(o); if (o.material.isShaderMaterial) { if (first) teachPainted(o); } else if (Array.isArray(o.material)) o.material.forEach(teach); else teach(o.material); });
  for (const k in MAT) teach(MAT[k]); scan(true);

  let cloud = 0, ready = false, wait = 0; const api = {
    root, posts: POSTS, windows, wet: .35,
    /** dusk to dawn: 0 all off, 1 all on. Set to a number to hold it, for pictures and tests; null follows the sky */
    hold: null, get on() { return L.uOn.value; },
    /** 0 clear, 1 thick cloud before rain */
    overcast: 0,
    /** out: false while the student is indoors or abroad, so those rooms keep their own light */
    update(dt, out = true) {
      if (!out) { L.uOn.value = L.uWet.value = 0; L.uWin.value = .7; L.uSunny.value.setRGB(1, 1, 1); L.uShady.value.setRGB(1, 1, 1); if ((wait -= dt) < 0) { wait = .7; scan(false); } ready = false; return; }
      const n = U.night.value, want = n > .1 ? 1 : 0, on = L.uOn.value; // lamps come on one after another over about eight seconds, whatever the speed of the sky
      L.uOn.value = api.hold ?? (!ready || calm ? want : clamp(on + Math.sign(want - on) * dt / 8)); ready = true;
      const d = U.day.value, late = d > .8 ? smooth(.86, .95, d) : 0; L.uWin.value = smooth(.08, .7, n) * lerp(.72, .22, late) + smooth(.05, .3, n) * .12 * (1 - late); // most homes lit in the evening, few before dawn
      L.uWet.value = low ? 0 : api.wet * smooth(.1, .7, n);
      cloud += (api.overcast - cloud) * Math.min(1, dt * 1.2);
      if (cloud > .004 && sky && sun && hemi) { const k = cloud * (1 - .75 * n), u = sky.u; // grey ceiling, faint soft sun, nearer haze. main.js sets the clear values again on the next frame
        u.top.value.lerp(GREY[0], k * .85); u.mid.value.lerp(GREY[1], k * .85); u.low.value.lerp(GREY[2], k * .8); u.sunC.value.multiplyScalar(1 - k * .92); sun.color.lerp(GREY[1], k * .7); sun.intensity *= 1 - k * .7; hemi.intensity *= 1 + k * .08; hemi.color.lerp(GREY[2], k * .6); scene.fog.color.copy(u.low.value); scene.fog.near *= 1 - k * .4; scene.fog.far *= 1 - k * .3; }
      { const q = d < 0 ? .2 : d; let i = 0; while (i < HOURS.length - 2 && q > HOURS[i + 1][0]) i++; const a = HOURS[i], b = HOURS[i + 1], t = clamp((q - a[0]) / (b[0] - a[0])); for (const [k, c] of [[1, L.uSunny.value], [2, L.uShady.value]]) c.setRGB(...[0, 1, 2].map(j => lerp(lerp(a[k][j], b[k][j], t), CLOUD[k - 1][j] * lerp(1, .5, n), cloud))); }
      if ((wait -= dt) < 0) { wait = .7; scan(false); } // people who arrive later learn to stand in the light too
    }
  };
  return api;
}
