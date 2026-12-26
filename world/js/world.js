// Land, river, sea, sky, grass and flowers. Layout follows the watercolour Topic Atlas map.
import { T, U, WORLD, GLSL, clamp, smooth, lerp, rnd, patch } from './core.js?v=12261008';

// topic id -> [x, z]
export const SPOT = {
  s1u4: [-76, 45], s2u4: [-108, 36], s3u2: [-57, 53], s3u5: [-93, 69], xwzj: [-91, 27], s4G11: [-98, 51], s4G12: [-114, 60], s4G15: [-61, 34], s4G21: [-76, 81],
  s4G22: [-41, 66], s4HCL1: [-59, 73], s4HCL2: [-42, 47], s4HCL3: [-107, 77], s4HCL5: [-73, 19],
  s1u2: [-90, 0], s2u1: [-105, -12], s3u6: [-78, -19],
  s1u1: [-11, 15], s3u1: [-35, 9], s3u4: [-8, -2], s4HCL4: [-25, -5],
  s1u6: [18, 41], s2u2: [36, 45], s3u3: [20, 17], s4G25: [42, 26], s4G31: [2, 45],
  s1u3: [73, 21], s2u5: [84, -7], s4G13: [110, 18], s4G14: [56, -3], s4G23: [107, -9],
  s1u5: [58, -47], s2u3: [83, -61], s2u6: [106, -45], s4G32: [30, -67], s4G33: [5, -51], s4G34: [-24, -66]
};
export const REGION = { geren: [-78, 52, 40], jiating: [-90, -10, 24], xiaoyuan: [-22, 5, 26], shequ: [22, 32, 28], guojia: [86, 5, 34], shijie: [40, -56, 60] };
export const SPAWN = [-74, 61];
const DISC = [[-80, 54, 40], [-48, 55, 22], [-90, -9, 25], [-24, 3, 26], [22, 31, 28], [54, 16, 16], [84, 3, 36], [-54, -4, 18], [-18, -30, 18], [-22, -62, 24], [18, -60, 25], [56, -55, 25], [92, -52, 22], [92, -30, 14]];
const RIVER = [[-62, -52], [-59, -30], [-55, -5], [-49, 18], [-33, 33], [-22, 55], [-16, 104]];
const POND = [[-98, 45, 6.5], [-59, 79, 6], [83, 20, 12], [-24, -45, 5]];
export const PATHS = [
  [[-74, 66], [-72, 52], [-70, 40], [-80, 14], [-88, -2], [-74, -7], [-55, -5], [-40, 0], [-26, 9], [-10, 8], [4, 18], [14, 28], [28, 32], [44, 18], [58, 6], [70, 4], [84, 1], [97, -8], [98, -30], [86, -47], [60, -55], [32, -57], [6, -59], [-18, -57], [-8, -32], [1, -12], [4, 18]],
  [[-72, 52], [-58, 46], [-43, 55], [-27, 44], [-10, 38], [14, 28]], [[-72, 52], [-90, 58], [-107, 66]], [[84, 1], [98, 8], [108, 12]], [[70, 4], [70, 14], [83, 34]]
];
const LINES = PATHS.flatMap(p => p.slice(1).map((b, i) => [...p[i], ...b]));
const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); return [Math.hypot(x - a - u * t, z - b - v * t), a + u * t, b + v * t]; };
const nearLine = (x, z, L) => L.reduce((m, s) => { const r = seg(x, z, ...s); return r[0] < m[0] ? r : m; }, [1e9]);
const nearD = (x, z) => { let m = 1e9; for (const s of LINES) { const u = s[2] - s[0], v = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * u + (z - s[1]) * v) / (u * u + v * v))), a = x - s[0] - u * t, b = z - s[1] - v * t, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); };
for (const [x, z] of Object.values(SPOT)) { const n = nearLine(x, z + 4, LINES); LINES.push([x, z + 4, n[1], n[2]]); } // a small track to every landmark
const RL = RIVER.slice(1).map((b, i) => [...RIVER[i], ...b]);

// level building plots in the Singapore half: [x, z, half width, half depth, surface]
export const FLAT = [[-93, -25.5, 10, 6, 'pave'], [-75, -27.5, 8, 5, 'pave'], [-67.5, 2.5, 8.5, 5, 'pave'], [-84, 71.5, 6, 7.5, 'pave'], [-63, 65, 5.2, 4.6, 'rubber'], [66, -17.5, 7.5, 7.5, 'lawn'], [54, 28, 7, 6.5, 'pave'], [36, 13.5, 5.5, 3.6, 'pave'], [35, 34.5, 5.5, 3.4, 'pave'], [20, 12, 9, 6, 'pave'], [84, -13, 9.5, 7, 'pave'], [18, 38.6, 7.6, 5, 'pave'], [107, -8.5, 5.2, 4.6, 'pave'], [-90, -.7, 4, 3, 'pave'], [-106, -14, 5, 4, 'pave'], [66, -3.6, 1.9, 6.4, 'drive'], [-24.5, 22.4, 12.4, 2, 'track'],
  [36.3, 36.2, 10.2, 1.7, 'pave'], [40, 39.5, 6.8, 1.6, 'green'], [47, 32.8, 5, 1.6, 'green'], [64.4, 17.2, 4.9, 4.9, 'pave'], [-91, -14.4, 6.1, 4.1, 'pave'], [-86.5, 47.4, 4.4, 3.4, 'pave'], [-95.5, 9.4, 5.2, 3.1, 'pave']];
