// The two lifts of the road bridge (行人天桥): glass shafts, sliding doors, a car that the student walks into, and the ride.
// Everything about them is here. Other files only call: buildBridgeLifts (singapore.js), and initBridgeLift().step / view / near (main.js, rides.js).
// One mesh holds all steel, one all glass, one all signs and lamps; cars and doors are moved in the shader, so both lifts cost 3 draws and 1 shadow draw.
import { T, G, Paint, U, soft, clamp, smooth, lerp } from './core.js?v=12290721';
import { WALKS, groundAt } from './world.js?v=12290721';
import { circles, movers } from './props.js?v=12290721';

const PI = Math.PI, hypot = Math.hypot, abs = Math.abs, max = Math.max, min = Math.min;
const DECK = 5.98, X0 = 39.8, X1 = 42, XD = 43.15, HZ = 1.25, HD = .66, SLIDE = .59, LW = 1, SPOT = 40.86; // back and front of the shaft, edge of the bridge deck, half widths of shaft, door leaf pair and landing, where a rider stands
const RIDE = 3.7, TOPY = DECK + 2.8;
const LIFTS = [{ z: 32.35, out: -1 }, { z: 43.05, out: 1 }].map((l, i) => ({ ...l, i, at: i, st: 'idle', open: 0, to: null, call: null, t: 0, hold: 0, stay: 0, inT: 0, fresh: true, idle: 0, g: 1.3, y: 0, from: 0, keep: [], shown: '' })), floorOf = (L, k) => k ? DECK : L.g + .02;
const PARTS = 15, part = (L, k) => 1 + L.i * 7 + k, OFF = { value: Array.from({ length: PARTS }, () => new T.Vector3()) }; // 0 still; for each lift: car, car doors ×2, ground doors ×2, deck doors ×2
let draw = null;

/* ---------- drawing ---------- */
const unit = new T.BoxGeometry(1, 1, 1).toNonIndexed(), FLAT = { grad: [.96, 1.04], j: .01 };
class Bits extends Paint { constructor() { super(); this.part = 0; this.a = []; } add(...q) { super.add(...q); while (this.a.length < this.p.length / 3) this.a.push(this.part); return this; }
  b(c, x0, x1, y0, y1, z0, z1, o) { return this.add(unit, c, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], { ...FLAT, ...o, s: [abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)] }); }
  geometry() { const g = super.geometry(); g.setAttribute('aPart', new T.Float32BufferAttribute(this.a, 1)); g.boundingSphere.radius += 6; return g; } }
