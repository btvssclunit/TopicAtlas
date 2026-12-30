// Land, river, sea, sky, grass and flowers. Layout follows the watercolour Topic Atlas map.
import { T, U, WORLD, GLSL, clamp, smooth, lerp, rnd, patch } from './core.js?v=12302047';

// topic id -> [x, z]
export const SPOT = {
  s1u4: [-76, 45], s2u4: [-108, 36], s3u2: [-57, 53], s3u5: [-93, 69], xwzj: [-91, 27], s4G11: [-59, 85], s4G12: [-114, 60], s4G15: [-61, 34], s4G21: [-76, 81],
  s4G22: [-41, 66], s4HCL1: [-59, 73], s4HCL2: [-42, 47], s4HCL3: [-107, 77], s4HCL5: [-73, 19],
  s1u2: [-90, 0], s2u1: [-105, -12], s3u6: [-78, -19],
  s1u1: [-11, 15], s3u1: [-35, 9], s3u4: [-8, -2], s4HCL4: [-25, -5],
  s1u6: [18, 41], s2u2: [48, 50], s3u3: [20, 17], s4G25: [42, 26], s4G31: [2, 45],
  s4G14: [56, -3], s4G23: [107, -9], // 相约狮城, 心系家园, 情牵小红点, 创新与改变 and 与世界相连 are places of their own (js/farstage.js)
  s2u3: [83, -61], s4G32: [30, -67], s4G33: [5, -51], s4G34: [-24, -66]
};
export const REGION = { geren: [-78, 52, 40], jiating: [-90, -10, 24], xiaoyuan: [-22, 5, 26], shequ: [22, 32, 28], guojia: [86, 5, 34], shijie: [40, -56, 60] };
export const SPAWN = [-74, 61];
const DISC = [[24, -20, 19], [38, -10, 14], [4, -27, 11], [6, -8, 11], [14, 2, 10], [50, -24, 9], [39, 4, 8], [-80, 54, 40], [-48, 55, 22], [-90, -9, 25], [-24, 3, 26], [22, 31, 28], [54, 16, 16], [84, 3, 36], [-54, -4, 18], [-18, -30, 18], [-22, -62, 24], [18, -60, 25], [56, -55, 25], [92, -52, 22], [92, -30, 14],
  [-80, -52, 24], [-110, -50, 22], [-58, -66, 16], [-80, -77, 20], [-106, -77, 20], [-122, -72, 15], [-123, -85, 13], [-66, -85, 13], [-64, -26, 8],
  [8, 70, 17], [30, 72, 20], [54, 68, 20], [78, 60, 22], [102, 62, 22], [118, 60, 18], [10, 90, 14], [34, 90, 15], [58, 90, 16], [82, 88, 17], [106, 86, 18], [122, 80, 16], [122, -24, 14], [-58, 88, 11], [-42, 74, 10]];
