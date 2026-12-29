// The storm canal of the town, drawn: concrete floor, walls and edges, rails, the two culvert mouths, and what stands beside it.
// Its line and widths are in js/world.js (CANAL, CANAL_W, canalAt). buildGreens fills the ground that used to be under water.
import { T, MAT } from './core.js?v=12291556';
import { CANAL, CANAL_W, groundAt, deckAt, canalAt } from './world.js?v=12291556';
import { Paint, C, place, board, linkway, armBench, stoneTable, bloomBox, G } from './singapore.js?v=12291556';
import { circles, boxes } from './props.js?v=12291556';
const { hypot, atan2, PI, cos, sin } = Math;

// points every 2 units along the line, each with its direction [x, z, ux, uz]
const LINE = () => { const P = [], D = []; let L = 0; for (let i = 1; i < CANAL.length; i++) { const [a, b] = [CANAL[i - 1], CANAL[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2)); for (let k = i > 1 ? 1 : 0; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); L += l; } P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); D.push([...p, (b[0] - a[0]) / l, (b[1] - a[1]) / l]); }); return D; };
export function buildCanal(scene) {
  const P = LINE(), p = new Paint(), { wall, rail, walk, top } = CANAL_W, at = (q, o) => [q[0] - q[3] * o, q[1] + q[2] * o];
  // one long ribbon between two distances from the middle; its face looks up or towards the water when it rises, away from it when it drops
  const ribbon = (c, s, o0, y0, o1, y1) => { const pos = []; for (let i = 1; i < P.length; i++) { const [a, b, d, e] = [at(P[i - 1], s * o0), at(P[i], s * o0), at(P[i - 1], s * o1), at(P[i], s * o1)], A = [a[0], y0, a[1]], B = [b[0], y0, b[1]], D = [d[0], y1, d[1]], E = [e[0], y1, e[1]]; pos.push(...(s < 0 ? [...A, ...B, ...D, ...B, ...E, ...D] : [...A, ...D, ...B, ...B, ...D, ...E])); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); p.add(g, c, [0, 0, 0], { grad: [1, 1], j: 0 }); };
  for (const s of [-1, 1]) {
    ribbon('#aaa596', s, .95, -.14, 2.05, .1);              // floor, falling a little to the low channel in the middle, where the water runs
    ribbon('#a09b8b', s, 2.05, .1, 2.2, .46);               // a darker line left by high water
    ribbon('#c6c0b1', s, 2.2, .46, wall, top + .12);        // wall
    ribbon('#ddd6c6', s, wall, top + .12, 3.12, top + .12); // coping under the rail
    ribbon('#cbc4b4', s, 3.12, top + .12, 3.12, top);
    ribbon('#d3cbb9', s, 3.12, top, walk, top);             // concrete edge to walk on
    ribbon('#bdb5a4', s, walk, top, walk + .08, .9);
  }
  // rails, left out where a bridge crosses
  const R = '#3f9a6e', crossed = (x, z) => [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]].some(([a, b]) => deckAt(x + a, z + b) > -50);
  for (const s of [-1, 1]) for (let i = 1; i < P.length; i++) { const a = at(P[i - 1], s * rail), b = at(P[i], s * rail); if (crossed(...a) || crossed(...b)) continue; const y = top + .12, l = hypot(b[0] - a[0], b[1] - a[1]) + .04, ry = atan2(-(b[1] - a[1]), b[0] - a[0]); for (const h of [.16, .55, .98]) p.q(R, (a[0] + b[0]) / 2, y + h, (a[1] + b[1]) / 2, l, h > .9 ? .09 : .05, .07, { r: [0, ry, 0] }); p.q(R, a[0], y, a[1], .08, 1.06, .08, { r: [0, ry, 0] }); }
  // culvert mouths
  for (const [q, k] of [[P[0], -1], [P[P.length - 1], 1]]) { const ry = atan2(-q[3], q[2]) + PI / 2, on = (o, h) => [q[0] + q[2] * k * h - q[3] * o, q[1] + q[3] * k * h + q[2] * o], [x, z] = on(0, .3), [a, b] = on(0, -.03); p.q('#c6c0b1', x, -.6, z, 10, top + .84, .8, { r: [0, ry, 0] }).q('#2f3236', a, -.5, b, 3.7, 1.25, .1, { r: [0, ry, 0] }); for (const h of [.6, 1.05]) p.q(R, x, top + .12 + h, z, 6, .07, .07, { r: [0, ry, 0] }); for (let o = -3; o <= 3; o += 1.5) { const [X, Z] = on(o, .3); p.q(R, X, top + .2, Z, .08, 1, .08, { r: [0, ry, 0] }); } }
  const m = p.mesh(MAT.solid); m.receiveShadow = true; m.geometry.boundingSphere.radius += 9; scene.add(m);
}

