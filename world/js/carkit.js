// Cars with real, see-through windows: an open shell (bonnet, sides, roof on thin pillars), seats inside, and the panes as a mesh of their own.
// The front is +z, the left side is +x. Used by js/traffic.js (the town) and js/journeys.js (the ride in a private-hire car).
import { T, G, Paint, soft } from './core.js?v=12292140';
const { PI } = Math;
let pane; export const paneMat = () => pane ||= soft({ plain: 1 }, { transparent: true, opacity: .24, depthWrite: false, side: T.DoubleSide });
export const TOWN = { w: 1.72, l: 3.9, sill: .82, roof: 1.36, a0: .95, a1: .4, b: -.32, c1: -1.0, c0: -1.35, floor: .3 }, RIDE = { w: 2.12, l: 4.9, sill: 1.02, roof: 2.02, a0: 1.2, a1: .62, b: -.42, c1: -1.42, c0: -1.78, floor: .34 };
const box = (p, c, x, y, z, w, h, d, r = .05) => p.add(G.rbox(w, h, d, r), c, [x, y, z], { grad: [.92, 1.05], j: .01 });
// a thin straight pillar between two points
function bar(p, c, a, b, t = .07) { const A = new T.Vector3(...a), B = new T.Vector3(...b), g = new T.BoxGeometry(t, t, A.distanceTo(B) + t * .6).toNonIndexed(); g.applyMatrix4(new T.Matrix4().lookAt(B, A, new T.Vector3(1, 0, 0)).setPosition(A.add(B).multiplyScalar(.5))); p.add(g, c, [0, 0, 0], { j: 0 }); }
function quad(p, a, b, c, d) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); p.add(g, '#d3ecf2', [0, 0, 0], { j: 0 }); }
// p: painted parts, g: panes, o.gap: leave out the rear left door (it is a part that opens)
export function shell(p, g, c, k = TOWN, o = {}) {
  const X = k.w / 2 - .05, R = k.w / 2 - .2, F = k.l / 2, h = k.sill - .3, y = .3 + h / 2;
  box(p, '#4c4a4d', 0, .27, 0, k.w - .12, .14, k.l - .2, .04); box(p, '#6b6462', 0, k.floor - .02, (k.a0 + k.c0) / 2, k.w - .2, .06, k.a0 - k.c0, .01);
  box(p, c, 0, y, (F + k.a0) / 2, k.w, h, F - k.a0 + .12, .15); box(p, c, 0, y, (k.c0 - F) / 2, k.w, h, F + k.c0 + .12, .13);
  for (const s of [-1, 1]) { const z0 = s > 0 && o.gap ? k.b : k.c0; box(p, c, s * X, y, (k.a0 + z0) / 2, .1, h, k.a0 - z0 + .1, .03);
    bar(p, c, [s * X, k.sill - .03, k.a0], [s * R, k.roof, k.a1]); bar(p, c, [s * X, k.sill - .03, k.b], [s * R, k.roof, k.b], .08); bar(p, c, [s * X, k.sill - .03, k.c0], [s * R, k.roof, k.c1], .09);
    quad(g, [s * X, k.sill, k.a0], [s * X, k.sill, k.b], [s * R, k.roof, k.b], [s * R, k.roof, k.a1]); if (!(s > 0 && o.gap)) quad(g, [s * X, k.sill, k.b], [s * X, k.sill, k.c0], [s * R, k.roof, k.c1], [s * R, k.roof, k.b]);
    box(p, '#fff4c4', s * (k.w / 2 - .25), y + .06, F + .02, .34, .15, .06, .02); box(p, '#d8503c', s * (k.w / 2 - .22), y + .08, -F - .02, .28, .16, .06, .02); box(p, c, s * (k.w / 2 + .07), k.sill + .06, k.a0 - .16, .16, .13, .09, .02); }
  box(p, c, 0, k.roof + .03, (k.a1 + k.c1) / 2, R * 2 + .1, .09, k.a1 - k.c1 + .14, .04);
  quad(g, [-X, k.sill, k.a0], [X, k.sill, k.a0], [R, k.roof, k.a1], [-R, k.roof, k.a1]); quad(g, [-X, k.sill, k.c0], [X, k.sill, k.c0], [R, k.roof, k.c1], [-R, k.roof, k.c1]);
  box(p, '#5b5350', 0, k.sill - .12, k.a0 - .12, k.w - .24, .2, .3, .05); // dashboard
  const q = k.w * .235, st = '#8c7f78', zs = k.a1 - (k === RIDE ? .62 : .5), zr = k.c1 + (k === RIDE ? .42 : .3), hs = k === RIDE ? .33 : .18;
  for (const s of [-1, 1]) { box(p, st, s * q, k.floor + hs / 2, zs, q * 1.65, hs, .46, .05); box(p, st, s * q, k.floor + hs + (k.sill - k.floor) * .36, zs - .27, q * 1.5, (k.sill - k.floor) * .8, .12, .05); }
  box(p, st, 0, k.floor + hs / 2, zr, k.w - .3, hs, .48, .05); box(p, st, 0, k.floor + hs + (k.sill - k.floor) * .36, zr - .27, k.w - .34, (k.sill - k.floor) * .8, .12, .05);
  p.add(G.torus(1, .14), '#3a3638', [-q, k.sill - .02, k.a0 - .36], { s: [.17, .17, .17], r: [-.5, 0, 0], j: 0 });
  return { q, zs, zr };
}
// somebody at the wheel, for cars that pass: small and simple
export function driverIn(p, k, at, i = 0) { const sk = ['#efc6a4', '#c98f68', '#8d5d43', '#e3b48e'][i % 4], y = k.floor + .2; const b = (c, y0, z, a) => p.add(G.ball(2), c, [-at.q, y + y0, at.zs + z], { s: a, j: 0 }); b(['#5b8fb5', '#c96f5b', '#6e9a72', '#d9b25a'][i % 4], .24, .02, [.2, .25, .15]); b(sk, .6, .05, [.165, .18, .165]); b('#3a2f2c', .66, -.01, [.178, .165, .17]); }
// the rear left door: turns on its front edge
export function door(c, k, mat) { const o = new T.Group(), p = new Paint(), g = new Paint(), X = k.w / 2 - .05, R = k.w / 2 - .2, h = k.sill - .3, len = k.b - k.c0; box(p, c, 0, .3 + h / 2, -len / 2, .1, h, len, .03); box(p, '#f4efe2', .06, k.sill - .2, -.9 * len + .16, .03, .05, .2, .01); bar(p, c, [0, k.sill, -len + .03], [R - X, k.roof, k.c1 - k.b], .05); quad(g, [0, k.sill, 0], [0, k.sill, -len], [R - X, k.roof, k.c1 - k.b], [R - X, k.roof, 0]); o.add(p.mesh(mat, false), g.mesh(paneMat(), false)); o.position.set(X, 0, k.b); return o; }
// a figure of js/people.js on a car seat; wheel = both hands on the steering wheel
export function seatPose(p, wheel) { const g = p.rig, H = .41, up = (g.lift || 0) * .4; p.hip.position.set(0, H - g.hipY, .02); p.hip.rotation.set(0, 0, 0); p.chest.rotation.x = -.05; for (const i of [-1, 1]) { p.reachFoot(i, [i * .1, Math.max(g.foot + .01, H - g.shin * .98), g.thigh * .98 + .02], 1, .02); p.reachHand(i, wheel ? [i * .15, .72 + up, .36] : [i * .09, .74 + up + H - g.hipY, .22], .95, .4); } if (p.disc) p.disc.visible = false; }
// a delivery van: closed at the back, clear panes round the driver
export function vanShell(p, g, c, i = 0) {
  box(p, '#4c4a4d', 0, .28, 0, 1.7, .16, 4.2, .04); box(p, c, 0, 1.12, -.86, 1.86, 1.52, 2.68, .12); box(p, c, 0, .72, 1.72, 1.84, .66, .98, .14); box(p, '#3a9f9b', 0, .82, -.86, 1.88, .16, 2.6, .02); box(p, '#6b6462', 0, .44, .95, 1.66, .06, 1, .01); box(p, '#8c7f78', 0, .6, .78, 1.5, .24, .42, .05); box(p, '#5b5350', 0, .98, 1.42, 1.6, .16, .24, .04);
  for (const s of [-1, 1]) { box(p, c, s * .88, .72, .9, .1, .66, 1.1, .03); bar(p, c, [s * .86, 1.02, 1.58], [s * .78, 1.8, 1.02]); quad(g, [s * .88, 1.05, 1.56], [s * .88, 1.05, .48], [s * .8, 1.8, .48], [s * .8, 1.8, 1.02]); box(p, '#fff4c4', s * .7, .72, 2.21, .28, .2, .05, .02); box(p, '#d8503c', s * .82, .8, -2.21, .14, .34, .05, .02); box(p, c, s * 1, 1.24, 1.4, .16, .24, .08, .02); }
  box(p, c, 0, 1.84, .76, 1.64, .09, .72, .04); quad(g, [-.84, 1.05, 1.58], [.84, 1.05, 1.58], [.77, 1.8, 1.04], [-.77, 1.8, 1.04]); box(p, '#4d6068', 0, 1.44, -2.19, 1.3, .44, .04, .01);
  p.add(G.torus(1, .14), '#3a3638', [-.42, 1.05, 1.24], { s: [.16, .16, .16], r: [-.6, 0, 0], j: 0 }); driverIn(p, { floor: .5 }, { q: .42, zs: .82 }, i); }