const SOFT = q => q[4] === 'track' || q[4] === 'green'; // levelled, but no kerb of its own
const inside = (x, z, q) => { const a = Math.abs(x - q[0]) - q[2], b = Math.abs(z - q[1]) - q[3]; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); }; // signed distance to a plot edge
const plot = (x, z, q) => Math.hypot(Math.max(0, Math.abs(x - q[0]) - q[2]), Math.max(0, Math.abs(z - q[1]) - q[3]));

const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 7) * .15;

/* ---------- fields: height, land, path distance on a 1-unit grid ---------- */
const NX = WORLD.w + 1, NZ = WORLD.d + 1, HGT = new Float32Array(NX * NZ), LAND = new Float32Array(NX * NZ), PTH = new Float32Array(NX * NZ);
export function buildFields() {
  const spots = Object.values(SPOT);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + i, z = WORLD.z0 + j, k = j * NX + i;
    let e = 0; for (const [a, b, r] of DISC) e += Math.exp(-(Math.hypot(x - a, z - b) - r) / 4.5);
    const d = -4.5 * Math.log(Math.max(e, 1e-9)) + (fbm(x * .07, z * .07) - .5) * 9; // smooth union of discs, wobbly shore
    const pd = nearLine(x, z, LINES)[0]; let sd = 1e9; for (const s of spots) sd = Math.min(sd, Math.hypot(x - s[0], z - s[1]));
    let h = lerp(-4, 1.3, smooth(5, -5, d));
    const inland = smooth(-3, -13, d), free = smooth(3, 13, pd) * smooth(8, 17, sd);
    h += inland * free * (fbm(x * .045 + 3, z * .045) * 8.5 - 1.2) * lerp(.42, 1, smooth(-20, -36, z));
    h += smooth(-22, -39, z) * smooth(2, -8, d) * 5.5;                       // the high north: 世界
    h += smooth(26, 46, Math.hypot(x + 78, z - 52)) * 0;
    const rd = nearLine(x, z, RL)[0]; h = lerp(-1.7, h, smooth(2.1, 6.4 + noise(x * .1, z * .1) * 2, rd));
    for (const [a, b, r] of POND) h = lerp(z < -35 ? h - 1.6 : -1.5, h, smooth(r - 2.2, r + 1.2, Math.hypot(x - a, z - b) + (noise(x * .3, z * .3) - .5) * 2));
    for (const q of FLAT) { const o = plot(x, z, q); if (o < 3.5 && d < 5) h = lerp(1.3, h, smooth(0, 3.5, o)); }
    HGT[k] = h; LAND[k] = d; PTH[k] = pd;
  }
}
const bil = (A, x, z) => {
  const fx = clamp(x - WORLD.x0, 0, NX - 1.001), fz = clamp(z - WORLD.z0, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  return lerp(lerp(A[k], A[k + 1], u), lerp(A[k + NX], A[k + NX + 1], u), v);
};
export const groundAt = (x, z) => bil(HGT, x, z);
export const pathAt = (x, z) => bil(PTH, x, z);
// bridges and platforms: {x, z, w, d, y, arch, turn}
export const DECKS = [
  { x: -55, z: -5, w: 13, d: 3.6, y: 1.55, arch: 1.2, turn: 0 }, { x: -27.6, z: 44.2, w: 13, d: 3.6, y: 1.5, arch: 1.2, turn: .36 }
];
export function deckAt(x, z) {
  let best = -99;
  for (const q of DECKS) {
    const c = Math.cos(q.turn), s = Math.sin(q.turn), a = (x - q.x) * c - (z - q.z) * s, b = (x - q.x) * s + (z - q.z) * c;
    if (Math.abs(a) < q.w / 2 && Math.abs(b) < q.d / 2) best = Math.max(best, q.y + (q.arch || 0) * (1 - (2 * a / q.w) ** 2));
  }
  return best;
}
// raised floors a walker can climb (footbridges, stairs, ramps, plinths), registered while the scene is built.
// one structure: { x, z, r, w: [[ax, az, bx, bz, half width, height at a, height at b]], k: [[ax, az, bx, bz, height at a, height at b]] }; k are handrails
export const WALKS = [];
const along = (x, z, q) => { const u = q[2] - q[0], v = q[3] - q[1], t = ((x - q[0]) * u + (z - q[1]) * v) / (u * u + v * v); return [t, Math.abs((x - q[0]) * v - (z - q[1]) * u) / Math.hypot(u, v)]; };
export const floorAt = (x, z, y = 99) => {
  const g = groundAt(x, z), d = deckAt(x, z); let best = d > g && d < y + .9 ? d : g;
  for (const S of WALKS) { if ((x - S.x) ** 2 + (z - S.z) ** 2 > S.r * S.r) continue;
    for (const q of S.w) { const [t, o] = along(x, z, q); if (t < 0 || t > 1 || o > q[4]) continue; const h = q[5] + (q[6] - q[5]) * t; if (h > best && (h < y + .9 || h - g < 2.6)) best = h; } // low undersides count as a wall
    if (y < 90) for (const q of S.k) { const [t, o] = along(x, z, q); if (t < -.02 || t > 1.02 || o > .3) continue; const h = q[4] + (q[5] - q[4]) * t; if (y > h - .8 && y < h + .95) best = Math.max(best, h + 1.05); } }
  return best;
};

/* ---------- textures made from the fields ---------- */
const half = T.DataUtils.toHalfFloat;
let paintData, paintTex, edgeTex; const PW = 140, PD = 105;
export function buildTextures() {
  const f = new Uint16Array(NX * NZ * 4);
  for (let k = 0; k < NX * NZ; k++) {
    const x = WORLD.x0 + k % NX, z = WORLD.z0 + (k / NX | 0), h = HGT[k];
    const grass = smooth(z > -34 ? 1.9 : 1.2, z > -34 ? 2.9 : 2.6, PTH[k]) * (x > -38.5 && x < -10.5 && z > 19 && z < 25.5 ? 0 : 1) * smooth(.75, 1.15, h) * smooth(.15, .45, fbm(x * .09 + 4, z * .09)) * (Object.values(SPOT).some(s => Math.hypot(x - s[0], z - s[1] - 1.5) < 7.2) || (x > -41 && x < 2 && z > -9 && z < 20) || FLAT.some(q => plot(x, z, q) < .4) ? 0 : 1);
    f.set([half(h), half(grass), half(PTH[k]), half(1)], k * 4);
  }
  const ft = new T.DataTexture(f, NX, NZ, T.RGBAFormat, T.HalfFloatType); ft.minFilter = ft.magFilter = T.LinearFilter; ft.needsUpdate = true; U.field.value = ft;

  // painted ground, 4 texels a unit
  const S = 6, W = WORLD.w * S, D = WORLD.d * S, px = new Uint8Array(W * D * 4);
  const col = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const g1 = col('#8fc46a'), g2 = col('#b3d67c'), g3 = col('#6faf62'), sand = col('#f3e2b4'), wet = col('#d8c193'), stone = col('#ead9b8'), stone2 = col('#d9c3a0'), edge = col('#c4b183'), rock = col('#b9b2a2'), court = col('#eab99b'), court2 = col('#f3cbb0'), deep = col('#7fb6b0'), slab = col('#f0dfc3'), slab2 = col('#e6cfae'), joint = col('#cdb692'), kerb = col('#fff8e8'), canal = col('#e9ddc6'), canal2 = col('#cfc3ab'), pcn = col('#efb597'), rub = col('#f0836a'), rub2 = col('#55b9b3'), rub3 = col('#f6c659'), mown = col('#8fd06a'), mown2 = col('#a5de78'), track = col('#dd6b52');
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = WORLD.x0 + (i + .5) / S, z = WORLD.z0 + (j + .5) / S, h = groundAt(x, z), p = pathAt(x, z);
    const n = fbm(x * .11, z * .11), m = noise(x * 1.7, z * 1.7), wob = (noise(x * .8, z * .8) - .5) * .7;
    let c = mix(mix(g1, g2, smooth(.35, .7, n)), g3, smooth(.55, .8, fbm(x * .06 + 20, z * .06)) * .7); c = mix(c, g2, smooth(.7, .9, m) * .35);
    const slope = Math.hypot(groundAt(x + .8, z) - groundAt(x - .8, z), groundAt(x, z + .8) - groundAt(x, z - .8)) / 1.6; c = mix(c, rock, smooth(.85, 1.3, slope) * .8);
    c = mix(sand, c, smooth(.55, 1.05, h + wob * .5)); c = mix(wet, c, smooth(-.05, .4, h)); 
    if (z > -36 && h < 1.5 && h > -.6) { const rd = nearLine(x, z, RL)[0]; if (rd < 9) c = mix(c, ((h * 5 + .1) % 1 < .16) ? canal2 : canal, smooth(9, 7.6, rd) * smooth(1.45, 1.2, h)); } // stepped canal banks
    c = mix(deep, c, smooth(-2.2, -.2, h));
    if (h > .3) {
      for (const q of FLAT) { if (SOFT(q)) continue; const o = plot(x, z, q); if (o > .5) continue; const e = smooth(.5, .1, o), a = x - q[0], b = z - q[1];
        let t = q[4] === 'lawn' ? (Math.abs(a) < 1.5 ? slab : Math.floor(b / 1.4) % 2 ? mown : mown2) : q[4] === 'rubber' ? (Math.hypot(a + 1, b) < 2 ? rub3 : Math.sin(a * .9 + Math.sin(b) * 1.1) > .1 ? rub : rub2) : ((x % 1.5 + 1.5) % 1.5 < .09 || (z % 1.5 + 1.5) % 1.5 < .09) ? joint : (Math.floor(x / 1.5) + Math.floor(z / 1.5)) % 2 ? slab : slab2; if (q[4] !== 'lawn' && o > .15) t = kerb; c = mix(c, t, e); }
      if (z > -34) { // paved footpath: slabs, a coloured edge strip and a pale kerb
        const q = p < 2.8 ? nearD(x, z) : p, gx = (x * .8 % 1 + 1) % 1, gz = (z * .8 % 1 + 1) % 1, sl = gx < .07 || gz < .07 ? joint : mix(slab, slab2, h2(Math.floor(x * .8), Math.floor(z * .8)));
        c = mix(c, kerb, smooth(1.95, 1.8, q)); c = mix(c, canal2, smooth(1.74, 1.68, q)); c = mix(c, pcn, smooth(1.66, 1.6, q)); c = mix(c, sl, smooth(1.24, 1.18, q));
      } else {
      // rounded cobbles along the path
      const cx = x * 1.15 + (Math.floor(z * 1.15) % 2) * .5, fx = cx - Math.floor(cx) - .5, fz = z * 1.15 - Math.floor(z * 1.15) - .5, cob = smooth(.5, .36, Math.hypot(fx, fz));
      const s = mix(edge, mix(stone, stone2, h2(Math.floor(cx), Math.floor(z * 1.15))), .45 + cob * .55); c = mix(c, s, smooth(1.75, 1.25, p + wob)); }
      if (x > -41 && x < 2 && z > -9 && z < 20) { const e = smooth(0, 1.2, Math.min(x + 41, 2 - x, z + 9, 20 - z) + wob); c = mix(c, (Math.floor(x / 1.5) + Math.floor(z / 1.5)) % 2 ? court : court2, e * .95); }
    }
    const v = .955 + m * .05 + h2(i, j) * .03; px.set([Math.min(255, c[0] * v), Math.min(255, c[1] * v), Math.min(255, c[2] * v), 255], (j * W + i) * 4);
  }
  const gt = new T.DataTexture(px, W, D); gt.colorSpace = T.SRGBColorSpace; gt.minFilter = T.LinearMipmapLinearFilter; gt.magFilter = T.LinearFilter; gt.generateMipmaps = true; gt.anisotropy = 4; gt.needsUpdate = true; U.ground.value = gt;

  // sharp edges: distance to the nearest path and to the nearest plot, 3 texels a unit; the ground shader draws every kerb from these, so edges stay clean at any zoom
  const E = 3, ew = WORLD.w * E, ed = WORLD.d * E, ef = new Uint16Array(ew * ed * 4);
  for (let j = 0; j < ed; j++) for (let i = 0; i < ew; i++) {
    const x = WORLD.x0 + (i + .5) / E, z = WORLD.z0 + (j + .5) / E, p = pathAt(x, z); let sd = 9, pv = 9; for (const q of FLAT) if (!SOFT(q)) { const d = inside(x, z, q); sd = Math.min(sd, d); if (q[4] === 'pave' || q[4] === 'drive') pv = Math.min(pv, d); }
    ef.set([half(p < 4 ? nearD(x, z) : p), half(sd), half(pv), half(1)], (j * ew + i) * 4);
  }
  edgeTex = new T.DataTexture(ef, ew, ed, T.RGBAFormat, T.HalfFloatType); edgeTex.minFilter = edgeTex.magFilter = T.LinearFilter; edgeTex.needsUpdate = true;

  paintData = new Uint8Array(PW * PD * 4); paintTex = new T.DataTexture(paintData, PW, PD); paintTex.minFilter = paintTex.magFilter = T.LinearFilter; paintTex.needsUpdate = true; U.paint.value = paintTex;
}
// colour spreads outward from finished places; list of [x, z, radius]
export function repaint(list) {
  for (let j = 0; j < PD; j++) for (let i = 0; i < PW; i++) {
    const x = WORLD.x0 + (i + .5) * 2, z = WORLD.z0 + (j + .5) * 2, w = (noise(x * .16, z * .16) - .5) * 7; let v = 0;
    for (const [a, b, r] of list) { const d = Math.hypot(x - a, z - b) + w; if (d < r) v = Math.max(v, smooth(r, r - 6, d)); }
    paintData[(j * PW + i) * 4] = v * 255;
  }
  paintTex.needsUpdate = true;
}