const slide = (m, key) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f?.call(m, s, r); s.uniforms.uOff = OFF; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aPart; varying float vLit; uniform vec3 uOff[${PARTS}];`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += uOff[int(aPart + .5)]; vLit = aPart > .5 ? 1.5 : .6;');
  // after dark the shaft, and the car most of all, stands in its own light
  if (key === 'steel') s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;').replace('#include <opaque_fragment>', 'outgoingLight *= 1. + uNight * vLit * vec3(1.05, 1., .82);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'bridgelift' + key; return m; };

const CW = 1024, CH = 512, CELL = { sign: [0, 0, 512, 160], chair: [520, 0, 160, 160], lamp: [700, 0, 60, 60], ride: [0, 344, 160, 160] };
LIFTS.forEach((L, i) => { CELL['show' + i] = [i * 260, 170, 250, 100]; for (const k of [0, 1]) CELL['call' + i + k] = [i * 260 + k * 110, 280, 100, 56]; });
const FONT = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
function chair(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 5.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(-3, -23, 5.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(-3, -13); g.lineTo(-2, 4); g.lineTo(11, 4); g.lineTo(17, 20); g.lineTo(22, 18); g.moveTo(-3, -6); g.lineTo(9, -6); g.stroke(); g.beginPath(); g.arc(-2, 11, 14, -2.4, .75, true); g.stroke(); g.restore(); }
const tri = (g, x, y, s, up, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s * up); g.lineTo(x + s, y + s * .8 * up); g.lineTo(x - s, y + s * .8 * up); g.fill(); };
function picture() { // only what changed is painted again
  const g = draw.g; let news = false; for (const L of LIFTS) { const dir = L.st === 'move' ? L.to ? 1 : -1 : 0, k = L.st === 'move' ? L.t > .5 ? L.to : 1 - L.to : L.at, key = [dir, k, L.call, L.to].join(); if (key === L.shown) continue; L.shown = key; news = true;
    const [x, y, w, h] = CELL['show' + L.i]; g.fillStyle = '#12201f'; g.fillRect(x, y, w, h); g.fillStyle = '#ffc64a'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k ? '天桥' : '地面', x + w / 2 + 28, y + h / 2 + 4); if (dir) tri(g, x + 40, y + h / 2, 24, dir, '#ffc64a'); else { g.fillStyle = '#ffc64a'; g.fillRect(x + 24, y + h / 2 - 5, 32, 10); }
    for (const q of [0, 1]) { const [a, b, c, d] = CELL['call' + L.i + q], on = L.call === q || L.st === 'move' && L.to === q; g.fillStyle = '#dbe2e2'; g.fillRect(a, b, c, d); g.fillStyle = on ? '#ffb02e' : '#f8fbfa'; g.beginPath(); g.arc(a + c / 2, b + d / 2, 25, 0, 7); g.fill(); tri(g, a + c / 2, b + d / 2, 14, q ? -1 : 1, on ? '#7a3d00' : '#1f6f69'); } }
  if (news) draw.tex.needsUpdate = true;
}

export function buildBridgeLifts(scene) {
  const p = new Bits(), v = new Bits(), S = { P: [], Q: [], N: [], A: [] }, STEEL = '#e6ebe9', DARK = '#4f6067', TEAL = '#2f8f88', RAIL = '#3f9a6e', GL = '#a9dbe2', PALE = '#cfd8d9';
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d'); g.fillStyle = '#0f5f59'; g.fillRect(...CELL.sign); g.fillStyle = '#fff'; g.font = `900 104px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('电梯', 336, 86); g.fillStyle = '#2c6fb8'; g.fillRect(14, 12, 136, 136); chair(g, 80, 80, 1.75); g.fillRect(...CELL.chair); chair(g, 598, 80, 2.1); g.fillStyle = '#fffbe9'; g.fillRect(...CELL.lamp);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; draw = { g, tex };
  // a flat picture: centre, size, and which way it faces (+x, -x, +z, -z, down)
  const sign = (cell, k, x, y, z, w, h, dir) => { const [a, b, c, d] = CELL[cell], u0 = (a + 1) / CW, u1 = (a + c - 1) / CW, v1 = 1 - (b + 1) / CH, v0 = 1 - (b + d - 1) / CH, R = { '+x': [0, 0, -1], '-x': [0, 0, 1], '+z': [1, 0, 0], '-z': [-1, 0, 0], down: [1, 0, 0] }[dir], up = dir === 'down' ? [0, 0, 1] : [0, 1, 0]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { S.P.push(x + (R[0] * i * w + up[0] * j * h) / 2, y + (R[1] * i * w + up[1] * j * h) / 2, z + (R[2] * i * w + up[2] * j * h) / 2); S.N.push(0, 1, 0); S.Q.push(i < 0 ? u0 : u1, j < 0 ? v0 : v1); S.A.push(k); } };
  for (const L of LIFTS) {
    const z = L.z, y0 = L.g = groundAt(41, z), far = z + L.out, near = z - L.out; L.y = floorOf(L, L.at); const lv = [y0, DECK];
    /* the still part: steel frame, floors, roof */
    p.part = v.part = 0; p.b(PALE, X0 - .06, X1 + .02, y0 - .2, y0 + .012, z - HZ - .06, z + HZ + .06);
    for (const s of [-1, 1]) { for (const x of [X0 + .06, X1 - .06]) p.b(STEEL, x - .07, x + .07, y0 - .1, TOPY, z + s * (HZ - .07) - .07, z + s * (HZ - .07) + .07); // corner posts
      for (const y of [y0, y0 + 2.42, DECK - .3, DECK + 2.42]) p.b(y === y0 ? DARK : STEEL, X0, X1, y, y + .1, z + s * (HZ - .05) - .04, z + s * (HZ - .05) + .04); v.b(GL, X0 + .1, X1 - .1, y0 + .1, TOPY, z + s * (HZ - .05) - .012, z + s * (HZ - .05) + .012);
      p.b(DARK, X0 + .07, X0 + .13, y0, TOPY, z + s * .42 - .03, z + s * .42 + .03); // guide rails at the back
      for (const y of lv) p.b(STEEL, X1 - .06, X1 + .06, y, y + 2.42, z + s * (HD - .06), z + s * HZ).b(DARK, X1 - .02, X1 + .08, y, y + 2.36, z + s * (HD - .06), z + s * (HD + .02)); }
    for (const y of [y0, y0 + 2.42, DECK - .3, DECK + 2.42]) p.b(y === y0 ? DARK : STEEL, X0 - .01, X0 + .07, y, y + .1, z - HZ, z + HZ); v.b(GL, X0 + .02, X0 + .045, y0 + .1, TOPY, z - HZ + .1, z + HZ - .1);
    for (const y of lv) p.b(DARK, X1 - .02, X1 + .09, y + 2.3, y + 2.72, z - HD - .02, z + HD + .02); v.b(GL, X1 - .02, X1 + .01, y0 + 2.72, DECK - .3, z - HZ + .1, z + HZ - .1); // dark band above each door holds the floor display
    p.b(STEEL, X1 - .05, X1 + .05, y0 + 2.42, y0 + 2.6, z - HZ, z + HZ).b(STEEL, X1 - .05, X1 + .05, DECK + 2.42, TOPY, z - HZ, z + HZ).b(TEAL, X0 - .22, XD + .3, TOPY, TOPY + .1, z - HZ - .22, z + HZ + .22).b(STEEL, X0 - .16, XD + .24, TOPY + .1, TOPY + .17, z - HZ - .16, z + HZ + .16);
    /* landing: joined to the bridge deck, glass and rails on both sides */
    p.b('#f3ead9', X1 - .04, XD + .06, DECK - .34, DECK - .06, z - LW - .1, z + LW + .1).b('#d9a48c', X1 - .06, XD + .08, DECK - .07, DECK, z - LW - .02, z + LW + .02).b(DARK, X1 - .14, X1, DECK - .05, DECK + .004, z - HD, z + HD).b(DARK, X1 - .14, X1, y0 - .05, y0 + .02, z - HD, z + HD);
    for (const s of [-1, 1]) { const Z = z + s * (LW + .05); p.b(RAIL, X1, XD + .04, DECK + .94, DECK + 1.02, Z - .035, Z + .035).b(RAIL, X1, XD, DECK + .1, DECK + .15, Z - .02, Z + .02).b(STEEL, XD - .05, XD + .07, DECK, TOPY, Z - .05, Z + .05); v.b(GL, X1 + .05, XD - .05, DECK + .15, DECK + .94, Z - .01, Z + .01); }
    p.b('#0f5f59', XD - .06, XD + .08, DECK + 2.32, DECK + 2.78, z - LW - .05, z + LW + .05); sign('sign', 0, XD + .085, DECK + 2.55, z, 1.41, .44, '+x'); sign('sign', 0, XD - .065, DECK + 2.55, z, 1.41, .44, '-x');
    { const Z = near; p.b('#0f5f59', XD + .08, XD + 1.42, DECK + 2.34, DECK + 2.78, Z - .035, Z + .035); for (const s of [-1, 1]) sign('sign', 0, XD + .75, DECK + 2.56, Z + s * .04, 1.3, .41, s > 0 ? '+z' : '-z'); } // hangs over the walkway, so it is read while walking along the bridge
    for (const s of [-1, 1]) { const Z = z + s * (LW + .04); p.b('#0f5f59', X1 - .1, X1 + 1.24, DECK - 1.0, DECK - .54, Z - .035, Z + .035).b(DARK, X1 + .1, X1 + .14, DECK - .56, DECK - .3, Z - .02, Z + .02).b(DARK, X1 + 1, X1 + 1.04, DECK - .56, DECK - .3, Z - .02, Z + .02); for (const q of [-1, 1]) sign('sign', 0, X1 + .57, DECK - .77, Z + q * .04, 1.3, .41, q > 0 ? '+z' : '-z'); }
    lv.forEach((y, k) => { // at each door: yellow strip, display, call button, wheelchair sign, lamps
      p.b('#f2c230', X1 + .24, X1 + .7, y, y + .025, z - HD, z + HD); for (let i = 0; i < 5; i++) p.b('#d9a51c', X1 + .3, X1 + .64, y + .024, y + .042, z - HD + .13 + i * .265 - .04, z - HD + .13 + i * .265 + .04); sign('show' + L.i, 0, X1 + .096, y + 2.51, z, .8, .32, '+x');
      const Z = z + L.out * -(HD + .3); p.b(DARK, X1 + .05, X1 + .085, y + .92, y + 1.42, Z - .16, Z + .16); sign('call' + L.i + k, 0, X1 + .09, y + 1.17, Z, .29, .17, '+x'); sign('chair', 0, X1 + .066, y + 1.72, Z, .36, .36, '+x'); sign('chair', 0, X1 + .066, y + 1.72, 2 * z - Z, .36, .36, '+x'); sign('lamp', 0, X1 + .6, (k ? TOPY : DECK - .34) - .012, z, .5, 1.3, 'down'); });
    /* the car: drawn standing at the ground floor */
    p.part = v.part = part(L, 0); const y = floorOf(L, 0); p.b('#b9a88f', X0 + .16, X1 - .14, y - .1, y, z - 1.1, z + 1.1).b(STEEL, X0 + .14, X1 - .14, y + 2.4, y + 2.54, z - 1.12, z + 1.12).b(DARK, X0 + .6, X1 - .6, y + 2.54, y + 2.68, z - .5, z + .5);
    for (const s of [-1, 1]) { for (const x of [X0 + .19, X1 - .18]) p.b(PALE, x - .035, x + .035, y, y + 2.42, z + s * 1.08 - .035, z + s * 1.08 + .035); p.b(PALE, X0 + .16, X1 - .16, y, y + .16, z + s * 1.09 - .02, z + s * 1.09 + .02).b('#f2f5f4', X0 + .3, X1 - .5, y + .86, y + .91, z + s * 1.02 - .025, z + s * 1.02 + .025); p.b(PALE, X1 - .17, X1 - .12, y, y + 2.42, z + s * HD, z + s * 1.1); }
    p.b(PALE, X0 + .16, X0 + .2, y, y + .16, z - 1.1, z + 1.1).b('#f2f5f4', X0 + .26, X0 + .31, y + .86, y + .91, z - .95, z + .95).b(DARK, X1 - .17, X1 - .12, y + 2.12, y + 2.42, z - HD, z + HD); sign('lamp', part(L, 0), (X0 + X1) / 2, y + 2.392, z, 1.2, 1.5, 'down'); sign('show' + L.i, part(L, 0), X1 - .18, y + 2.27, z, .6, .24, '-x');
    p.b(DARK, X1 - .62, X1 - .32, y + .85, y + 1.55, near - 0 * L.out + (z - near) * .02 - .02, near + (z - near) * .02 + .02); [1, 0].forEach((k, i) => sign('call' + L.i + (1 - k), part(L, 0), X1 - .47, y + 1.36 - i * .26, near + (z - near) * .05, .24, .15, L.out > 0 ? '+z' : '-z'));
    /* doors: a steel frame round a tall pane */
    const leaf = (k, x, y, s) => { p.part = v.part = part(L, k); const a = z + s * .005, b = z + s * HD, h = 2.14; p.b('#c3ced1', x - .02, x + .02, y, y + .34, a, b).b('#c3ced1', x - .02, x + .02, y + h - .16, y + h, a, b).b('#c3ced1', x - .02, x + .02, y, y + h, a, a + s * .1).b('#c3ced1', x - .02, x + .02, y, y + h, b - s * .1, b); v.b(GL, x - .008, x + .008, y + .34, y + h - .16, a + s * .1, b - s * .1); };
    [-1, 1].forEach((s, i) => { leaf(1 + i, X1 - .09, y, s); leaf(3 + i, X1 - .035, y0 + .02, s); leaf(5 + i, X1 - .035, DECK, s); });
    /* floors for the walker (js/world.js): the car's own floor moves with it */
    L.floor = [X0 + .1, z, X1 - .02, z, 1.12, L.y, L.y]; WALKS.push({ x: 41.5, z, r: 3, w: [L.floor, [X1 - .021, z, XD + .02, z, LW + .05, DECK, DECK]], k: [] });
    for (const c of [[41, z, 1.65], [42.9, z, .8]]) { circles.push(c); L.keep.push(c); } // keeps people, plants and lamps out of the way while the world is made; opened again in initBridgeLift
  }
  p.part = 0; for (const L of LIFTS) for (const s of [-1, 1]) { const d = s > 0 ? '+z' : '-z'; sign('lamp', 0, (X0 + XD) / 2, TOPY - .05, L.z + s * (HZ + .012), XD - X0 - .3, .07, d); sign('lamp', part(L, 0), (X0 + X1) / 2, L.g + .02 + 2.47, L.z + s * 1.13, 1.6, .08, d); } const solidM = slide(soft({ plain: 1 }), 'steel'), depth = slide(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'depth'), glassM = slide(soft({ plain: 1 }, { transparent: true, opacity: .17, depthWrite: false }), 'glass'), signM = slide(soft({ glow: 1 }, { vertexColors: false, map: tex, side: T.FrontSide }), 'sign');
  const a = p.mesh(solidM, true), b = v.mesh(glassM, false); a.customDepthMaterial = depth; b.receiveShadow = false; b.renderOrder = 2; const sg = new T.BufferGeometry(), f = (q, n) => new T.Float32BufferAttribute(q, n); sg.setAttribute('position', f(S.P, 3)); sg.setAttribute('normal', f(S.N, 3)); sg.setAttribute('uv', f(S.Q, 2)); sg.setAttribute('aPart', f(S.A, 1)); sg.computeBoundingSphere(); sg.boundingSphere.radius += 6; const c = new T.Mesh(sg, signM);
  draw.meshes = [a, b, c]; for (const m of draw.meshes) { scene.add(m); movers.push({ m, x: 44.5, z: 37.7, fn() { } }); } // "movers" are left out of the fixed collision picture, which would freeze the doors shut
  for (const L of LIFTS) pose(L); picture();
}
function pose(L) { const o = OFF.value, dy = L.y - floorOf(L, 0), s = smooth(0, 1, L.open) * SLIDE; o[part(L, 0)].y = dy; [-1, 1].forEach((q, i) => { o[part(L, 1 + i)].set(0, dy, q * s); o[part(L, 3 + i)].z = L.at === 0 ? q * s : 0; o[part(L, 5 + i)].z = L.at === 1 ? q * s : 0; }); if (L.floor) L.floor[5] = L.floor[6] = L.y; }