export function buildGreens(scene) {
  // a rest stop on the park connector: roof, two benches, a rack
  place(scene, -53.4, 31.6, (p, g, f) => { p.q('#d8cdb8', 0, -.3, 0, 5, .36, 3.2); for (const a of [-1, 1]) for (const b of [-1, 1]) { p.q(C.white, a * 2.1, 0, b * 1.25, .18, 2.7, .18); circles.push([a * 2.1, b * 1.25, .2]); } p.box(C.white, 0, 2.7, 0, 5.4, .16, 3.6, .05).q(C.teal, 0, 2.62, 1.82, 5.4, .3, .08).q(C.teal, 0, 2.62, -1.82, 5.4, .3, .08); armBench(p, -1, -.7, 0); armBench(p, 1.15, -.7, 0); for (let i = 0; i < 3; i++) { p.bar('#9aa5a8', [3.6 + i * .8, 0, -.5], [3.6 + i * .8, .8, -.5], .035, 5).bar('#9aa5a8', [3.6 + i * .8, 0, .5], [3.6 + i * .8, .8, .5], .035, 5).bar('#9aa5a8', [3.6 + i * .8, .8, -.5], [3.6 + i * .8, .8, .5], .035, 5); } boxes.push([3.4, 5.4, -.6, .6]); }, { ry: -PI / 4 });
  // the sign of the pond, at the edge of its terrace
  place(scene, -54.9, 88.2, p => { for (const s of [-1, 1]) p.q('#7a5a42', s * .95, 0, 0, .12, 1.5, .12); p.box(C.green2, 0, .75, 0, 2.2, .8, .12, .04); board('莲花池', 0, 1.16, .07, 1.7, .52, { bg: C.green2 }); boxes.push([-1.1, 1.1, -.12, .12]); });
  // a small football court where the second pond was
  place(scene, -97.6, 45, p => {
    const w = '#fffaf0', X = 5.4, Z = 3.6; p.q('#4f9d83', 0, .02, 0, 11.4, .04, 7.8).q('#5fb093', 0, .03, 0, X * 2, .045, Z * 2); for (const s of [-1, 1]) { p.q(w, 0, .07, s * Z, X * 2, .012, .08).q(w, s * X, .07, 0, .08, .012, Z * 2); for (const e of [-1, 1]) p.bar(w, [s * (X - .1), .06, e * 1.2], [s * (X - .1), 1.5, e * 1.2], .06, 7); p.bar(w, [s * (X - .1), 1.5, -1.2], [s * (X - .1), 1.5, 1.2], .06, 7); for (const y of [.35, .7, 1.05]) p.q('#dfe5e2', s * (X + .45), y, 0, .03, .03, 2.4); for (const e of [-1, 0, 1]) p.q('#dfe5e2', s * (X + .45), .06, e * 1.2, .03, 1.3, .03); boxes.push([s > 0 ? X - .2 : -X - .5, s > 0 ? X + .5 : -X + .2, -1.3, 1.3]); }
    p.q(w, 0, .07, 0, .08, .012, Z * 2).add(G.torus(1, .035), w, [0, .08, 0], { s: [1.1, 1.1, .2], r: [PI / 2, 0, 0] }); for (let i = 0; i <= 8; i++) p.cyl('#4c9a72', -5.8 + i * 1.45, 0, -4.15, .05, .05, 1.6, {}, 5); for (const y of [.4, .8, 1.2, 1.56]) p.q('#4c9a72', 0, y, -4.15, 11.6, .045, .045); boxes.push([-5.9, 5.9, -4.25, -4.05]); });
  // from the crossing to the square: a covered walk, a playground on one side (js/singapore.js), a lawn with stone tables on the other
  linkway(scene, 83, 19.2, 83, 31.4, C.coral);
  place(scene, 89, 28.2, (p, g, f) => { stoneTable(p, -1.7, 0); stoneTable(p, 2, .1); });
  place(scene, 88.8, 18.6, (p, g, f) => { bloomBox(p, f, 0, 0, 0, 6); circles.push([-2.4, 0, .5], [-1.2, 0, .5], [0, 0, .5], [1.2, 0, .5], [2.4, 0, .5]); });
}