/* ---------- meshes ---------- */
const uni = extra => ({ uTime: U.time, uBend: U.bend, uFocus: U.focus, uEye: U.eye, uPaint: U.paint, uNight: U.night, uWind: U.wind, uField: U.field, uGround: U.ground, uTint: U.tint, ...extra });
const FOG = { fogColor: { value: new T.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };

export function buildLand(scene, ramp) {
  // terrain in tiles so that off-screen ground is skipped
  const mat = new T.MeshLambertMaterial({ map: U.ground.value }); patch(mat, { ground: 1 });
  const C3 = h => ({ value: new T.Color(h) }), before = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    before(s); Object.assign(s.uniforms, { uEdge: { value: edgeTex }, cKerb: C3('#f6f0e2'), cDrain: C3('#b9b1a2'), cStrip: C3('#e59a7e'), cSlab: C3('#ded8cc'), cSlab2: C3('#cfc8ba'), cJoint: C3('#a39b8b'), cTrack: C3('#c9503c') });
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D uEdge; uniform vec3 cKerb, cDrain, cStrip, cSlab, cSlab2, cJoint, cTrack;
      float band(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) * smoothstep(b + w, b - w, v); }
      void main() {`).replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 g_ = vWp.xz; vec3 e_ = texture2D(uEdge, wuv(g_)).rgb; float w_ = clamp(length(fwidth(g_)) * .5, .006, .6), dry_ = smoothstep(.35, .5, vWp.y), q_ = e_.r; vec3 c_ = diffuseColor.rgb;
        vec2 t_ = g_ * .8, f_ = abs(fract(t_ - .5) - .5) / .8, i_ = floor(t_); float r_ = fract(sin(dot(i_, vec2(12.99, 78.23))) * 437.58), j_ = 1. - smoothstep(.03 - w_, .03 + w_, min(f_.x, f_.y));
        vec3 sl_ = mix(cSlab, cSlab2, mix(r_, .5, smoothstep(.15, .5, w_))); sl_ = mix(sl_, cJoint, j_ * .8 * (1. - smoothstep(.1, .4, w_)));
        c_ = mix(c_, sl_, smoothstep(.15 + w_, .15 - w_, e_.b) * dry_);
        // plot kerbs, left out where a path runs in
        c_ = mix(c_, cKerb, band(e_.g, .06, .42, w_) * smoothstep(1.5 - w_, 1.5 + w_, q_) * dry_);
        // footpath: pale kerb, drain line, coloured strip, concrete slabs. Not on the parade square, not in the world region
        vec2 cq_ = abs(g_ - vec2(-19.5, 5.5)) - vec2(21.5, 14.5); float on_ = dry_ * step(-34., g_.y) * smoothstep(-1.2, .1, max(cq_.x, cq_.y)), out_ = smoothstep(.0, .1 + w_, e_.g);
        c_ = mix(c_, cKerb, band(q_, 1.7, 2.02, w_) * on_ * out_); c_ = mix(c_, cDrain, band(q_, 1.62, 1.72, w_) * on_ * out_); c_ = mix(c_, cStrip, band(q_, 1.22, 1.63, w_) * on_ * out_);
        c_ = mix(c_, sl_, smoothstep(1.24 + w_, 1.24 - w_, q_) * on_);
        // running track: red rubber, rounded ends, four white lanes
        vec2 k_ = abs(g_ - vec2(-24.5, 22.4)) - vec2(12.4, 2.) + .9; float d_ = length(max(k_, 0.)) + min(max(k_.x, k_.y), 0.) - .9, z_ = g_.y - 20.4;
        if (d_ < .3) { vec3 tr_ = cTrack; float l_ = abs(fract(z_ - .5) - .5); tr_ = mix(tr_, cKerb, 1. - smoothstep(.045 - w_, .045 + w_, l_) ); tr_ = mix(tr_, cKerb, smoothstep(-.12 - w_, -.12 + w_, d_)); c_ = mix(c_, tr_, smoothstep(w_, -w_, d_) * dry_); }
        diffuseColor.rgb = c_; }`);
  };
  const step = 1.25, tile = 35;
  for (let tz = WORLD.z0; tz < WORLD.z0 + WORLD.d; tz += tile) for (let tx = WORLD.x0; tx < WORLD.x0 + WORLD.w; tx += tile) {
    const n = tile / step, pos = [], uv = [], nor = [], idx = []; let top = -9;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = tx + i * step, z = tz + j * step, y = groundAt(x, z); top = Math.max(top, y); pos.push(x, y, z); uv.push((x - WORLD.x0) / WORLD.w, (z - WORLD.z0) / WORLD.d);
      const v = new T.Vector3(groundAt(x - 1, z) - groundAt(x + 1, z), 2, groundAt(x, z - 1) - groundAt(x, z + 1)).normalize(); nor.push(v.x, v.y, v.z);
    }
    if (top < -2.2) continue;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 8;
    const m = new T.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }

  // sea, river and ponds share one painted sheet
  const wg = new T.PlaneGeometry(460, 390, 92, 78).rotateX(-Math.PI / 2);
  const water = new T.Mesh(wg, new T.ShaderMaterial({
    fog: true, uniforms: { ...uni(), ...FOG },
    vertexShader: `${GLSL.uni} varying vec3 vWp; varying float vFogDepth; void main(){ vec4 wp = modelMatrix * vec4(position, 1.); wp.y += .05 * sin(uTime * 1.1 + wp.x * .3) ; vWp = wp.xyz; ${GLSL.bend} vec4 mv = viewMatrix * wp; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${GLSL.uni} ${GLSL.ink} uniform sampler2D uField; uniform vec3 fogColor, uTint; uniform float fogNear, fogFar; varying float vFogDepth;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      void main(){
        vec2 p = vWp.xz; float w = n2(p * .55 + uTime * .22) + n2(p * .9 - uTime * .17); vec2 uv = wuv(p);
        float inb = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        float dep = mix(4., -texture2D(uField, clamp(uv, 0., 1.)).r, inb);
        vec3 c = mix(vec3(.62,.90,.85), vec3(.36,.76,.82), smoothstep(.1, 1.3, dep)); c = mix(c, vec3(.20,.58,.74), smoothstep(1.3, 4.2, dep));
        c += .05 * smoothstep(1.05, 1.25, w);                                                       // broad painted patches
        float line = abs(n2(p * vec2(.5, 1.5) + vec2(uTime * .3, 0.)) - .5); c = mix(c, vec3(.93,.99,.97), .55 * smoothstep(.02, .0, line) * smoothstep(.5, .75, n2(p * .13)));
        float f = dep + (w - 1.) * .16; float lap = fract(f * 2.1 - uTime * .22);
        float foam = smoothstep(.17, .1, f) + smoothstep(.75, .0, f) * smoothstep(.78, .92, lap) * .8; c = mix(c, vec3(1.), clamp(foam, 0., 1.) * .9);
        float gl = smoothstep(.985, 1., n2(p * 3.1 + uTime * .5)) * smoothstep(1., 2.5, dep); c += gl * .5;
        c *= uTint; c = inkwash(c, p); c = mix(c, c * vec3(.32,.42,.66), uNight * .75);
        gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogNear, fogFar, vFogDepth)), 1.); }`
  }));
  water.position.set(0, 0, 0); water.frustumCulled = false; scene.add(water);
}