/* ---------- riding ---------- */
export function initBridgeLift(ctx) {
  const { pos, vel, toast, sfx, getMode, face, calm, cam } = ctx, me = () => ctx.me(), kind = () => ctx.rides()?.kind || null, two = () => /^(bike|kick)$/.test(kind() || ''), away = () => ctx.away();
  for (const L of LIFTS) for (const c of L.keep) c[2] = -9;
  const shape = () => { const k = kind(); return k && k !== 'bus' ? ctx.rides().test.BODY[k] || [[0, ctx.rides().radius]] : [[0, .36]]; }, yaw0 = () => me()?.root.rotation.y || 0;
  const inShaft = L => pos.x > X0 && pos.x < X1 - .05 && abs(pos.z - L.z) < HZ, inCar = L => inShaft(L) && pos.y - L.y > -.9 && pos.y - L.y < 2.3, level = () => pos.y > DECK - 1.2 ? 1 : pos.y < 3.2 ? 0 : -1;
  // a page closed in the middle of a ride: start again on the landing, beside the doors
  for (const L of LIFTS) if (pos.x > X0 - .4 && pos.x < X1 + .5 && abs(pos.z - L.z) < HZ + .3) ctx.put(X1 + .85, L.z);

  /* the buttons inside */
  const box = document.createElement('div'); box.id = 'bridgelift'; box.hidden = true;
  box.innerHTML = `<style>body.inlift #act{display:none!important}#bridgelift{position:fixed;left:0;right:0;bottom:0;display:grid;place-items:center;padding:0 12px max(18px,env(safe-area-inset-bottom));z-index:60;pointer-events:none;font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif}#bridgelift[hidden]{display:none}#bridgelift .c{pointer-events:auto;display:grid;grid-template-columns:1fr 1fr;gap:10px;width:min(380px,100%);box-sizing:border-box;padding:12px;border-radius:20px;background:#fffaf0;box-shadow:0 8px 28px #0004}#bridgelift button{font:inherit;border:0;border-radius:14px;color:#fffaf0;cursor:pointer}#bridgelift .f{min-height:78px;font-size:25px;font-weight:900;background:#1f6f69;line-height:1.2}#bridgelift .f small{display:block;font-size:14px;font-weight:500}#bridgelift .f[aria-current]{background:#e6ddc9;color:#6b6252}#bridgelift .o{grid-column:1/3;min-height:48px;font-size:18px;font-weight:700;background:#f1e4c8;color:#4a3f30}#bridgelift button:focus-visible{outline:4px solid #e08a35;outline-offset:2px}</style><div class="c" role="group" aria-label="去哪里？"><button class="f" data-k="1"></button><button class="f" data-k="0"></button><button class="o">开门</button></div>`; document.body.append(box);
  let cab = null, was = ''; const [bUp, bDown, bOpen] = box.querySelectorAll('button');
  const pick = k => { const L = cab; if (!L || L.st === 'move') return; sfx.tap?.(); if (k === L.at) return reopen(); L.to = k; }, reopen = () => { const L = cab; if (!L || L.st === 'move') return; sfx.tap?.(); L.to = null; L.fresh = false; L.stay = 6; };
  bUp.onclick = () => pick(1); bDown.onclick = () => pick(0); bOpen.onclick = reopen;
  function buttons(on) { const key = on ? 'on' + cab.i + cab.at : ''; if (key === was) return; was = key; box.hidden = !on; if (!on) return; for (const [b, k, t] of [[bUp, 1, '▲ 天桥'], [bDown, 0, '▼ 地面']]) { const here = k === cab.at; b.innerHTML = t + (here ? '<small>现在在这里</small>' : ''); here ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); } (cab.at ? bDown : bUp).focus({ preventScroll: true }); }

  /* walls, doors and rails: circles of the body against boxes */
  const walls = L => { const k = level(), z = L.z, o = [[X0 - .05, X1 + .05, z - HZ - .02, z - HZ + .11], [X0 - .05, X1 + .05, z + HZ - .11, z + HZ + .02], [X0 - .05, X0 + .17, z - HZ, z + HZ], [X1 - .16, X1 + .06, z - HZ, z - HD + .06], [X1 - .16, X1 + .06, z + HD - .06, z + HZ]];
    if (!(L.st !== 'move' && k === L.at && L.open > .72 && !two())) o.push([X1 - .16, X1 + .06, z - HD, z + HD]); if (k === 1) for (const s of [-1, 1]) o.push([X1, XD + .07, z + s * (LW + .05) - .06, z + s * (LW + .05) + .06]); return o; };
  const push = { n: 0, deep: 0 }; function keepOut(L) { if (pos.x < X0 - 1.4 || pos.x > XD + 1.3 || abs(pos.z - L.z) > HZ + 1.4) return;
    if (inShaft(L) && !inCar(L)) { // no car here: back to the nearest door, never down the shaft
      pos.x = X1 + .5; pos.z = L.z; pos.y = pos.y > DECK - 1.5 ? DECK : L.g + .02; vel.set(0, 0, 0); }
    const R = walls(L), y = yaw0(); for (let n = 0; n < 6; n++) { let m = 0; for (const [f, r] of shape()) for (const b of R) { const cx = pos.x + Math.sin(y) * f, cz = pos.z + Math.cos(y) * f, qx = clamp(cx, b[0], b[1]), qz = clamp(cz, b[2], b[3]), dx = cx - qx, dz = cz - qz, d = hypot(dx, dz); if (d >= r) continue; m = 1; push.n++;
      if (d > 1e-4) { pos.x += dx / d * (r - d); pos.z += dz / d * (r - d); } else { const e = [cx - b[0], b[1] - cx, cz - b[2], b[3] - cz], i = e.indexOf(min(...e)); if (i < 2) pos.x += (i ? 1 : -1) * (e[i] + r); else pos.z += (i > 2 ? 1 : -1) * (e[i] + r); } } if (!m) break; } }
  const inDoor = L => level() === L.at && abs(pos.z - L.z) < HD + .3 && shape().some(([f, r]) => { const x = pos.x + Math.sin(yaw0()) * f; return x + r > X1 - .17 && x - r < X1 + .07; });

  let marked = false; const mark = v => { if (v !== marked) document.body.classList.toggle('inlift', marked = v); }; // no other button while inside
  function step(dt) { // before the floor is asked for, so that the student stands exactly on the car
    if (away()) { cab = null; buttons(false); mark(false); return; } dt = min(dt, .05); const spd = hypot(vel.x, vel.z); cab = LIFTS.find(inCar) || null; mark(!!cab);
    for (const L of LIFTS) { const on = cab === L, door = inDoor(L), d = level() === L.at ? hypot(pos.x - X1 - .4, pos.z - L.z) : 99;
      if (L.st === 'move') { L.t = min(1, L.t + dt / RIDE); const u = L.t, e = u * u * u * (u * (6 * u - 15) + 10); L.y = lerp(floorOf(L, L.from), floorOf(L, L.to), e);
        if (on) { vel.set(0, 0, 0); pos.y = L.y; ctx.still?.(); } if (L.t >= 1) { L.at = L.to; L.st = 'idle'; L.y = floorOf(L, L.at); if (on) { pos.y = L.y; toast(L.at ? '到天桥上了' : '到地面了'); } L.to = L.call = null; L.fresh = false; L.stay = 5; L.hold = on ? 8 : 7; L.ring = 1; } }
      else { let want = L.hold > 0 || door; L.hold -= dt; if (d < 2.4 && L.open > .3 && !on && L.call === null) L.hold = max(L.hold, 1); if (!on) { L.inT = 0; L.fresh = true; L.to = null; }
        if (on) { if (L.fresh) { L.inT += dt * (spd < .5 ? 1 : .35); want = L.inT < .75 && L.to === null; if (door) want = true; if (L.inT > .15 && spd < 3.2) settle(L, dt); if (L.inT > .75) L.hold = 0; } else { want = true; if (spd < .5) L.stay -= dt; if (L.stay < 0) { L.fresh = true; L.inT = 0; } } }
        const go = on ? L.to : L.call; if (go !== null && go !== undefined) { if (go === L.at) { L.call = L.to = null; L.hold = 7; want = true; } else { want = door && !on || (on && door); if (!want && L.open <= 0) { L.st = 'move'; L.from = L.at; L.to = go; L.t = 0; } } }
        if (L.open <= 0 && want && L.st !== 'move') { if (d < 12 || on) sfx.get?.(); L.ring = 0; if (!on && d < 3) toast('门开了', '请走进电梯。'); }
        if (L.st !== 'move') L.open = clamp(L.open + (want ? 1 : -1) * dt * 1.35);
        // with nobody near, it carries on with its day
        if (hypot(pos.x - 42, pos.z - L.z) > 9 && L.open <= 0 && L.st !== 'move' && L.call === null) { if ((L.idle += dt) > 16 + L.i * 7) { L.idle = 0; L.call = 1 - L.at; } } else if (d < 9) L.idle = 0; }
      if (level() === L.at && L.open > .5 && abs(pos.x - X1) < 1.25 && abs(pos.z - L.z) < .8 && abs(vel.x) > .6 && !two()) pos.z += (L.z - pos.z) * (1 - Math.exp(-dt * 5)); // a little help to go through the middle
      // walking up against the closed doors presses the button too, for those who tap the lift itself
      { const x = pos.x, n = push.n; keepOut(L); const at = !on && level() >= 0 && pos.x > X1 && pos.x < X1 + .75 && abs(pos.z - L.z) < HD && (L.at !== level() || L.open < .3) && !two(); L.lean = at && push.n > n && pos.x > x ? (L.lean || 0) + dt : 0; if (L.lean > .2 && L.call === null && getMode() === 'play') { L.call = level(); sfx.tap?.(); } }
      if (inCar(L) && L.st !== 'move') { pos.y = max(pos.y, L.y); if (pos.y < L.y + .5 && vel.y > 0) vel.y = 0; } pose(L); }
    picture(); buttons(!!cab && getMode() === 'play' && cab.st !== 'move' && cab.fresh && cab.to === null && cab.inT > .15); draw.meshes.forEach(m => m.visible = hypot(pos.x - 42, pos.z - 37.7) < 120);
  }
  // steps to the middle of the car and turns to the doors
  function settle(L, dt) { const dx = SPOT - pos.x, dz = L.z - pos.z, d = hypot(dx, dz), s = min(d, dt * 1.1); if (d > .01) { pos.x += dx / d * s; pos.z += dz / d * s; } }

  /* ---------- the picture while riding: from the pavement side, through the glass, with the street behind ---------- */
  const eye = { on: null, yaw: 0, pitch: 0, d: 0, swing: 0, last: 0 }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function view(c, look, camYaw, dt, eyes) { if (away()) { eye.on = null; return camYaw; } const L = cab;
    let turned = yaw0(); if (L && (L.fresh && L.inT > .15 || L.st === 'move')) { turned += wrap(PI / 2 - turned) * (1 - Math.exp(-dt * 5)); face(turned, camYaw); }
    if (!L || eyes) { eye.on = null; if (!eyes) for (const Q of LIFTS) { if (c.x < X0 - .4 || c.x > X1 + .35 || abs(c.z - Q.z) > HZ + .4 || c.y > TOPY + .5) continue; const e = [c.x - X0 + .4, Q.z + HZ + .4 - c.z, c.z - Q.z + HZ + .4], i = e.indexOf(min(...e)); if (i === 0) c.x -= e[0]; else c.z += (i === 1 ? 1 : -1) * e[i]; } return camYaw; }
    const tall = cam.aspect < 1, k = 1 - Math.exp(-dt * (calm ? 2.6 : 3.6)), base = Math.atan2(.3, L.out); if (eye.on !== L) { const dx = c.x - look.x, dy = c.y - look.y, dz = c.z - look.z; eye.on = L; eye.d = hypot(dx, dy, dz); eye.yaw = Math.atan2(dx, dz); eye.pitch = Math.asin(clamp(dy / eye.d, -1, 1)); eye.swing = 0; eye.last = camYaw; }
    eye.swing = clamp(eye.swing + wrap(camYaw - eye.last), -.45, .45); eye.yaw += wrap(base + eye.swing - eye.yaw) * k; eye.pitch = lerp(eye.pitch, .2, k); eye.d = lerp(eye.d, tall ? 6.6 : 5.9, k); look.x = lerp(look.x, 41.25, k); look.z = lerp(look.z, L.z, k); look.y = lerp(look.y, L.y + (tall ? .7 : .85), L.st === 'move' ? 1 - Math.exp(-dt * 14) : k);
    const h = Math.cos(eye.pitch) * eye.d; c.set(look.x + Math.sin(eye.yaw) * h, look.y + Math.sin(eye.pitch) * eye.d, look.z + Math.cos(eye.yaw) * h); eye.last = eye.yaw; face(turned, eye.yaw); return eye.yaw; }

  // the wheels are moved once more after step(), so the walls have the last word
  const late = () => { if (away() || cab?.st === 'move') return; LIFTS.forEach(keepOut); const r = me()?.root; if (r) { r.position.x = pos.x; r.position.z = pos.z; } };

  function near(all) { if (away() || cab) return null; const k = level(); if (k < 0) return null; if (all) for (const L of LIFTS) all.push([X1 + .6, L.z, k ? 2.5 : 1.75, { label: '坐电梯', kind: 'lift' }]); for (const L of LIFTS) { if (pos.x < X1 - .1 || hypot(pos.x - X1 - .6, pos.z - L.z) > (k ? 2.5 : 1.75)) continue; if (two()) return { first: true, label: '先停车，再坐电梯', run: () => ctx.rides().stop() }; if (L.call === k || L.st === 'move' && L.to === k) return { first: true, label: '等电梯', run: () => toast('电梯来了', '请等一等。') };
      if (L.at === k && L.open > 0 && L.hold > 0) return { first: true, label: '走进电梯', run: () => { L.hold = 8; toast('门开着', '请走进电梯。'); } };
      return { first: true, label: '按电梯', run() { L.call = k; if (L.at !== k || L.st === 'move') toast('电梯来了', '请等一等。'); } }; } return null; }
  const around = (x, z) => x > X0 - .7 && x < X1 + 1.2 && LIFTS.some(L => Math.abs(z - L.z) < 1.7); // here the lift itself decides what is solid
  return { step, view, late, near, around, get riding() { return !!cab; }, test: { LIFTS, walls, shape, inCar, pick, reopen, push, meshes: () => draw.meshes, dims: { X0, X1, XD, HZ, HD, LW, DECK } } };
}
