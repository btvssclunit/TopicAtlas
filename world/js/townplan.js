// The plan of the town around the walking area: where the roads, the MRT line and the hill are. Pure arithmetic: no scene, nothing drawn.
// js/townland.js draws it; js/traffic.js gives these roads to the one kerb rule, so nobody can ever stand on them.
import { T, WORLD } from './core.js?v=12300216';
import { noise } from './world.js?v=12300216';
const { hypot, min, max } = Math; export const Y0 = 1.3, REACH = 330;
export const curve = (L, shut) => { const c = new T.CatmullRomCurve3(L.map(a => new T.Vector3(a[0], a[2] ?? 0, a[1])), shut, 'centripetal'); c.arcLengthDivisions = 600; return c; };

// roads: points, closed, half width of the asphalt. The first goes round the walking area, outside its hedge
export const ROADS = [
  { L: [[-60, 114], [-128, 95], [-141, 66], [-140, 30], [-133, 0], [-141, -30], [-147, -60], [-148, -98], [-127, -115], [-60, -115], [0, -106], [60, -101], [104, -94], [130, -72], [149, -36], [150, 0], [150, 40], [150, 96], [138, 114], [100, 116], [40, 116], [0, 116]], shut: 1, w: 3.6 },
  { L: [[-212, -330], [-206, -180], [-210, -60], [-204, 60], [-208, 200], [-214, 330]], w: 3.6 }, { L: [[214, -330], [208, -160], [213, -30], [207, 100], [214, 330]], w: 3.6 },
  { L: [[-330, 188], [-200, 184], [-60, 190], [80, 185], [220, 190], [330, 186]], w: 3.6 }, { L: [[104, -94], [150, -130], [209, -142], [330, -146]], w: 3 }, { L: [[-148, -98], [-175, -118], [-208, -122], [-330, -128]], w: 3 },
  { L: [[-140, 30], [-170, 26], [-206, 28], [-330, 24]], w: 3 }, { L: [[150, 0], [180, -3], [211, -2], [330, 4]], w: 3 }, { L: [[-60, 114], [-62, 150], [-60, 190], [-64, 330]], w: 3 }, { L: [[100, 116], [98, 150], [102, 185.5], [98, 330]], w: 3 }
].map(r => { const c = curve(r.L, !!r.shut), n = Math.ceil(c.getLength() / 6); return { ...r, c, P: c.getSpacedPoints(n).map(p => [p.x, p.z]) }; });
export const nearPts = (P, x, z) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); m = min(m, hypot(x - a[0] - u * t, z - a[1] - v * t)); } return m; };
export const townRoadAt = (x, z, not) => ROADS.reduce((m, r) => r === not ? m : min(m, nearPts(r.P, x, z) - r.w), 1e9); // minus on the asphalt
// the MRT line: x, z, height of the track. It comes down from the north, over the high ground, stops at 地铁站, and leaves along the canal
const RAIL = [[52, -330, 8], [50, -240, 8], [47, -170, 8.4], [44, -120, 9.6], [43, -90, 11], [43, -66, 11.6], [43, -46, 11.2], [43.5, -28, 9.4], [43.6, -12, 8], [42.8, -3, 7.55], [39.2, 3, 7.5], [33, 4.7, 7.5], [22, 4.7, 7.5], [13.4, 6.4, 7.5], [8.8, 11.6, 7.5], [6.6, 20, 7.5], [1.4, 30, 7.5], [-6.6, 41, 7.5], [-10, 54, 7.5], [-8.6, 80, 7.5], [-6, 110, 7.5], [0, 170, 7.5], [6, 240, 7.5], [4, 330, 7.5]];
export const LINE = curve(RAIL); LINE.arcLengthDivisions = 1500; const LP = LINE.getSpacedPoints(260).map(p => [p.x, p.z, p.y]);
export const railAt = (x, z) => nearPts(LP, x, z);
// the wooded hill to the north; everything else is level
export const farY = (x, z) => { const a = (x + 48) / 92, b = (z + 190) / 56, r = Math.sqrt(a * a + b * b); if (r >= 1) return Y0; const k = 1 - r * r; return Y0 + k * k * (3 - 2 * k) * (36 + 9 * (noise(x * .035, z * .035) - .5)); };
export const inWorld = (x, z) => x > WORLD.x0 && x < WORLD.x0 + WORLD.w && z > WORLD.z0 && z < WORLD.z0 + WORLD.d;