export function buildSky(scene) {
  const u = { ...uni(), top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Vector3(.4, .5, -.6) }, sunC: { value: new T.Color() } };
  const m = new T.Mesh(new T.SphereGeometry(400, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 top, mid, low, sun, sunC, uFocus; uniform float uTime, uNight; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      float fb(vec2 p){ return n2(p)*.5 + n2(p*2.03+3.)*.27 + n2(p*4.1+7.)*.15 + n2(p*8.2)*.08; }
      // one row of flats and towers standing in the haze; every cell is one block with floors, end wall and lift core
      void row(inout vec3 c, float a, float y, float n, float base, float up, vec3 tint, float k, float slim){
        float u = (a / 6.2831853 + .5) * n, id = floor(u), f = fract(u), r = h(vec2(id, n)), r2 = h(vec2(id + 3., n * 2.)); if (r2 < .2) return;
        float g = .04 + .2 * r2 * (.5 + slim), t = base + up * (.35 + .65 * floor(r * 5.) / 4.), e = .012; float core = smoothstep(.04, .03, abs(f - .5 + (r - .5) * .3)) * .008;
        float m = smoothstep(g - e, g + e, f) * smoothstep(1. - g + e, 1. - g - e, f) * smoothstep(t + core + .0015, t + core - .0015, y); if (m < .01) return;
        vec3 p = r < .2 ? vec3(.97,.62,.50) : r < .4 ? vec3(.50,.78,.76) : r < .6 ? vec3(.98,.84,.52) : r < .8 ? vec3(.74,.85,.95) : vec3(.80,.86,.66);
        float fl = step(.5, fract(y * 118.)), side = step(1. - g - .10, f); vec3 w = mix(vec3(.99,.95,.87), p, max(fl * .5, side)) * tint; w *= 1. - .14 * step(.55, fract(f * 11.)) * (1. - side) * (1. - fl);
        w = mix(w, vec3(.16,.22,.38) + vec3(.95,.75,.35) * step(.62, h(floor(vec2(u * 11., y * 118.)))) * (1. - fl) * .8, uNight * .85);
        c = mix(c, mix(low, w, k * smoothstep(-.09, .03, y)), m); }
      void main(){ vec3 d = normalize(vP); float y = d.y; float a = atan(d.x, d.z);
        vec3 c = mix(low, mid, smoothstep(-.01, .12, y)); c = mix(c, top, smoothstep(.07, .5, y));
        float ca = max(dot(d, normalize(sun)), 0.); c += sunC * (pow(ca, 260.) * 1.1 + pow(ca, 22.) * .28 + pow(ca, 4.) * .12);
        if (uNight > .01 && y > 0.) { vec2 g = d.xz / (y + .35) * 46.; float s = step(.985, h(floor(g))) * smoothstep(.35, .0, length(fract(g) - .5)); c += s * uNight * (.6 + .4 * sin(uTime * 2. + h(floor(g)) * 40.)); }
        if (y > .02) { vec2 q = d.xz / (y + .22) * 1.15 + uTime * .006; float f = fb(q * 1.5), g = fb(q * 1.5 + vec2(.10, -.12)); // painted puffy clouds, lit from one side
          float k = smoothstep(.50, .62, f) * smoothstep(.02, .16, y); vec3 cl = mix(mix(mid, vec3(.80,.82,.93), .55), vec3(1.,.985,.95), smoothstep(-.03, .08, f - g + .02)); c = mix(c, cl * mix(1., .38, uNight), k * .88); }
        vec2 nd = normalize(d.xz + .0001); float M = max(smoothstep(.84, .97, dot(nd, normalize(vec2(30., -150.) - uFocus.xz))), smoothstep(-16., -46., uFocus.z) * smoothstep(.1, .5, -nd.y)); // mountains only behind the world region
        for (int i = 0; i < 3; i++) { float fi = float(i), sc = 2.6 + fi * 1.4;                    // far ink mountains in mist
          vec2 q = vec2(cos(a), sin(a)) * sc + fi * 11.; float r = -.05 + M * .15 - fi * .034 + (fb(q * 1.3) - .45) * (.2 - fi * .045);
          float k = smoothstep(r + .004, r - .004, y); vec3 mt = mix(vec3(.52,.66,.70), vec3(.40,.58,.56), fi * .5) * mix(1., .3, uNight); c = mix(c, mix(low, mt, smoothstep(-.02, r, y) * (.34 + fi * .13)), k * M); }
        float city = smoothstep(.2, .75, nd.x), S = 1. - M;
        if (y < .26 && S > .01) { row(c, a, y, 74., .035, mix(.05, .15, city), vec3(.70,.82,.88), .55 * S, 1.); row(c, a, y, 52., .02, mix(.06, .07, city), vec3(.86,.86,.84), .72 * S, 0.); row(c, a, y, 38., .0, .055, vec3(1.), .9 * S, 0.);
          float tl = -.012 + .03 * fb(nd * 17.) ; c = mix(c, mix(low, vec3(.36,.62,.40) * mix(1., .3, uNight), .8), smoothstep(tl + .003, tl - .003, y) * S); }
        c = mix(low, c, smoothstep(-.05, .03, y)); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  }));
  m.frustumCulled = false; m.renderOrder = -10; scene.add(m); return { mesh: m, u };
}

