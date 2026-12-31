// Everything that stands on or beside the road in js/world.js: kerbs, painted lines, zebra crossings, turning islands and bus stops.
// The asphalt itself is painted into the ground (js/world.js), so it can never float, sink or let grass through.
import { T } from './core.js?v=12312209';
import { LANEC, LANEP, ZEBRA, STOPS, ZEBRA_HALF, laneAt, roadAt, groundAt } from './world.js?v=12312209';
import { circles } from './props.js?v=12312209';

const TOPQ = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).toNonIndexed(), { atan2, hypot, min, max, abs, sin, cos, PI } = Math;
const zebra = (x, z) => { let m = 99; for (const q of ZEBRA) { const a = x - q.x, b = z - q.z; if (abs(-a * q.u[1] + b * q.u[0]) < 6) m = min(m, abs(a * q.u[0] + b * q.u[1])); } return m; }; // distance along the road from the middle of a crossing
export function busStop(p, g, board, C, o = {}) { // open side is +z, towards the road; the pole stands ahead, where the front of the bus stops
  for (const x of [-2.6, 2.6]) { p.q(C.white, x, 0, -.5, .16, 2.8, .16); circles.push([x, -.5, .2]); } p.box(C.teal, 0, 2.7, 0, 6.2, .2, 2.2, .08).box(C.wood, 0, .5, -.4, 3.6, .1, .45, .03).q(C.dark, -1.4, 0, -.4, .12, .5, .3).q(C.dark, 1.4, 0, -.4, .12, .5, .3); g.q('#fff6d8', 0, .95, -.68, 3.4, 1.2, .06); circles.push([-1, -.4, .5], [0, -.4, .5], [1, -.4, .5]);
  const X = o.back ? -3.3 : 3.8; p.cyl(C.stone2, X, 0, .3, .06, .06, 2.8, {}, 6); circles.push([X, .3, .1]); for (const s of [0, PI]) { board('巴士站', 0, 2.9, s ? -1.14 : 1.14, 1.9, .5, { bg: C.navy, ry: s }); board('18', X, 2.5, s ? .2 : .4, .8, .8, { bg: C.gold, fg: C.ink, ry: s }); } p.q(C.navy, 0, 2.62, 0, 2, .56, 2.24);
}
export function buildRoad(scene, { place, board, tactile, C }) {
  const L = LANEC.getLength(), pt = s => laneAt(s / L), WHITE = '#fbf6ea', YEL = '#f2bf2e', KERB = '#ded8cc';
  place(scene, 0, 0, (p, g, f) => {
    const flat = (c, x, z, l, w, ry, y = .025) => p.add(TOPQ, c, [x, groundAt(x, z) + y, z], { s: [l, 1, w], r: [0, ry, 0], j: 0, grad: [1, 1] });
    const strip = (from, to, off, w, c, y) => { const a = pt(from), b = pt(to), A = a.at(off(a)), B = b.at(off(b)), l = hypot(B[0] - A[0], B[1] - A[1]); if (l > .05) flat(c, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, l + .03, w, atan2(-(B[1] - A[1]), B[0] - A[0]), y); };
    const kerb = (A, B, kn) => { const l = hypot(B[0] - A[0], B[1] - A[1]), x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2; if (l > .05) p.q(kn % 2 ? '#33353a' : '#f1efe8', x, groundAt(x, z) - .06, z, l + .06, .19, .2, { r: [0, atan2(-(B[1] - A[1]), B[0] - A[0]), 0] }); };
    // at() counts to the left of the way the bus goes: minus is towards the middle of the road
    const n = Math.round(L / 1.25), step = L / n, near = (x, z) => STOPS.some(q => hypot(q.bx - x, q.bz - z) < 5.2);
    for (let i = 0; i < n; i++) { const s = i * step, a = pt(s), b = pt((s + step) % L), m = pt((s + step / 2) % L), A = a.at(a.w + .1), B = b.at(b.w + .1), M = m.at(m.w), z = zebra(...M);
      if (z > ZEBRA_HALF + .55) { kerb(A, B, i); if (z > 3.6 && !near(m.x, m.z)) for (const o of [.2, .36]) strip(s, s + step, q => q.w - o, .08, YEL); }
      const R = a.at(-a.w - .1), Q = b.at(-b.w - .1); if (roadAt(...R) > -.02 && roadAt(...Q) > -.02) kerb(R, Q, i); // round the islands
    }
    // dashed centre line, only where the two ways run side by side
    for (let s = 0; s < L; s += 2.2) { const a = pt(s + .5), c = a.at(-1.4), o = a.at(-2.8); if (a.x < 45 || a.x > 94 || roadAt(...o) > -1.2 || a.u[0] < 0 || zebra(...c) < ZEBRA_HALF + .8) continue; strip(s, s + 1.1, () => -1.4, .1, WHITE); }
    // zebra crossings: white bars, stop lines, yellow tactile paving and striped posts with an amber globe
    for (const q of ZEBRA) { const [u, v] = q.u, ry = atan2(-v, u), at = (a, b) => [q.x + u * a - v * b, q.z + v * a + u * b], W = 3; if (!q.sig) for (let i = 0; i < 9; i++) { const [x, z] = at(0, -W + .33 + i * (2 * W - .66) / 8); flat(WHITE, x, z, ZEBRA_HALF * 2, .36, ry); } else for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const [x, z] = at(s * ZEBRA_HALF, -W + .4 + i * (2 * W - .8) / 7); flat(WHITE, x, z, .2, .48, ry); } // with lights: two broken lines
      for (const s of [-1, 1]) { const [x, z] = at(-s * (ZEBRA_HALF + .75), s * 1.45); flat(WHITE, x, z, .16, 2.7, ry); }
      // the crossing with lights: grey posts with a head for the cars, a head for people, a yellow button and a card reader. What they show is in js/traffic.js
      if (q.sig) q.posts.forEach(([x, z], k) => { const y = groundAt(x, z), s = k ? 1 : -1, A = [u * s, v * s], B = [v * s, -u * s], bx = (c, d, off, yy, w, h, dp) => p.q(c, x + d[0] * off, y + yy, z + d[1] * off, w, h, dp, { r: [0, atan2(d[0], d[1]), 0] }); p.cyl('#a9b0b2', x, y, z, .075, .065, 4, {}, 8).cyl('#5d6b70', x, y, z, .15, .13, .12, {}, 8); bx('#1b1e20', A, .18, 2.62, .46, 1.28, .22); bx('#1b1e20', B, .18, 1.49, .5, 1.42, .22); bx('#f2c230', A.map(t => -t), .09, .8, .3, .84, .14); circles.push([x, z, .16]); });
      else for (const [x, z] of q.posts) { const y = groundAt(x, z); for (let k = 0; k < 6; k++) p.cyl(k % 2 ? '#fffaf0' : '#3d3d40', x, y + k * .42, z, .075, .075, .42, {}, 7); g.ball('#ffb03a', x, y + 2.72, z, .23, {}, 1); circles.push([x, z, .14]); }
      for (const s of [-1, 1]) { const [x, z] = at(0, s * (W + .55)), y = groundAt(x, z); p.q('#f2c230', x, y, z, ZEBRA_HALF * 1.7, .025, .55, { r: [0, ry, 0] }); for (let i = 0; i < 7; i++) { const [a, b] = at((i - 3) * .42, s * (W + .55)); p.q('#d9a51c', a, y + .025, b, .09, .02, .44, { r: [0, ry, 0] }); } } }
    // bus boxes: yellow broken line round the place where the bus stands
    for (const q of STOPS) { for (let k = -3.9; k < 3.8; k += 1.1) strip(q.s + k + .1 + L, q.s + k + .8 + L, a => a.w - .2, .12, YEL); for (const k of [-3.95, 3.95]) { const a = pt((q.s + k + L) % L); flat(YEL, a.x, a.z, .12, a.w * 2 - .5, atan2(-a.u[1], a.u[0])); } }
    // turning islands: a raised green with a little planting
    const runs = [[]]; for (let s = 0; s < L; s += .7) { const a = pt(s), q = a.at(-a.w - .12); if (roadAt(...q) > -.03) runs[runs.length - 1].push(q); else if (runs[runs.length - 1].length) runs.push([]); } if (runs.length > 1 && !runs[runs.length - 1].length) runs.pop(); if (runs.length > 2) runs[0] = runs.pop().concat(runs[0]);
    for (const R of runs) { if (R.length < 8) continue; const sh = new T.Shape(R.map(q => new T.Vector2(q[0], -q[1]))), geo = new T.ShapeGeometry(sh).rotateX(-PI / 2), G = geo.index ? geo.toNonIndexed() : geo, y = groundAt(...R[0]); p.add(G, '#8fae66', [0, y + .11, 0], { j: 0, grad: [1, 1] });
      let cx = 0, cz = 0; for (const q of R) { cx += q[0] / R.length; cz += q[1] / R.length; } const spots = []; for (let i = 0; i < 90 && spots.length < 9; i++) { const a = i * 2.4, r = Math.sqrt(i) * .62, x = cx + cos(a) * r, z = cz + sin(a) * r; if (roadAt(x, z) > .75 && spots.every(q => hypot(q[0] - x, q[1] - z) > 1.05)) spots.push([x, z]); }
      spots.forEach(([x, z], i) => { const e = .42 + (i % 3) * .06; f.ball(['#64b551', '#4c9f49', '#7bbb52'][i % 3], x, y + .38, z, [e, .4, e], {}, 1); for (let k = 0; k < 5; k++) f.ball(i % 2 ? C.mag : C.coral, x + cos(k * 1.26 + i) * e * .7, y + .55 + (k % 2) * .1, z + sin(k * 1.26 + i) * e * .7, .1, {}, 0); circles.push([x, z, e]); }); }
    // two signs on the pavement between the crossings, each read from its own side of the road
    for (const [s, t] of [[-1, '红绿灯 ←　→ 斑马线'], [1, '斑马线 ←　→ 红绿灯']]) { let k = 0, m = 99; for (let i = 0; i < 900; i++) { const e = laneAt(i / 900), d = abs(e.x - 68.6) + (e.u[0] * s < 0 ? 0 : 50); if (d < m) { m = d; k = i / 900; } } const e = laneAt(k), [x, z] = e.at(e.w + 1.25), y = groundAt(x, z); for (const j of [-.85, .85]) { p.cyl('#a9b0b2', x + e.u[0] * j, y, z + e.u[1] * j, .045, .045, 2.25, {}, 6); circles.push([x + e.u[0] * j, z + e.u[1] * j, .08]); } const f = s < 0 ? PI : 0; p.q('#2c6fb8', x, y + 1.45, z + s * .08, 2.3, .84, .06, { r: [0, f, 0] }); board('过马路，请走', x, y + 2.07, z + s * .125, 1.7, .32, { bg: '#2c6fb8', ry: f }); board(t, x, y + 1.7, z + s * .125, 2.2, .36, { bg: '#2c6fb8', ry: f }); }
  }, { y: 0, far: 1 });
  for (const q of STOPS) place(scene, q.x, q.z, (p, g) => { busStop(p, g, board, C, q); tactile(p, 1.9, .01, 1.02, .9, .5); }, { ry: q.ry });
}