// The storm canal: upright concrete walls, 5.2 from wall to wall (a two-lane road is 6), straight runs with wide bends. It comes out of one culvert and goes into another.
// js/canal.js draws the channel, its rails and what stands beside it; here is only its line and what the ground does along it.
export const CANAL = (() => { const L = [[-56.7, -17], [-55, -5], [-51, 18], [-28, 40], [-17.13, 100.3]], P = [L[0]], R = 12; for (let i = 1; i < L.length - 1; i++) { const [a, b, c] = [L[i - 1], L[i], L[i + 1]], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]), t = R * Math.tan(Math.abs(v - u) / 2), A = [b[0] - Math.cos(u) * t, b[1] - Math.sin(u) * t], B = [b[0] + Math.cos(v) * t, b[1] + Math.sin(v) * t]; for (let k = 0; k <= 6; k++) { const s = k / 6, q = 1 - s; P.push([q * q * A[0] + 2 * q * s * b[0] + s * s * B[0], q * q * A[1] + 2 * q * s * b[1] + s * s * B[1]]); } } P.push(L[L.length - 1]); return P; })();
export const CANAL_W = { wall: 2.6, rail: 2.85, foot: 3.35, walk: 4.9, top: 1.4 }; // distances from the middle of the water
const POND = [[-59, 79, 6]]; // the one pond, in the park: lotus on one side, the viewing deck on the other
export const PATHS = [
  [[-74, 66], [-72, 52], [-70, 40], [-80, 14], [-88, -2], [-74, -7], [-55, -5], [-40, 0], [-26, 9], [-10, 8], [4, 18], [14, 28], [28, 32], [44, 18], [58, 6], [70, 4], [84, 1], [97, -8], [98, -30], [86, -47], [60, -55], [32, -57], [6, -59], [-18, -57], [-8, -32], [1, -12], [4, 18]],
  [[-72, 52], [-58, 46], [-43, 55], [-27, 44], [-10, 38], [14, 28]], [[-72, 52], [-90, 58], [-107, 66]], [[84, 1], [98, 8], [112, 10.6]], [[70, 4], [70.5, 14], [70, 28.5], [83, 34]], [[102.5, 9.5], [101.8, 12.9]],
  [[-74, -7], [-64, -14], [-62, -34], [-61, -60], [-61, -82], [-92, -82.5], [-122, -82]], [[-61, -60], [-92, -60], [-124, -60.5], [-122, -82]], // the old town
  [[-66, 6.6], [-59.4, 9.5], [-57.4, 18.6], [-52.6, 25.4], [-41.4, 36], [-34.6, 43.6], [-31, 60], [-32.6, 70.4], [-39, 72.6]], [[-39, 72.6], [-46.6, 80.6], [-51, 88.4], [-59, 91], [-66, 87.4], [-68, 79], [-74, 66]], // the park connector beside the canal, and the loop round the pond
  [[-90, 58], [-97, 50.6]], [[83, 34], [83.9, 32.2], [83, 30], [83, 17.6]], // to the football court; from the crossing to the ball court
  [[83, 34], [83, 57], [83, 75], [83, 97]], [[18, 44], [5, 57], [44, 57], [83, 57], [128, 57], [132.6, 60], [132.6, 75]], [[4, 75], [44, 75], [83, 75], [132.6, 75], [132, 97]], [[5, 57], [2.5, 75], [3, 97], [44, 97], [83, 97], [132, 97]], [[98, -24.5], [132, -24.5]], // the new town
  [[84, 1], [84, -7]], [[70, 4], [66, -13]], [[84, 1], [83.4, 7]] // to the doors of blocks 123 and 121, and to the ball court
];
// The one road for vehicles, separate from every footpath. Buses keep LEFT: LANE is the middle of the bus's own lane, clockwise,
// out along one side and back along the other, with a planted turning island at each end. js/rides.js drives exactly along it.
const AXIS = [[44, 37.5], [50, 37.3], [58, 36], [66, 35.9], [72, 36.2], [78, 37], [84, 37.3], [90, 36.6], [94, 34.9]], HALFGAP = 1.4;
const side = s => AXIS.map((p, i) => { const a = AXIS[Math.max(0, i - 1)], b = AXIS[Math.min(AXIS.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v); return [p[0] + s * v / l * HALFGAP, p[1] - s * u / l * HALFGAP]; });
export const LANE = [[33, 36.1], [38.5, 36.1], ...side(1), [96.1, 31.3], [97.2, 27.6], [97.2, 24], [97.2, 20.5], [98.3, 17.8], [101, 16.7], [103.7, 17.8], [104.8, 20.5], [104.8, 24], [104, 28], [101.6, 32], [98.4, 34.8], ...side(-1).reverse(), [42, 38.9], [39.5, 39.4], [37, 41.3], [35.2, 43.2], [33, 43.9], [30.25, 42.75], [29.1, 40], [30.25, 37.25]];
export const LANEC = new T.CatmullRomCurve3(LANE.map(p => new T.Vector3(p[0], 0, p[1])), true, 'centripetal'); LANEC.arcLengthDivisions = 1200;
// evenly spaced points: [x, z, half width]; a little wider where the bus turns, because its corners swing out
export const LANEP = (() => { const n = 420, P = LANEC.getSpacedPoints(n).slice(0, -1), q = i => P[(i + n) % n], ds = LANEC.getLength() / n, bend = P.map((p, i) => { const a = q(i - 3), b = q(i + 3), u = Math.atan2(p.x - a.x, p.z - a.z), v = Math.atan2(b.x - p.x, b.z - p.z); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) / (3 * ds); }); return P.map((p, i) => { let k = 0; for (let j = -9; j <= 9; j++) k += bend[(i + j + n) % n] / 19; return [p.x, p.z, 1.6 + .45 * smooth(.03, .16, k)]; }); })();
// a place on the lane, k from 0 to 1: at(off) is a point that far to the left, u the way the bus goes, w the half width there
export const laneAt = k => { k = (k % 1 + 1) % 1; const n = LANEP.length, f = k * n, i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f), a = LANEP[i], b = LANEP[j], e = LANEP[(i + n - 1) % n], h = LANEP[(j + 1) % n], x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), dx = lerp(b[0] - e[0], h[0] - a[0], t), dz = lerp(b[1] - e[1], h[1] - a[1], t), l = Math.hypot(dx, dz), u = [dx / l, dz / l]; return { x, z, w: lerp(a[2], b[2], t), u, at: o => [x + u[1] * o, z - u[0] * o] }; };
const laneNear = (x, z) => { let m = 1e9, b = 0; for (let i = 0; i < 4200; i++) { const p = laneAt(i / 4200), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; b = i / 4200; } } return b; };
// bus stops: s is the place of the bus on the lane, x and z the shelter on the pavement, to the left of the bus
export const STOPS = [['shequ', 35, 36.1], ['library', 61.4, 34.6], ['guojia', 97.2, 23.6], ['library', 76.9, 38.2]].map(([id, x, z]) => { const k = laneNear(x, z), p = laneAt(k), [a, b] = p.at(p.w + 1.12); return { id, s: k * LANEC.getLength(), bx: p.x, bz: p.z, x: a, z: b, ry: Math.atan2(-p.u[1], p.u[0]), back: x === 76.9 }; });
// zebra crossings: u runs along the road, posts are the two amber beacons
export const ZEBRA_HALF = 1.5; export const ZEBRA = [55, 83].map(x => { let b = 0; for (let i = 1; i < AXIS.length; i++) if (AXIS[i][0] < x) b = i; const p = laneAt(laneNear(x, lerp(AXIS[b][1], AXIS[b + 1][1], (x - AXIS[b][0]) / (AXIS[b + 1][0] - AXIS[b][0])) - 1.4)), c = p.at(-HALFGAP), [u, v] = p.u; return { x: c[0], z: c[1], u: p.u, sig: x === 83, /* 83 has lights and a push button, 55 is a zebra with beacons */ posts: [-1, 1].map(s => [c[0] + u * s * 1.75 - v * s * 3.5, c[1] + v * s * 1.75 + u * s * 3.5]) }; });
// signed distance to the asphalt edge (minus on the road), kept on a .5-unit grid
const RG = { x: 12, z: 2, w: 220, d: 118 }, RD = (() => { const A = new Float32Array(RG.w * RG.d); for (let j = 0; j < RG.d; j++) for (let i = 0; i < RG.w; i++) { const x = RG.x + i * .5, z = RG.z + j * .5; let m = 99; for (const p of LANEP) { const a = x - p[0], b = z - p[1]; if (a > m + 3 || a < -m - 3) continue; const d = Math.sqrt(a * a + b * b) - p[2]; if (d < m) m = d; } A[j * RG.w + i] = m; } return A; })();
export const roadAt = (x, z) => { const a = (x - RG.x) * 2, b = (z - RG.z) * 2; if (a < 0 || b < 0 || a >= RG.w - 1 || b >= RG.d - 1) return 9; const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RG.w + i; return lerp(lerp(RD[k], RD[k + 1], u), lerp(RD[k + RG.w], RD[k + RG.w + 1], u), v); };
const flatD = (x, z, L) => { let m = 1e18; for (const s of L) { const u = s[2] - s[0], v = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * u + (z - s[1]) * v) / (u * u + v * v))), a = x - s[0] - u * t, b = z - s[1] - v * t, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); };
const LINES = PATHS.flatMap(p => p.slice(1).map((b, i) => [...p[i], ...b]));
const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); return [Math.hypot(x - a - u * t, z - b - v * t), a + u * t, b + v * t]; };
const nearLine = (x, z, L) => L.reduce((m, s) => { const r = seg(x, z, ...s); return r[0] < m[0] ? r : m; }, [1e9]);
// distance to the nearest path: right within 6 units of one, which is all the painting asks. Only the paths near each 8-unit square are looked at
let NEARL = null; const nearD = (x, z) => { const X = Math.floor((x - WORLD.x0) / 8), Z = Math.floor((z - WORLD.z0) / 8), k = Z * 64 + X; NEARL ||= []; return flatD(x, z, NEARL[k] ||= LINES.filter(s => flatD(WORLD.x0 + X * 8 + 4, WORLD.z0 + Z * 8 + 4, [s]) < 12)); };
for (const [x, z] of Object.values(SPOT)) { const n = nearLine(x, z + 4, LINES); LINES.push([x, z + 4, n[1], n[2]]); } // a small track to every landmark
const WAYS = PATHS.flatMap(p => p.slice(1).map((b, i) => [...p[i], ...b])); // main footpaths only: the land always carries them
const RL = CANAL.slice(1).map((b, i) => [...CANAL[i], ...b]);
// distance to the middle of the canal; 99 when it is far away or underground
const canalD = (x, z) => { if (x < -72 || x > 0 || z < -30 || z > 114) return 99; for (const [a, b] of [[CANAL[0], CANAL[1]], [CANAL[CANAL.length - 1], CANAL[CANAL.length - 2]]]) if ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1]) < 0 && Math.hypot(x - a[0], z - a[1]) < 12) return 99; return flatD(x, z, RL); };
const CG = { x: -72, z: -30, w: 146, d: 290 }; let CD = null; // the same on a half-unit grid, for everything that asks often
export const canalAt = (x, z) => { const a = (x - CG.x) * 2, b = (z - CG.z) * 2; if (a < 0 || b < 0 || a >= CG.w - 1 || b >= CG.d - 1) return 99; if (!CD) { CD = new Float32Array(CG.w * CG.d); for (let j = 0; j < CG.d; j++) for (let i = 0; i < CG.w; i++) CD[j * CG.w + i] = canalD(CG.x + i / 2, CG.z + j / 2); } const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * CG.w + i; return lerp(lerp(CD[k], CD[k + 1], u), lerp(CD[k + CG.w], CD[k + CG.w + 1], u), v); };