// Grass and flowers live in a square that wraps around the player, so a small number of blades covers the whole island.
export function buildMeadow(scene, blades, flowers) {
  const make = (geom, count, S, vert, frag) => {
    const g = new T.InstancedBufferGeometry(); for (const k in geom.attributes) g.setAttribute(k, geom.attributes[k]); if (geom.index) g.setIndex(geom.index);
    const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) o.set([rnd() * S, rnd() * S, rnd(), rnd()], i * 4);
    g.setAttribute('off', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
    const m = new T.Mesh(g, new T.ShaderMaterial({
      side: T.DoubleSide, fog: true, uniforms: { ...uni(), ...FOG }, vertexShader: `${GLSL.uni} uniform sampler2D uField, uGround; attribute vec4 off; varying vec3 vWp, vC; varying float vFogDepth;
        vec2 wuv(vec2 p){ return (p - vec2(${WORLD.x0}., ${WORLD.z0}.)) / vec2(${WORLD.w}., ${WORLD.d}.); }
        void main(){ const float S = ${S.toFixed(1)}; vec2 c = uFocus.xz; vec2 p = c + mod(off.xy - c, S) - S * .5; vec2 uv = wuv(p); vec4 f = texture2D(uField, uv);
          float away = length(p - c), fade = smoothstep(S * .5, S * .36, away); ${vert}
          vWp = wp.xyz; ${GLSL.bend} vec4 mv = viewMatrix * wp; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `${GLSL.uni} ${GLSL.ink} uniform vec3 fogColor, uTint; uniform float fogNear, fogFar; varying vec3 vC; varying float vFogDepth;
        void main(){ vec3 c = vC; ${frag}
          c = pow(clamp(c * uTint, 0., 1.), vec3(.4545)); c = inkwash(c, vWp.xz); gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogNear, fogFar, vFogDepth)), 1.); }`
    }));
    m.frustumCulled = false; scene.add(m); return m;
  };
  // a tuft: five tapered blades of two sections each
  const p = [], ix = []; for (let b = 0; b < 5; b++) { const a = b * 1.31 + .4, r = .11, w = .085, h = .3 + (b % 3) * .1, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = -Math.sin(a) * w, dz = Math.cos(a) * w, l = 1 + r * 2.4, k = p.length / 3;
    p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 1.35 - dx * .7, h * .55, z * 1.35 - dz * .7, x * 1.35 + dx * .7, h * .55, z * 1.35 + dz * .7, x * (l + 1.1), h, z * (l + 1.1)); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute(p, 3)); tuft.setIndex(ix);
  const sway = `float t = position.y * position.y; vec2 push = p - c; float near = smoothstep(1.5, .2, length(push)) ; vec2 bendv = normalize(push + .001) * near * 1.5 + uWind * vec2(.32 * sin(uTime * 1.7 + p.x * .35 + p.y * .2) + .14, .16 * cos(uTime * 1.3 + p.y * .4));`;
  const grass = make(tuft, blades, 58, `float s = f.g * fade * step(.08, f.g) * (.75 + off.z * .7); float an = off.w * 6.283; mat2 R = mat2(cos(an), sin(an), -sin(an), cos(an)); ${sway}
      vec3 q = position * s; q.xz = R * q.xz; vec4 wp = vec4(p.x + q.x + bendv.x * t * s, f.r + q.y * (1. - near * .55) - .02, p.y + q.z + bendv.y * t * s, 1.);
      vec3 gc = texture2D(uGround, uv).rgb; vC = mix(gc * .86, gc * 1.22 + vec3(.05,.06,0.), clamp(position.y * 1.7, 0., 1.)) * (.92 + off.z * .16);`, '');
  // a flower: stem plus five round petals
  const fp = [], fc = []; const tri = (a, b, c, k) => { fp.push(...a, ...b, ...c); fc.push(k, k, k); };
  tri([-.012, 0, 0], [.012, 0, 0], [0, .42, 0], 0); for (let i = 0; i < 5; i++) { const a = i * 1.2566, b = a - .5, e = a + .5, P = (x, r, y) => [Math.cos(x) * r, .42 + y, Math.sin(x) * r]; tri([0, .42, 0], P(b, .1, .03), P(a, .17, .05), 1); tri([0, .42, 0], P(a, .17, .05), P(e, .1, .03), 1); }
  tri([-.045, .455, -.03], [.045, .455, -.03], [0, .455, .05], 2); tri([-.045, .456, .03], [0, .456, -.05], [.045, .456, .03], 2);
  const fl = new T.BufferGeometry(); fl.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fl.setAttribute('part', new T.Float32BufferAttribute(fc, 1));
  const flower = make(fl, flowers, 58, `float patchy = step(.52, fract(sin(dot(floor(p / 7.), vec2(12.99, 78.23))) * 43758.5)); float s = step(.25, f.g) * fade * (.8 + off.z * .7) * patchy; ${sway}
      vec4 wp = vec4(p.x + position.x * s + bendv.x * t * s, f.r + position.y * s * (1. - near * .5), p.y + position.z * s + bendv.y * t * s, 1.);
      float hue = fract(sin(dot(floor(p / 7.), vec2(39.3, 11.1))) * 7531.7) + off.w * .18; vec3 pet = hue < .28 ? vec3(1.,.93,.86) : hue < .5 ? vec3(1.,.55,.50) : hue < .72 ? vec3(1.,.78,.26) : hue < .92 ? vec3(.72,.58,.95) : vec3(.98,.62,.78);
      vC = part < .5 ? vec3(.25,.5,.2) : part < 1.5 ? pet * pet : vec3(1.,.72,.15);`, '');
  flower.material.vertexShader = flower.material.vertexShader.replace('attribute vec4 off;', 'attribute vec4 off; attribute float part;');
  return { grass, flower };
}
