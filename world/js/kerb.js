// The kerb rule, for any street in the game: nobody stands on the road except on a crossing.
// makeKerb({ road, cross, ground }) is pure arithmetic: no scene, no pictures, nothing kept. js/traffic.js uses it for the town road;
// a street that is built on arrival (js/heritage.js, js/chapter3.js, js/journeys.js) can make its own. See docs/roads_integration.md.
//   road(x, z)    signed distance to the edge of the asphalt, minus when on it. For a straight street use strip(...)
//   cross         list of { x, z, u: [ux, uz], half, reach }: the middle, the way the road runs there, half the width a walker may use, half the length from kerb to kerb
//   ground(x, z)  height of the road, so that a bridge above it stays open. Leave it out where there is no bridge
export const EDGE = .2; // how far from the asphalt the middle of a body stops
export const strip = (x0, z0, x1, z1, w) => (x, z) => { const u = x1 - x0, v = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * u + (z - z0) * v) / (u * u + v * v))); return Math.hypot(x - x0 - u * t, z - z0 - v * t) - w; }; // a straight road of half width w
export function makeKerb({ road, cross = [], ground = null, edge = EDGE }) {
  const local = (q, x, z) => { const a = x - q.x, b = z - q.z; return [a * q.u[0] + b * q.u[1], b * q.u[0] - a * q.u[1]]; }; // [along the road, across it]
  const world = (q, a, b) => [q.x + q.u[0] * a - q.u[1] * b, q.z + q.u[1] * a + q.u[0] * b];
  const at = (x, z, more = 0) => { for (let i = 0; i < cross.length; i++) { const [a, b] = local(cross[i], x, z); if (Math.abs(a) <= cross[i].half + more && Math.abs(b) <= cross[i].reach) return i; } return -1; }; // which crossing is this, or -1
  const on = (x, z, y) => road(x, z) < edge && !(ground && y !== undefined && y > ground(x, z) + 1.2); // on the asphalt, crossing or not
  const no = (x, z, y) => on(x, z, y) && at(x, z) < 0; // a place where nobody may stand
  const ends = q => [world(q, 0, -q.reach + .35), world(q, 0, q.reach - .35)]; // where people wait, on the two pavements
  const nearest = (x, z, ok = () => true) => { let b = null, d = 1e9; cross.forEach((q, i) => { if (!ok(q)) return; for (const e of ends(q)) { const k = Math.hypot(e[0] - x, e[1] - z); if (k < d) { d = k; b = { i, q, x: e[0], z: e[1], d }; } } }); return b; };
  const pavement = (x, z, free = () => true, far = 9) => { for (let r = .25; r < far; r += .25) for (let i = 0, n = Math.ceil(8 + r * 5); i < n; i++) { const a = i / n * 6.2832, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (road(X, Z) > edge + .1 && free(X, Z)) return [X, Z]; } return null; }; // the nearest place off the road
  const meets = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .3); for (let i = 0; i <= n; i++) if (on(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, y)) return true; return false; }; // does a straight line touch the road?
  return { road, cross, local, world, at, on, no, ends, nearest, pavement, meets, edge };
}

// The one rule for every place. A place only says where its roads and its crossings are, as rectangles [x0, z0, x1, z1] in the world:
//   get roads() { return [[-66, 20, 66, 28]]; }, get crossings() { return [[-2, 20, 1.4, 28]]; }      on the object the place hands to main.js
// js/main.js and js/traffic.js do the rest: nobody on foot steps on it, taps go round, the kerb shows the way, and an arrival on a road moves to the pavement.
export function streetKerb(roads, crossings) {
  const R = roads.map(([a, b, c, d]) => [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]);
  const road = (x, z) => { let m = 99; for (const [a, c, b, d] of R) { const u = Math.max(a - x, x - b), v = Math.max(c - z, z - d), k = u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); if (k < m) m = k; } return m; };
  const cross = (crossings || []).map(([a, c, b, d]) => { const x = (a + b) / 2, z = (c + d) / 2, along = R.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3] && a <= r[0] + .3 && b >= r[2] - .3); /* from side to side in x: the road runs along z */ return { x, z, u: along ? [0, 1] : [1, 0], half: (along ? d - c : b - a) / 2 + .1, reach: (along ? b - a : d - c) / 2 + 1 }; });
  return makeKerb({ road, cross });
}