// level building plots in the Singapore half: [x, z, half width, half depth, surface]
export const FLAT = [[-93, -25.5, 10, 6, 'pave'], [-75, -27.5, 8, 5, 'pave'], [-67.5, 2.5, 8.5, 5, 'pave'], [-84, 71.5, 6, 7.5, 'pave'], [-63, 65, 5.2, 4.6, 'rubber'], [66, -18.5, 10.5, 6.5, 'pave'], [54, 28, 7, 6.5, 'pave'], [36, 13.5, 5.5, 3.6, 'pave'], [35, 32.9, 5.6, 1.9, 'pave'], [20, 12, 9, 6, 'pave'], [84, -13, 9.5, 7, 'pave'], [18, 38.6, 7.6, 5, 'pave'], [107, -8.5, 5.2, 4.6, 'pave'], [-90, -.7, 4, 3, 'pave'], [-106, -14, 5, 4, 'pave'], [66, -3.6, 1.9, 6.4, 'drive'], [-24.5, 22.4, 12.4, 2, 'track'],
  [48, 32.4, 6.8, 1.7, 'green'], [47.6, 43.1, 7.4, 1.7, 'green'], [61.4, 31.6, 4, 1.4, 'pave'], [78.2, 41.6, 3.2, 1.3, 'pave'], [94, 24, 1.5, 4.4, 'pave', 1.2], [83, 13.4, 7.6, 5.4, 'rubber', 1.2], [93.2, 15.6, 2, 2.2, 'pave', 1.2], [64.4, 17.2, 4.9, 4.9, 'pave'], [-91, -14.4, 6.1, 4.1, 'pave'], [-86.5, 47.4, 4.4, 3.4, 'pave'], [-95.5, 9.4, 5.2, 3.1, 'pave'], [-114, 60.6, 5.6, 5, 'pave'], [114, 5, 8.8, 5.6, 'pave'], [83, -61.2, 6, 5.2, 'pave'], [30, -68, 5.6, 5.6, 'pave'], [5, -52, 5.6, 5.4, 'pave'], [-24, -69, 7.6, 6.6, 'pave'], [56, -5, 7.8, 5.6, 'pave'], 
  [83, 24, 11.5, 7.5, 'green', 2], [76.6, 23.4, 4.4, 3.8, 'rubber', 1.2], [-97.6, 45, 6, 4.4, 'pave'], [-59, 89.4, 4.4, 2.6, 'pave', 2]];
const SOFT = q => q[4] === 'track' || q[4] === 'green'; // levelled, but no kerb of its own
const inside = (x, z, q) => { const a = Math.abs(x - q[0]) - q[2], b = Math.abs(z - q[1]) - q[3]; return a > 0 && b > 0 ? Math.sqrt(a * a + b * b) : Math.max(a, b); }; // signed distance to a plot edge
const plot = (x, z, q) => { const a = Math.abs(x - q[0]) - q[2], b = Math.abs(z - q[1]) - q[3]; return a > 0 ? b > 0 ? Math.sqrt(a * a + b * b) : a : b > 0 ? b : 0; };

const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
// the same noise along one row (y fixed): each corner value is worked out once, not once for every point
const rowNoise = y => { const j = Math.floor(y), g = y - j, v = g * g * (3 - 2 * g), A = new Map(); let I = null, a = 0, b = 0, c = 0, d = 0; const at = i => { let q = A.get(i); if (!q) A.set(i, q = [h2(i, j), h2(i, j + 1)]); return q; }; return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); if (i !== I) { I = i; const p = at(i), q = at(i + 1); a = p[0]; c = p[1]; b = q[0]; d = q[1]; } const m = a + (b - a) * u; return m + (c + (d - c) * u - m) * v; }; };
const rowFbm = y => { const a = rowNoise(y), b = rowNoise(y * 2.1), c = rowNoise(y * 4.3 + 7); return x => a(x) * .55 + b(x * 2.1 + 9) * .3 + c(x * 4.3) * .15; };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 7) * .15;

/* ---------- fields: height, land, path distance on a 1-unit grid ---------- */
const NX = WORLD.w + 1, NZ = WORLD.d + 1, HGT = new Float32Array(NX * NZ), HOME = new Float32Array(NX * NZ), LAND = new Float32Array(NX * NZ), PTH = new Float32Array(NX * NZ);
export function buildFields() {
  const spots = Object.values(SPOT);
  for (let j = 0; j < NZ; j++) { const Z = WORLD.z0 + j, shore = rowFbm(Z * .07), hill = rowFbm(Z * .045); for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + i, z = Z, k = j * NX + i;
    let e = 0; for (const [a, b, r] of DISC) e += Math.exp(-(Math.sqrt((x - a) * (x - a) + (z - b) * (z - b)) - r) / 4.5);
    let d = -4.5 * Math.log(Math.max(e, 1e-9)) + (shore(x * .07) - .5) * 9; // smooth union of discs, wobbly shore
    const pd = flatD(x, z, LINES); if (d > -5 && pd < 13) d = Math.min(d, lerp(-5, 9, smooth(4, 13 + (shore(x * .07) - .5) * 4, flatD(x, z, WAYS)))); // a footpath never runs into the sea
    const rv = roadAt(x, z); if (rv < 9 && d > -5) d = Math.min(d, lerp(-5, 9, smooth(3, 9, rv))); // nor does the road
    let sd = 1e18; for (const s of spots) sd = Math.min(sd, (x - s[0]) * (x - s[0]) + (z - s[1]) * (z - s[1])); sd = Math.sqrt(sd);
    // two heights: home (minus outside the part students can walk in) and the land that is drawn, which goes on in every direction
    let h = lerp(-4, 1.3, smooth(5, -5, d)), dip = h - 1.3;
    const inland = smooth(-3, -13, d), free = smooth(3, 13, pd) * smooth(8, 17, sd);
    h += inland * free * (hill(x * .045 + 3) * 8.5 - 1.2) * lerp(.42, 1, smooth(-20, -36, z));
    h += smooth(-22, -39, z) * smooth(2, -8, d) * 5.5;                       // the high north: 世界
    h -= 1.3 * smooth(10, 4, Math.abs(x - 43)) * smooth(-28, -36, z) * smooth(-55, -49, z); // a shallow cutting, so there is room to walk under the MRT line
    { const rd = canalD(x, z); if (rd < 13) h = lerp(1.3 + dip, h, smooth(6, 13, rd)); } // level ground along the canal; the channel itself is cut below, in land()
    let H = h - dip;
    for (const [a, b, r] of POND) { const s = smooth(r - 2.2, r + 1.2, Math.hypot(x - a, z - b) + (noise(x * .3, z * .3) - .5) * 2); h = lerp(z < -35 ? h - 1.6 : -1.5, h, s); H = lerp(z < -35 ? H - 1.6 : -1.5, H, s); }
    const ro = roadAt(x, z); if (ro < 8) { const s = smooth(3, 8, ro); h = lerp(1.3, h, s); H = lerp(1.3, H, s); }
    for (const q of FLAT) { const o = plot(x, z, q), s = q[5] || 3.5; if (o < s && d < 5) { const t = smooth(0, s, o); h = lerp(1.3, h, t); H = lerp(1.3, H, t); } }
    HGT[k] = H; HOME[k] = h; LAND[k] = d; PTH[k] = pd;
  } }
}
const bil = (A, x, z) => {
  const fx = clamp(x - WORLD.x0, 0, NX - 1.001), fz = clamp(z - WORLD.z0, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  return lerp(lerp(A[k], A[k + 1], u), lerp(A[k + NX], A[k + NX + 1], u), v);
};
// heights exactly as the land is drawn (triangles of STEP), so feet, benches and wheels meet the picture and not a smoother sum
const STEP = 1.25, MX = Math.ceil(WORLD.w / STEP) + 2, MZ = Math.ceil(WORLD.d / STEP) + 2, LANDH = new Float32Array(MX * MZ), HOMEH = new Float32Array(MX * MZ); let landed = false; const land = () => { landed = true; for (let j = 0; j < MZ; j++) for (let i = 0; i < MX; i++) { { const x = WORLD.x0 + i * STEP, z = WORLD.z0 + j * STEP; LANDH[j * MX + i] = canalD(x, z) < CANAL_W.wall + .85 ? -.45 : bil(HGT, x, z); } HOMEH[j * MX + i] = bil(HOME, WORLD.x0 + i * STEP, WORLD.z0 + j * STEP); } };
const onLand = A => (x, z) => {
  if (!landed) land();
  const fx = clamp((x - WORLD.x0) / STEP, 0, MX - 1.001), fz = clamp((z - WORLD.z0) / STEP, 0, MZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * MX + i, b = A[k + 1], c = A[k + MX];
  if (u + v < 1) { const a = A[k]; return a + (b - a) * u + (c - a) * v; } const d = A[k + MX + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v);
};
const drawn = onLand(LANDH), dryAt = onLand(HOMEH);
export const groundAt = (x, z) => { const c = canalAt(x, z); return c < CANAL_W.wall ? -.45 : c < CANAL_W.walk ? Math.max(CANAL_W.top, drawn(x, z)) : drawn(x, z); }; // beside the water the feet are on the concrete edge, not on the soil under it
// the part students can walk in: above .16 inside it, minus outside. The hedge of js/townland.js stands on this line
export const homeAt = (x, z) => canalAt(x, z) < CANAL_W.foot ? -1.7 : dryAt(x, z);
export const pathAt = (x, z) => bil(PTH, x, z);
// bridges and platforms: {x, z, w, d, y, arch, turn}
export const DECKS = [
  { x: -55, z: -5, w: 12.4, d: 3.8, y: 1.42, arch: .32, turn: -.2 }, { x: -27.3, z: 44.1, w: 11.6, d: 3.8, y: 1.42, arch: .32, turn: .36 }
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
export const PAD = { at: null }; // solid.js tells how high thin things lie on the land: mats, paving, courts
export const floorAt = (x, z, y = 99) => {
  const hm = homeAt(x, z), g = (hm < .16 ? hm : groundAt(x, z)) + (PAD.at ? PAD.at(x, z) : 0), d = deckAt(x, z); let best = d > g && d < y + .9 ? d : g;
  for (const S of WALKS) { if ((x - S.x) ** 2 + (z - S.z) ** 2 > S.r * S.r) continue;
    for (const q of S.w) { const [t, o] = along(x, z, q); if (t < 0 || t > 1 || o > q[4]) continue; const h = q[5] + (q[6] - q[5]) * t; if (h > best && (h < y + .9 || h - g < 2.6)) best = h; } // low undersides count as a wall
    if (y < 90) for (const q of S.k) { const [t, o] = along(x, z, q); if (t < -.02 || t > 1.02 || o > .3) continue; const h = q[4] + (q[5] - q[4]) * t; if (y > h - .8 && y < h + .95) best = Math.max(best, h + 1.05); } }
  return best;
};

/* ---------- textures made from the fields ---------- */
const half = T.DataUtils.toHalfFloat;
let paintData, paintTex, edgeTex; const PW = 140, PD = 105;
export async function buildTextures(rest) { // rest: called about every 14 ms, so the start card keeps moving
  let t0 = performance.now(); const pause = async () => { await rest(); t0 = performance.now(); };
  const f = new Uint16Array(NX * NZ * 4);
  const spots = Object.values(SPOT), one = half(1); let patchy = null;
  for (let k = 0; k < NX * NZ; k++) {
    const x = WORLD.x0 + k % NX, z = WORLD.z0 + (k / NX | 0), cn = canalAt(x, z), h = cn < 2.8 ? -.45 : HGT[k]; if (k % NX === 0) patchy = rowFbm(z * .09); if (h <= .75) { f[k * 4] = half(h); f[k * 4 + 2] = half(PTH[k]); f[k * 4 + 3] = one; continue; }
    const grass = (cn < 5.8 ? 0 : 1) * smooth(z > -34 ? 1.9 : 1.2, z > -34 ? 2.9 : 2.6, PTH[k]) * (x > -38.5 && x < -10.5 && z > 19 && z < 25.5 ? 0 : 1) * smooth(.75, 1.15, h) * smooth(.15, .45, patchy(x * .09 + 4)) * (spots.some(s => (x - s[0]) ** 2 + (z - s[1] - 1.5) ** 2 < 51.84) || (x > -41 && x < 2 && z > -9 && z < 20) || roadAt(x, z) < 1.9 || FLAT.some(q => plot(x, z, q) < .4) ? 0 : 1);
    f.set([half(h), half(grass), half(PTH[k]), one], k * 4);
  }
  const ft = new T.DataTexture(f, NX, NZ, T.RGBAFormat, T.HalfFloatType); ft.minFilter = ft.magFilter = T.LinearFilter; ft.needsUpdate = true; U.field.value = ft;

  // painted ground, 4 texels a unit
  const S = 6, W = WORLD.w * S, D = WORLD.d * S, px = new Uint8Array(W * D * 4);
  const col = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const g1 = col('#879f68'), g2 = col('#b4bf7d'), g3 = col('#5f896b'), sand = col('#c9c3ab'), wet = col('#a5a48f'), stone = col('#ead9b8'), stone2 = col('#d9c3a0'), edge = col('#a8a795'), rock = col('#b9b2a2'), court = col('#eab99b'), court2 = col('#f3cbb0'), deep = col('#719e98'), slab = col('#f0dfc3'), slab2 = col('#e6cfae'), joint = col('#cdb692'), kerb = col('#fff8e8'), canal = col('#bfbdab'), canal2 = col('#cfc3ab'), con = col('#b7bab8'), conE = col('#969a97'), rub = col('#f0836a'), rub2 = col('#55b9b3'), rub3 = col('#f6c659'), mown = col('#8da373'), mown2 = col('#a4b281'), tar = col('#6d7074'), track = col('#dd6b52');
  let R = 0, Gn = 0, Bl = 0; const over = (c, t) => { R += (c[0] - R) * t; Gn += (c[1] - Gn) * t; Bl += (c[2] - Bl) * t; }, under = (c, t) => { R = c[0] + (R - c[0]) * t; Gn = c[1] + (Gn - c[1]) * t; Bl = c[2] + (Bl - c[2]) * t; };
  for (let j = 0; j < D; j++) { if (rest && performance.now() - t0 > 14) await pause();
    const z = WORLD.z0 + (j + .5) / S, nA = rowFbm(z * .065), nB = rowFbm(z * .06), nM = rowNoise(z * 1.7), nW = rowNoise(z * .8), near = FLAT.filter(q => !SOFT(q) && Math.abs(z - q[1]) - q[3] <= .5), mz = ((z % 1.5 + 1.5) % 1.5 < .09), bz = Math.floor(z / 1.5);
    for (let i = 0; i < W; i++) {
    const x = WORLD.x0 + (i + .5) / S, h = groundAt(x, z), m = nM(x * 1.7); let o4 = (j * W + i) * 4;
    if (h <= -2.2) { R = deep[0]; Gn = deep[1]; Bl = deep[2]; } else { // the deep sea is one colour
    const p = pathAt(x, z), n = nA(x * .065), wob = (nW(x * .8) - .5) * .7;
    if (h + wob * .5 > .55) { // above the beach
      R = g1[0]; Gn = g1[1]; Bl = g1[2]; over(g2, smooth(.35, .7, n)); over(g3, smooth(.55, .8, nB(x * .06 + 20)) * .7); over(g2, smooth(.7, .9, m) * .35);
      const sx = groundAt(x + .8, z) - groundAt(x - .8, z), sz = groundAt(x, z + .8) - groundAt(x, z - .8), slope = Math.sqrt(sx * sx + sz * sz) / 1.6; if (slope > .85) over(rock, smooth(.85, 1.3, slope) * .8);
    } under(sand, smooth(.55, 1.05, h + wob * .5)); under(wet, smooth(-.05, .4, h));
    under(deep, smooth(-2.2, -.2, h));
    if (h > .3) {
      for (const q of near) { if (Math.abs(x - q[0]) - q[2] > .5) continue; const o = plot(x, z, q); if (o > .5) continue; const e = smooth(.5, .1, o), a = x - q[0], b = z - q[1];
        let t = q[4] === 'lawn' ? (Math.abs(a) < 1.5 ? slab : Math.floor(b / 1.4) % 2 ? mown : mown2) : q[4] === 'rubber' ? (Math.sqrt((a + 1) * (a + 1) + b * b) < 2 ? rub3 : Math.sin(a * .9 + Math.sin(b) * 1.1) > .1 ? rub : rub2) : ((x % 1.5 + 1.5) % 1.5 < .09 || mz) ? joint : (Math.floor(x / 1.5) + bz) % 2 ? slab : slab2; if (q[4] !== 'lawn' && o > .15) t = kerb; over(t, e); }
      if (z > -34 || x < -46) { // paved footpath: slabs, a coloured edge strip and a pale kerb
        const q = p < 2.8 ? nearD(x, z) : p; if (q < 1.95) {
        over(conE, smooth(1.82, 1.74, q)); over(con, smooth(1.7, 1.62, q)); }
      } else if (p + wob < 1.75) {
      // rounded cobbles along the path
      const cx = x * 1.15 + (Math.floor(z * 1.15) % 2) * .5, fx = cx - Math.floor(cx) - .5, fz = z * 1.15 - Math.floor(z * 1.15) - .5, cob = smooth(.5, .36, Math.sqrt(fx * fx + fz * fz));
      over(mix(edge, mix(stone, stone2, h2(Math.floor(cx), Math.floor(z * 1.15))), .45 + cob * .55), smooth(1.75, 1.25, p + wob)); }
      if (x > -41 && x < 2 && z > -9 && z < 20) { const e = smooth(0, 1.2, Math.min(x + 41, 2 - x, z + 9, 20 - z) + wob); over((Math.floor(x / 1.5) + bz) % 2 ? court : court2, e * .95); }
      { const r = roadAt(x, z); if (r < 1.7) { over(con, smooth(1.6, 1.46, r)); over(tar, smooth(.08, -.08, r)); } }
    } }
    const v = .955 + m * .05 + h2(i, j) * .03; px[o4] = Math.min(255, R * v); px[o4 + 1] = Math.min(255, Gn * v); px[o4 + 2] = Math.min(255, Bl * v); px[o4 + 3] = 255;
  } }
  const gt = new T.DataTexture(px, W, D); gt.colorSpace = T.SRGBColorSpace; gt.minFilter = T.LinearMipmapLinearFilter; gt.magFilter = T.LinearFilter; gt.generateMipmaps = true; gt.anisotropy = 4; gt.needsUpdate = true; U.ground.value = gt;

  // sharp edges: distance to the nearest path and to the nearest plot, 3 texels a unit; the ground shader draws every kerb from these, so edges stay clean at any zoom
  const E = 3, ew = WORLD.w * E, ed = WORLD.d * E, ef = new Uint16Array(ew * ed * 4);
  const nine = half(9);
  for (let j = 0; j < ed; j++) { if (rest && performance.now() - t0 > 14) await pause(); const z = WORLD.z0 + (j + .5) / E, near = FLAT.filter(q => !SOFT(q) && Math.abs(z - q[1]) - q[3] < 9); for (let i = 0; i < ew; i++) {
    const x = WORLD.x0 + (i + .5) / E, p = pathAt(x, z), k = (j * ew + i) * 4; let sd = 9, pv = 9; for (const q of near) { if (Math.abs(x - q[0]) - q[2] >= 9) continue; const d = inside(x, z, q); if (d < sd) sd = d; if (d < pv && (q[4] === 'pave' || q[4] === 'drive')) pv = d; }
    ef[k] = half(p < 4 ? nearD(x, z) : p); ef[k + 1] = sd === 9 ? nine : half(sd); ef[k + 2] = pv === 9 ? nine : half(pv); ef[k + 3] = half(roadAt(x, z));
  } }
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

/* ---------- heights and pictures handed over as they are: from the helper (world_paint.js) or from the last visit (kept.js) ---------- */
export const landOut = () => ({ hgt: HGT, home: HOME, lnd: LAND, pth: PTH, field: U.field.value.image.data, ground: U.ground.value.image.data, edge: edgeTex.image.data });
export const heightsIn = o => { HGT.set(o.hgt); HOME.set(o.home); LAND.set(o.lnd); PTH.set(o.pth); landed = false; };
export const tables = () => JSON.parse(JSON.stringify({ SPOT, FLAT }));
export const sameHeights = o => { for (let i = 0; i < HGT.length; i++) if (HGT[i] !== o.hgt[i] || HOME[i] !== o.home[i] || PTH[i] !== o.pth[i]) return false; return true; };
let pics = null; const touches = []; export const touchField = f => { touches.push(f); f(); }; // a place that changes the grass picture does it through here, so it is done again when the picture arrives later
export function picturesIn(o) { // the first call makes the pictures (empty when nothing is ready yet), a later call fills them
  if (!pics) { const N = NX * NZ * 4, W = WORLD.w, D = WORLD.d, f = new T.DataTexture(o?.field || new Uint16Array(N), NX, NZ, T.RGBAFormat, T.HalfFloatType), g = new T.DataTexture(o?.ground || new Uint8Array(W * D * 144), W * 6, D * 6), e = new T.DataTexture(o?.edge || new Uint16Array(W * D * 36), W * 3, D * 3, T.RGBAFormat, T.HalfFloatType);
    f.minFilter = f.magFilter = e.minFilter = e.magFilter = g.magFilter = T.LinearFilter; g.colorSpace = T.SRGBColorSpace; g.minFilter = T.LinearMipmapLinearFilter; g.generateMipmaps = true; g.anisotropy = 4; pics = { f, g, e }; paintData = new Uint8Array(PW * PD * 4); paintTex = new T.DataTexture(paintData, PW, PD); paintTex.minFilter = paintTex.magFilter = T.LinearFilter; }
  if (o) { pics.f.image.data = o.field; pics.g.image.data = o.ground; pics.e.image.data = o.edge; pics.f.needsUpdate = pics.g.needsUpdate = pics.e.needsUpdate = true; } U.field.value = pics.f; U.ground.value = pics.g; edgeTex = pics.e; U.paint.value = paintTex; paintTex.needsUpdate = true; if (o) touches.forEach(f => f());
}

/* ---------- meshes ---------- */
const uni = extra => ({ uTime: U.time, uBend: U.bend, uFocus: U.focus, uEye: U.eye, uPaint: U.paint, uNight: U.night, uWind: U.wind, uAir: U.air, uField: U.field, uGround: U.ground, uTint: U.tint, ...extra });
const FOG = { fogColor: { value: new T.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };

export function buildLand(scene, ramp) {
  // Keep the foreground clear; distant surfaces converge on the animated sky horizon.
  if (scene.fog) { scene.fog.near = 65; scene.fog.far = 220; }
  // terrain in tiles so that off-screen ground is skipped
  const mat = new T.MeshLambertMaterial({ map: U.ground.value }); patch(mat, { ground: 1 });
  const C3 = h => ({ value: new T.Color(h) }), before = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    before(s); Object.assign(s.uniforms, { uEdge: { value: edgeTex }, uWetG: U.wetGround, cCon: C3('#b7bab8'), cConE: C3('#969a97'), cKerb: C3('#eee5ce'), cDrain: C3('#a5a698'), cStrip: C3('#cf967f'), cSlab: C3('#d9cbb2'), cSlab2: C3('#c8bea9'), cJoint: C3('#a7a08e'), cTrack: C3('#c9503c'), cTar: C3('#6d7074') });
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D uEdge; uniform float uWetG; uniform vec3 cCon, cConE, cKerb, cDrain, cStrip, cSlab, cSlab2, cJoint, cTrack, cTar;
      float band(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
      void main() {`).replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 g_ = vWp.xz; vec4 e_ = texture2D(uEdge, wuv(g_)); float w_ = clamp(length(fwidth(g_)) * .5, .006, .6), dry_ = smoothstep(.35, .5, vWp.y), q_ = e_.r; vec3 c_ = diffuseColor.rgb;
        vec2 t_ = g_ * .8, f_ = abs(fract(t_ - .5) - .5) / .8, i_ = floor(t_); float r_ = fract(sin(dot(i_, vec2(12.99, 78.23))) * 437.58), j_ = 1. - smoothstep(.03 - w_, .03 + w_, min(f_.x, f_.y));
        vec3 sl_ = mix(cSlab, cSlab2, mix(r_, .5, smoothstep(.15, .5, w_))); sl_ = mix(sl_, cJoint, j_ * .8 * (1. - smoothstep(.1, .4, w_)));
        c_ = mix(c_, sl_, smoothstep(.15 + w_, .15 - w_, e_.b) * dry_);
        // plot kerbs, left out where a path runs in
        c_ = mix(c_, cKerb, band(e_.g, .06, .42, w_) * smoothstep(1.5 - w_, 1.5 + w_, q_) * dry_);
        // plain concrete: poured in one piece, a little uneven in tone
        float n1_ = sin(g_.x * .9 + 1.7 * sin(g_.y * .63)) * sin(g_.y * .8 + 1.3 * sin(g_.x * .47)), n2_ = fract(sin(dot(floor(g_ * 14.), vec2(12.99, 78.23))) * 437.58) - .5; vec3 con_ = cCon * (1. + .030 * n1_ + .035 * n2_ * (1. - smoothstep(.02, .08, w_)));
        // footpath: concrete with a thin darker edge against the grass. Not on the parade square, not in the world region
        vec2 cq_ = abs(g_ - vec2(-19.5, 5.5)) - vec2(21.5, 14.5); float on_ = dry_ * max(step(-34., g_.y), step(g_.x, -46.)) * smoothstep(-1.2, .1, max(cq_.x, cq_.y)), out_ = smoothstep(.0, .1 + w_, e_.g);
        float pa_ = smoothstep(1.72 + w_, 1.72 - w_, q_) * on_ * mix(1., out_, step(1.24, q_)); c_ = mix(c_, cConE, band(q_, 1.66, 1.80, w_) * on_ * out_);
        c_ = mix(c_, con_, smoothstep(1.68 + w_, 1.68 - w_, q_) * step(.5, pa_)); c_ *= 1. - .34 * uWetG * pa_;
        // running track: red rubber, rounded ends, four white lanes
        vec2 k_ = abs(g_ - vec2(-24.5, 22.4)) - vec2(12.4, 2.) + .9; float d_ = length(max(k_, 0.)) + min(max(k_.x, k_.y), 0.) - .9, z_ = g_.y - 20.4;
        if (d_ < .3) { vec3 tr_ = cTrack; float l_ = abs(fract(z_ - .5) - .5); tr_ = mix(tr_, cKerb, 1. - smoothstep(.045 - w_, .045 + w_, l_) ); tr_ = mix(tr_, cKerb, smoothstep(-.12 - w_, -.12 + w_, d_)); c_ = mix(c_, tr_, smoothstep(w_, -w_, d_) * dry_); }
        // the road: asphalt, and a strip of pavement on both sides. Kerbs and paint are real shapes in js/singapore.js
        if (e_.a < 2.2) { float o_ = smoothstep(1.2, 1.3, q_) * smoothstep(.0, .1, e_.b); c_ = mix(c_, cConE, band(e_.a, 1.46, 1.60, w_) * o_); c_ = mix(c_, con_ * (1. - .34 * uWetG), smoothstep(1.48 + w_, 1.48 - w_, e_.a));
          float n_ = fract(sin(dot(floor(g_ * 9.), vec2(12.99, 78.23))) * 437.58); c_ = mix(c_, cTar * (1. - .38 * uWetG) * (.97 + .06 * n_ * (1. - smoothstep(.03, .12, w_))), smoothstep(.05 + w_, .05 - w_, e_.a)); }
        diffuseColor.rgb = c_; }`);
  };
  const step = STEP, tile = 35;
  for (let tz = WORLD.z0; tz < WORLD.z0 + WORLD.d; tz += tile) for (let tx = WORLD.x0; tx < WORLD.x0 + WORLD.w; tx += tile) {
    const n = tile / step, pos = [], uv = [], nor = [], idx = []; let top = -9;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = tx + i * step, z = tz + j * step, y = drawn(x, z); top = Math.max(top, y); pos.push(x, y, z); uv.push((x - WORLD.x0) / WORLD.w, (z - WORLD.z0) / WORLD.d);
      const v = new T.Vector3(drawn(x - 1, z) - drawn(x + 1, z), 2, drawn(x, z - 1) - drawn(x, z + 1)).normalize(); nor.push(v.x, v.y, v.z);
    }
    if (top < -2.2) continue;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 8;
    const m = new T.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }

  // canal and pond share one painted sheet, hidden under the land everywhere else
  const wg = new T.PlaneGeometry(210, 170, 28, 22).rotateX(-Math.PI / 2);
  const water = new T.Mesh(wg, new T.ShaderMaterial({
    fog: true, uniforms: { ...uni(), ...FOG },
    vertexShader: `${GLSL.uni} varying vec3 vWp; varying float vFogDepth; void main(){ vec4 wp = modelMatrix * vec4(position, 1.); wp.y += .018 * sin(uTime * .65 + wp.x * .22) ; vWp = wp.xyz; ${GLSL.bend} vec4 mv = viewMatrix * wp; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${GLSL.uni} ${GLSL.ink} uniform sampler2D uField; uniform vec3 fogColor, uTint; uniform float fogNear, fogFar; varying float vFogDepth;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      void main(){
        vec2 p = vWp.xz; float w = n2(p * .16 + uTime * .045) + n2(p * .31 - uTime * .035); vec2 uv = wuv(p);
        float inb = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        float dep = mix(4., -texture2D(uField, clamp(uv, 0., 1.)).r, inb);
        // Linear colours: jade shallows, quieter blue-green depth, warm reflected sky.
        vec3 c = mix(vec3(.34,.55,.43), vec3(.13,.36,.35), smoothstep(.08, 1.6, dep));
        c = mix(c, vec3(.085,.235,.28), smoothstep(1.6, 4.2, dep));
        float fres = pow(1. - max(normalize(uEye - vWp).y, 0.), 3.);
        c = mix(c, vec3(.48,.65,.65), fres * .32); c += (w - 1.) * .025;
        float line = abs(n2(p * vec2(.22, .65) + vec2(uTime * .055, 0.)) - .5);
        c += vec3(.10,.12,.10) * (1. - smoothstep(.012,.032,line)) * smoothstep(.9,1.4,w) * .35;
        // A single narrow waterline, stable enough to read the beach silhouette.
        float shore_ = (1. - smoothstep(.025,.22,dep)) * step(-.08,dep);
        c = mix(c, vec3(.76,.79,.66), shore_ * .72);
        c *= uTint; c = inkwash(c, p); c = mix(c, c * vec3(.32,.42,.66), uNight * .75);
        c = mix(c, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
        gl_FragColor = vec4(lookTone(c), 1.);
        #include <colorspace_fragment>
       }`
  }));
  water.position.set(0, 0, 18); water.frustumCulled = false; scene.add(water);
}

export function buildSky(scene) {
  const u = { ...uni(), uCity: U.city, top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Vector3(.4, .5, -.6) }, sunC: { value: new T.Color() } };
  const m = new T.Mesh(new T.SphereGeometry(400, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: `varying vec3 vP, vWp; void main(){ vWp = position; vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `${GLSL.uni} ${GLSL.ink} uniform vec3 top, mid, low, sun, sunC; uniform float uCity; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      float fb(vec2 p){ return n2(p)*.60 + n2(p*2.03+3.)*.28 + n2(p*4.1+7.)*.12; }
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
        vec3 top_ = mix(top, vec3(.30,.53,.62), .38 * (1. - uNight));
        vec3 mid_ = mix(mid, vec3(.56,.73,.75), .30 * (1. - uNight));
        vec3 c = mix(low, mid_, smoothstep(-.01, .18, y)); c = mix(c, top_, smoothstep(.12, .65, y));
        float ca = max(dot(d, normalize(sun)), 0.); c += sunC * (pow(ca, 260.) * .65 + pow(ca, 22.) * .12 + pow(ca, 4.) * .055);
        if (uNight > .01 && y > 0.) { vec2 g = d.xz / (y + .35) * 46.; float s = step(.985, h(floor(g))) * smoothstep(.35, .0, length(fract(g) - .5)); c += s * uNight * (.6 + .4 * sin(uTime * 2. + h(floor(g)) * 40.)); }
        if (y > .02) { vec2 q = d.xz / (y + .28) * 1.05 + uTime * .003; float f = fb(q * 1.5), g = fb(q * 1.5 + vec2(.08, -.10)); // painted puffy clouds, lit from one side
          float k = smoothstep(.46, .59, f) * smoothstep(.02, .16, y); vec3 cl = mix(mix(mid_, vec3(.55,.61,.70), .55), vec3(1.,.94,.81), smoothstep(-.03, .08, f - g + .02)); c = mix(c, cl * mix(1., .38, uNight), k * .88); }
        vec2 nd = normalize(d.xz + .0001); float M = max(smoothstep(.84, .97, dot(nd, normalize(vec2(30., -150.) - uFocus.xz))), smoothstep(-16., -46., uFocus.z) * smoothstep(.1, .5, -nd.y)); // mountains only behind the world region
        for (int i = 0; i < 3; i++) { float fi = float(i), sc = 2.6 + fi * 1.4;                    // far ink mountains in mist
          vec2 q = vec2(cos(a), sin(a)) * sc + fi * 11.; float r = -.05 + M * .15 - fi * .034 + (fb(q * 1.3) - .45) * (.2 - fi * .045);
          float k = smoothstep(r + .004, r - .004, y); vec3 mt = mix(vec3(.52,.66,.70), vec3(.40,.58,.56), fi * .5) * mix(1., .3, uNight); c = mix(c, mix(low, mt, smoothstep(-.02, r, y) * (.34 + fi * .13)), k * M); }
        float city = smoothstep(.2, .75, nd.x) * uCity, S = 1. - M;
        if (y < .26 && S > .01) { row(c, a, y, 74., .035, mix(.05, .15, city), vec3(.70,.82,.88), .55 * S, city); row(c, a, y, 52., .02, mix(.06, .07, city), vec3(.86,.86,.84), .72 * S, 0.); row(c, a, y, 38., .0, .055, vec3(1.), .9 * S, 0.);
          float tl = -.012 + .03 * fb(nd * 17.) ; c = mix(c, mix(low, vec3(.36,.62,.40) * mix(1., .3, uNight), .8), smoothstep(tl + .003, tl - .003, y) * S); }
        c = mix(low, c, smoothstep(-.05, .03, y)); gl_FragColor = vec4(lookTone(c), 1.);
        #include <colorspace_fragment>
      }`
  }));
  m.frustumCulled = false; m.renderOrder = -10; scene.add(m); return { mesh: m, u };
}

// Grass and flowers live in a square that wraps around the player, so a small number of blades covers the whole island.
// Where somebody has just walked the grass lies down, and stands up again in about three seconds: four places, each x, z and how far it is still down.
const TRAIL = [0, 1, 2, 3].map(() => new T.Vector3(1e5, 1e5, 0)); let lastT = 0;
export function treadGrass(dt, pos, walking) { for (const q of TRAIL) q.z = Math.max(0, q.z - dt / 3.2); const l = TRAIL[lastT]; if (walking && Math.hypot(l.x - pos.x, l.y - pos.z) > .85) { lastT = (lastT + 1) % 4; TRAIL[lastT].set(pos.x, pos.z, 1); } }
export function buildMeadow(scene, blades, flowers) {
  const make = (geom, count, S, vert, frag) => {
    const g = new T.InstancedBufferGeometry(); for (const k in geom.attributes) g.setAttribute(k, geom.attributes[k]); if (geom.index) g.setIndex(geom.index);
    const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) o.set([rnd() * S, rnd() * S, rnd(), rnd()], i * 4);
    g.setAttribute('off', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
    const m = new T.Mesh(g, new T.ShaderMaterial({
      side: T.DoubleSide, fog: true, uniforms: { ...uni(), ...FOG, uTrail: { value: TRAIL } }, vertexShader: `${GLSL.uni} uniform vec3 uTrail[4]; uniform sampler2D uField, uGround; attribute vec4 off; varying vec3 vWp, vC; varying float vFogDepth;
        vec2 wuv(vec2 p){ return (p - vec2(${WORLD.x0}., ${WORLD.z0}.)) / vec2(${WORLD.w}., ${WORLD.d}.); }
        void main(){ const float S = ${S.toFixed(1)}; vec2 c = uFocus.xz; vec2 p = c + mod(off.xy - c, S) - S * .5; vec2 uv = wuv(p); vec4 f = texture2D(uField, uv); if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) > 1.) f.g = 0.; /* no grass beyond the land: far places have floors and paving of their own */
          float away = length(p - c), fade = (1. - smoothstep(S * .36, S * .5, away)); ${vert}
          vWp = wp.xyz; ${GLSL.bend} vec4 mv = viewMatrix * wp; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `${GLSL.uni} ${GLSL.ink} uniform vec3 fogColor, uTint; uniform float fogNear, fogFar; varying vec3 vC; varying float vFogDepth;
        void main(){ vec3 c = vC; ${frag}
          c = inkwash(c * uTint, vWp.xz); c = mix(c, c * vec3(.38,.46,.67), uNight * .65);
          gl_FragColor = vec4(lookTone(mix(c, fogColor, smoothstep(fogNear, fogFar, vFogDepth))), 1.);
          #include <colorspace_fragment>
        }`
    }));
    m.frustumCulled = false; scene.add(m); return m;
  };
  // A tuft: six fine, leaning blades; density comes from footprint, not more instances.
  const p = [], ix = []; for (let b = 0; b < 6; b++) { const a = b * 1.31 + .4, r = .095, w = .055, h = .22 + (b % 3) * .065, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = -Math.sin(a) * w, dz = Math.cos(a) * w, l = 1 + r * 2.4, k = p.length / 3;
    p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 1.35 - dx * .45, h * .66, z * 1.35 - dz * .45, x * 1.35 + dx * .45, h * .66, z * 1.35 + dz * .45, x * (l + 1.1), h, z * (l + 1.1)); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute(p, 3)); tuft.setIndex(ix);
  const sway = `float t = position.y * position.y; vec2 push = p - c; float near = (1. - smoothstep(.2, 1.5, length(push))) ; vec2 bendv = normalize(push + .001) * near * 1.5 + uWind * vec2(.32 * sin(uTime * 1.7 + p.x * .35 + p.y * .2) + .14, .16 * cos(uTime * 1.3 + p.y * .4));
      for (int i = 0; i < 4; i++) { vec2 e_ = p - uTrail[i].xy; float d_ = length(e_), k_ = (1. - smoothstep(.15, .95, d_)) * smoothstep(0., .55, uTrail[i].z); bendv += e_ / max(d_, .05) * k_ * 2.6; near = max(near, k_ * 1.35); } // trodden grass
      float roll = gustAt(p); bendv += vec2(.93, .37) * roll * (2.3 + .5 * sin(uTime * 4. + off.w * 6.)); // the same gusts that move the trees run over the grass in waves`;
  const grass = make(tuft, blades, 50, `float s = f.g * fade * step(.08, f.g) * (.80 + off.z * .5); float an = off.w * 6.283; mat2 R = mat2(cos(an), sin(an), -sin(an), cos(an)); ${sway}
      vec3 q = position * s; q.xz = R * q.xz; vec4 wp = vec4(p.x + q.x + bendv.x * t * s, f.r + q.y * (1. - min(near * .55, .8) - roll * .16) - .02, p.y + q.z + bendv.y * t * s, 1.);
      vec3 gc = texture2D(uGround, uv).rgb;
      // SRGBColorSpace makes this unsigned-byte DataTexture use hardware sRGB decoding in WebGL2.
      vC = mix(gc * vec3(.70,.79,.77), gc * vec3(1.12,1.08,.92), clamp(position.y * 2.8, 0., 1.)) * (.95 + off.z * .10) * (1. + roll * .42 * clamp(position.y * 4., 0., 1.));`, ''); // bent blades show their paler side
  // a flower: stem plus five round petals
  const fp = [], fc = []; const tri = (a, b, c, k) => { fp.push(...a, ...b, ...c); fc.push(k, k, k); };
  tri([-.012, 0, 0], [.012, 0, 0], [0, .42, 0], 0); for (let i = 0; i < 5; i++) { const a = i * 1.2566, b = a - .5, e = a + .5, P = (x, r, y) => [Math.cos(x) * r, .42 + y, Math.sin(x) * r]; tri([0, .42, 0], P(b, .1, .03), P(a, .17, .05), 1); tri([0, .42, 0], P(a, .17, .05), P(e, .1, .03), 1); }
  tri([-.045, .455, -.03], [.045, .455, -.03], [0, .455, .05], 2); tri([-.045, .456, .03], [0, .456, -.05], [.045, .456, .03], 2);
  const fl = new T.BufferGeometry(); fl.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fl.setAttribute('part', new T.Float32BufferAttribute(fc, 1));
  const flower = make(fl, flowers, 50, `float patchy = step(.52, fract(sin(dot(floor(p / 7.), vec2(12.99, 78.23))) * 43758.5)); float s = step(.25, f.g) * fade * (.8 + off.z * .7) * patchy; ${sway}
      vec4 wp = vec4(p.x + position.x * s + bendv.x * t * s, f.r + position.y * s * (1. - near * .5), p.y + position.z * s + bendv.y * t * s, 1.);
      float hue = fract(sin(dot(floor(p / 7.), vec2(39.3, 11.1))) * 7531.7) + off.w * .18; vec3 pet = hue < .28 ? vec3(1.,.93,.86) : hue < .5 ? vec3(1.,.55,.50) : hue < .72 ? vec3(1.,.78,.26) : hue < .92 ? vec3(.72,.58,.95) : vec3(.98,.62,.78);
      vC = part < .5 ? vec3(.25,.5,.2) : part < 1.5 ? pet * pet : vec3(1.,.72,.15);`, '');
  flower.material.vertexShader = flower.material.vertexShader.replace('attribute vec4 off;', 'attribute vec4 off; attribute float part;');
  return { grass, flower };
}
