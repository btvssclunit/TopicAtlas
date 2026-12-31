// The town road: a crossing with lights and a push button, a zebra with beacons, cars that obey both, and how the student and everyone else cross.
// js/kerb.js says where nobody may stand; js/road.js draws posts and paint; js/rides.js drives the bus and asks limit() here how fast it may go;
// js/life.js asks hold() before a walker leaves the kerb; js/main.js asks may(), steer(), hurry(), guard() and near(). Nobody is ever hit: a car stops, or the walker waits.
import { T, Paint, G, MAT, patch, clamp, lerp } from './core.js?v=12312209';
import * as W from './world.js?v=12312209';
import { makeKerb, streetKerb, EDGE } from './kerb.js?v=12312209';
import { townRoadAt } from './townplan.js?v=12312209';
import { shell, vanShell, driverIn, paneMat, TOWN } from './carkit.js?v=12312209';

const { sin, cos, atan2, hypot, abs, min, max, sqrt, sign, PI } = Math;
// outside the walking area the roads of js/townplan.js count too: no crossing there, so nobody on foot, ever
const roads = (x, z) => W.homeAt(x, z) > .16 ? W.roadAt(x, z) : min(W.roadAt(x, z), townRoadAt(x, z));
export const kerb = makeKerb({ road: roads, ground: W.groundAt, cross: W.ZEBRA.map(q => ({ ...q, half: W.ZEBRA_HALF - .1, reach: 4.3 })) });
export const LIFTDOOR = [[43, 32.35], [43, 43.05]]; // the third way over: the lifts of the bridge
const LEN = W.LANEC.getLength(), ahead = (a, b) => ((b - a) % LEN + LEN) % LEN, SIG = kerb.cross.findIndex(q => q.sig);
// where the two lanes pass the middle of each crossing
const LINES = kerb.cross.flatMap((q, i) => [-1.4, 1.4].map(o => { const [x, z] = kerb.world(q, 0, o); let b = 0, m = 1e9; for (let k = 0; k < 6000; k++) { const p = W.laneAt(k / 6000), d = hypot(p.x - x, p.z - z); if (d < m) { m = d; b = k / 6000; } } return { i, s: b * LEN }; }));
const STOP = 2.55, AMBER = 2.6, WALK = 7, FLASH = 9, MORE = 6, CARS = 8; // metres from the middle of the crossing to a waiting bumper; seconds of each light. MORE: for someone who has tapped a card

/* ---------- people who cross here, for js/life.js (when: M 清晨, D 白天, A 放学后, E 傍晚, N 夜晚) ---------- */
const mid = (i, b) => kerb.world(kerb.cross[i], 0, b), Z0a = mid(0, -4.3), Z0b = mid(0, 4.4), Z0c = mid(0, 6), Z1a = mid(1, -4.3), Z1b = mid(1, 4.6), X0 = [-2.4, 0, 2.4].map(b => mid(0, b)), X1 = [-2.4, 0, 2.4].map(b => mid(1, b)); // straight over the middle of the bars
export const roadScenes = ({ stu, cast }) => [
  { id: 'rd_school', when: 'MA', way: [[58, 29.4], Z0a, ...X0, Z0b, Z0c, [54, 48]], v: .95, who: [{ c: cast('带孩子的妈妈', 'f', { skin: 3, hair: 'bob', topC: 4, outfit: 'polo' }), side: -.42 }, { c: cast('上小学的哥哥', 'c', { skin: 3, hair: 'short', topC: 7 }), side: .36, back: .05 }, { c: cast('上小学的妹妹', 'c', { skin: 3, hair: 'twin', topC: 10 }), side: -.05, back: 1 }] },
  { id: 'rd_old', when: 'MDE', way: [[78, 32], Z1a, ...X1, Z1b, [83, 49]], v: .55, card: '', plus: 1, who: [{ c: cast('过马路的婆婆', 'of', { skin: 2, hair: 'bun', topC: 9, outfit: 'kurta' }), act2: 'pull', ride: 'trolley' }] },
  { id: 'rd_dog', when: 'ME', way: [[75, 31], Z1a, ...X1, Z1b, [87, 46]], v: 1.05, who: [{ c: cast('带狗过马路的邻居', 'm', { skin: 5, hair: 'crop', topC: 5, outfit: 'tee', bottom: 'shorts', shoes: 'sneaker' }), act2: 'leash', dog: ['#8a6146', .9] }] },
  { id: 'rd_work', when: 'DAEN', way: [[49, 29.6], Z0a, ...X0, Z0b, Z0c, [53.5, 48.5]], v: 1.2, who: [{ c: cast('赶路的上班族', 'f', { skin: 4, hair: 'pony', topC: 1, outfit: 'polo', bag: 'sling' }) }] },
  { id: 'rd_pair', when: 'DAN', way: [[91.5, 31], Z1a, ...X1, Z1b, [80, 47]], v: 1.1, who: [{ c: stu('回家的同学', 'm', 2, 'short'), side: -.36 }, { c: stu('一起回家的同学', 'f', 5, 'pony'), side: .36 }] },
  { id: 'rd_lunch', when: 'DN', way: [[54.5, 48.5], Z0c, Z0b, ...[...X0].reverse(), Z0a, [52, 29]], v: 1, who: [{ c: cast('买午饭的叔叔', 'm', { skin: 1, topC: 8, outfit: 'polo' }), act2: 'bagR', hold: 'lunch' }] }
];

/* ---------- vehicles: no makes, no badges, no company colours ---------- */
const GLASS = '#33464e', TYRE = '#2f2f33';
const HATCH = { ...TOWN, w: 1.68, l: 3.5, sill: .85, roof: 1.42, a0: .82, a1: .3, c1: -1.25, c0: -1.5 }, plates = (p, a, b) => { for (const z of [a, b]) p.add(G.rbox(.5, .12, .03, .004), '#f4f1e6', [0, .42, z], { j: 0 }); };
const VEH = {
  car: { l: 3.9, w: 1.72, ax: 1.25, r: .31, draw(p, c, g, i) { driverIn(p, TOWN, shell(p, g, c, TOWN), i); plates(p, 1.98, -1.98); } },
  hatch: { l: 3.5, w: 1.68, ax: 1.12, r: .3, draw(p, c, g, i) { driverIn(p, HATCH, shell(p, g, c, HATCH), i); plates(p, 1.78, -1.78); } },
  taxi: { l: 4, w: 1.74, ax: 1.28, r: .31, draw(p, c, g, i) { VEH.car.draw(p, c, g, i); const b = (k, x, y, z, w, h, d, r) => p.add(G.rbox(w, h, d, r), k, [x, y, z], { j: .01 }); b('#fffbe8', 0, 1.5, -.3, .72, .2, .24, .05); for (const s of [-1, 1]) b('#fff3d9', s * .87, .62, 0, .012, .16, 3.1, .005); } },
  van: { l: 4.4, w: 1.86, ax: 1.42, r: .33, draw(p, c, g, i) { vanShell(p, g, c, i); plates(p, 2.22, -2.22); } }
};
const FLEET = [['car', '#f7f4ea', 8], ['taxi', '#7a6bb0', 7.6], ['van', '#fffaf0', 7], ['hatch', '#d9604e', 7.8], ['car', '#6f95ab', 8.2]];

export function initTraffic(ctx) {
  const { scene, cam, pos, vel, W: WW, S, npcs, sfx, toast, tier, calm } = ctx, me = () => ctx.me(), mode = () => ctx.getMode(), rides = () => ctx.rides(), away = () => ctx.away();
  let time = 0, waitAt = -1, waitT = 0, tried = -9, bump = 0, bumped = -9, looked = -9, hinted = -99, entry = 0, idle = 0, stood = 0, onX = -1, tickT = 0, told = 0, moving = false, vol = 0;

  /* ---------- the lights ---------- */
  const L = { st: 'car', t: 0, ask: false, plus: false, extra: 0 }, busy = kerb.cross.map(() => 0), want = kerb.cross.map(() => 0), folk = new Map(); // folk: walker groups on a crossing, or waiting: group -> [crossing, on it?, until]
  const press = plus => { if (L.st === 'walk') return; L.ask = true; if (plus) L.plus = true; }, walkLeft = () => L.st === 'walk' ? FLASH + L.extra + max(0, WALK - L.t) : L.st === 'flash' ? max(0, FLASH + L.extra - L.t) : 0;
  function lights(dt) {
    L.t += dt; const go = (s) => { L.st = s; L.t = 0; }; const clear = !over(SIG);
    if (L.st === 'car' && L.ask && L.t > CARS) go('amber'); else if (L.st === 'amber' && L.t > AMBER) go('red'); else if (L.st === 'red' && L.t > 1.2 && clear) { go('walk'); L.extra = L.plus ? MORE : 0; L.ask = L.plus = false; } else if (L.st === 'walk' && L.t > WALK) go('flash'); else if (L.st === 'flash' && L.t > FLASH + L.extra) go('clear'); else if (L.st === 'clear' && L.t > 1.4 && !busy[SIG]) go('car');
  }

  /* ---------- the cars ---------- */
  const group = new T.Group(); group.name = 'traffic'; scene.add(group); const cars = [], n = tier === 'low' ? 4 : 5;
  const wp = new Paint(); wp.add(G.cyl(1, 1, 16), TYRE, [0, 0, 0], { s: [.32, .2, .32], r: [0, 0, PI / 2], j: 0 }).add(G.cyl(1, 1, 10), '#c9ced0', [0, 0, 0], { s: [.18, .215, .18], r: [0, 0, PI / 2], j: 0 }); for (let i = 0; i < 5; i++) wp.add(G.rbox(.225, .05, .3, .01), '#8d9497', [0, 0, 0], { r: [i * PI / 5, 0, 0], j: 0 }); const wheels = new T.InstancedMesh(wp.geometry(), MAT.pass, n * 4); wheels.frustumCulled = false; group.add(wheels);
  for (let i = 0; i < n; i++) { const [k, c, top] = FLEET[i], v = VEH[k], p = new Paint(), gl = new Paint(); v.draw(p, c, gl, i); const m = p.mesh(MAT.pass, tier === 'high'); m.add(gl.mesh(paneMat(), false)); m.rotation.order = 'YXZ'; if (k === 'taxi') { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const g = cv.getContext('2d'); g.fillStyle = '#fff6cf'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#4a3a33'; g.font = '900 27px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 64, 17); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; for (const s of [0, PI]) { const q = new T.Mesh(new T.PlaneGeometry(.62, .155), patch(new T.MeshBasicMaterial({ map: t }), { plain: 1 })); q.position.set(0, 1.5, -.3 + (s ? -.125 : .125)); q.rotation.y = s; m.add(q); } } group.add(m); cars.push({ m, k, len: v.l, ax: v.ax, r: v.r, top, s: 0, v: 0, roll: 0, x: 0, z: 0, yaw: 0, still: 0 }); }
  const bus = { len: 7.6, s: 0, v: 0, on: false, bus: 1 }, all = [...cars, bus];
  const gapTo = (f, me_) => { let g = LEN, q = null; for (const o of all) { if (o === me_ || o === bus && !bus.on) continue; const d = ahead(f, o.s - o.len / 2); if (d < g && d < LEN - 12) { g = d; q = o; } } return [g, q]; };
  { // spread along the road, never on a crossing and never on the bus
    let s = 12; for (const c of cars) { for (let k = 0; k < 40; k++, s += 2) if (LINES.every(l => ahead(s + 5, l.s + 5) > 11 && ahead(l.s, s) > 7)) break; c.s = s % LEN; s += LEN / (n + 1.4); } }
  const over = i => all.some(c => (c !== bus || bus.on) && LINES.some(l => l.i === i && (ahead(l.s - 1.8, c.s + c.len / 2) < c.len + 3.6) /* the same line as in limit: before it a car waits, after it it is on the crossing */));
  // may someone step off the kerb now? Only when no wheel is on the crossing and every car near it stands, or can stop with ease
  const safe = i => !over(i) && all.every(c => c === bus && !bus.on || LINES.every(l => { if (l.i !== i) return true; const f = c.s + c.len / 2, d = ahead(l.s - STOP, f) < STOP - 1.8 ? 0 : ahead(f, l.s - STOP); return d > 30 || c.v < .3 || d > c.v * c.v / 7 + .6; }));
  const open = (i, need = 0) => i === SIG ? L.st === 'walk' && walkLeft() > need && !over(i) : safe(i);
  // the greatest speed for a vehicle whose middle is at s: for lights, people, and the one in front. Also used by the bus
  function limit(c, top) { const f = c.s + c.len / 2, slow = d => sqrt(2 * 3.4 * max(0, d - .05)); let v = top, hard = false; const [g, o] = gapTo(f, c); if (o) v = min(v, sqrt(2 * 3.4 * max(0, g - 1.5) + (o.v || 0) ** 2 * .8));
    for (const l of LINES) { const d = ahead(l.s - STOP, f) < STOP - 1.8 ? 0 : ahead(f, l.s - STOP); /* a nose just over its line has not reached the bars: it still waits */ if (d > 34) continue; let halt = false; const can = d > c.v * c.v / 10; if (busy[l.i]) { halt = true; if (!can) hard = true; } else if (l.i === SIG) halt = L.st !== 'car' && (L.st !== 'amber' || can); else if (want[l.i] > time) halt = can;
      if (!halt && o && o.v < 3) { const room = ahead(l.s + 1.7, o.s - o.len / 2); if (room < c.len + 1.6 && g > d) halt = true; } // never stop on the crossing itself
      if (halt) v = min(v, slow(d)); }
    return [v, hard]; }
  const P1 = new T.Vector3(), P2 = new T.Vector3(), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), ONE = new T.Vector3(), PT = new T.Vector3(), at = (s, o) => W.LANEC.getPointAt(((s / LEN) % 1 + 1) % 1, o);
  const close = (s, half, len) => { if (away() || rides()?.kind === 'bus' || pos.y > W.groundAt(pos.x, pos.z) + 1.6) return false; for (let u = len / 2 - 1.4; u < len / 2 + 1.3; u += .45) { at(s + u, PT); if (hypot(PT.x - pos.x, PT.z - pos.z) < half) return true; } return false; }; // the last net: the student is right at the front of a vehicle, so it does not move at all, whatever anything else says
  function drive(dt, show) { let k = 0; for (const c of cars) { let [v, hard] = limit(c, c.top); at(c.s + c.len / 2, P1); at(c.s + c.len / 2 + 4, P2); const a1 = atan2(P2.x - P1.x, P2.z - P1.z), bend = abs(atan2(sin(a1 - c.yaw), cos(a1 - c.yaw))); v = min(v, c.top / (1 + bend * 1.9));
      if (!away() && rides()?.kind !== 'bus') for (let u = 1; u < 8; u += .8) { at(c.s + c.len / 2 + u, P2); if (hypot(P2.x - pos.x, P2.z - pos.z) < (time < (c.go || 0) ? 1.1 : onX >= 0 ? 1.5 : 1.2)) { v = min(v, sqrt(6 * max(0, u - 1.6))); hard = true; break; } } // one more look at the lane ahead, whatever the lights say
      c.v = max(0, c.v + clamp(v - c.v, -(hard ? 14 : 6.5) * dt, 2.4 * dt)); if (v < .02) c.v = max(0, c.v - 6 * dt); if (close(c.s, VEH[c.k].w / 2 + .2, c.len)) c.v = 0; c.still = c.v < .1 ? c.still + dt : 0; if (c.still > 2.5 && onX >= 0 && LINES.some(l => l.i === onX && ahead(l.s - 1.8, c.s + c.len / 2) < c.len + 3.6)) c.go = time + 4; /* a car that stands on the crossing beside the student rolls off it, so that the two do not wait for each other */ c.s = (c.s + c.v * dt) % LEN; at(c.s + c.ax, P1); at(c.s - c.ax, P2); c.yaw = atan2(P1.x - P2.x, P1.z - P2.z); const y1 = W.groundAt(P1.x, P1.z), y2 = W.groundAt(P2.x, P2.z); c.x = (P1.x + P2.x) / 2; c.z = (P1.z + P2.z) / 2; c.m.position.set(c.x, (y1 + y2) / 2 + .03, c.z); c.m.rotation.set(-atan2(y1 - y2, c.ax * 2), c.yaw, 0); c.roll += c.v * dt / c.r;
      const near = hypot(c.x - pos.x, c.z - pos.z) < (tier === 'low' ? 55 : 85); c.m.visible = near; c.m.castShadow = tier === 'high' && hypot(c.x - pos.x, c.z - pos.z) < 26; if (show && near) for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { P1.set(a * (VEH[c.k].w / 2 - .1), c.r, b * c.ax).applyEuler(c.m.rotation).add(c.m.position); E.set(c.roll, c.yaw, 0); wheels.setMatrixAt(k++, M4.compose(P1, Q.setFromEuler(E), ONE.setScalar(c.r / .32))); } }
    wheels.count = k; wheels.instanceMatrix.needsUpdate = true; }

  /* ---------- what the lights show: one small picture, painted again only when it changes ---------- */
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g2 = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; let shown = '';
  const man = (x, y, s, c, walk) => { g2.save(); g2.translate(x, y); g2.scale(s, s); g2.strokeStyle = g2.fillStyle = c; g2.lineCap = g2.lineJoin = 'round'; g2.lineWidth = 6; g2.beginPath(); g2.arc(walk ? 2 : 0, -22, 6, 0, 7); g2.fill(); g2.beginPath(); if (walk) { g2.moveTo(1, -12); g2.lineTo(-1, 4); g2.lineTo(9, 12); g2.lineTo(8, 24); g2.moveTo(-1, 4); g2.lineTo(-7, 14); g2.lineTo(-14, 22); g2.moveTo(1, -10); g2.lineTo(11, -4); g2.lineTo(15, 3); g2.moveTo(1, -10); g2.lineTo(-8, -4); g2.lineTo(-10, 5); } else { g2.moveTo(0, -12); g2.lineTo(0, 4); g2.moveTo(-4, 4); g2.lineTo(-4, 24); g2.moveTo(4, 4); g2.lineTo(4, 24); g2.moveTo(-8, -11); g2.lineTo(-9, 5); g2.moveTo(8, -11); g2.lineTo(9, 5); } g2.stroke(); g2.restore(); };
  function paint() { const w = L.st === 'walk', f = L.st === 'flash', left = f ? Math.ceil(FLASH + L.extra - L.t) : 0, blink = f && L.t % 1 > .5, key = [L.st, left, blink, L.ask].join(); if (key === shown) return; shown = key; const g = g2; g.fillStyle = '#1b1e20'; g.fillRect(0, 0, 256, 256);
    man(40, 44, 1.25, w || f ? '#3b2523' : '#ff4a35', 0); man(40, 124, 1.25, w || f && !blink ? '#36e07c' : '#1d3327', 1); if (left) { g.fillStyle = '#5ff09a'; g.font = '900 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(left, 40, 208); }
    [['#ff4a35', '#40211d', L.st !== 'car' && L.st !== 'amber'], ['#ffb52e', '#40331a', L.st === 'amber'], ['#37dc7a', '#1b3626', L.st === 'car']].forEach(([a, b, on], i) => { g.fillStyle = on ? a : b; g.beginPath(); g.arc(120, 42 + i * 80, 32, 0, 7); g.fill(); });
    g.fillStyle = '#f2c230'; g.fillRect(164, 0, 92, 128); g.fillStyle = '#4a3a33'; g.font = '900 38px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.ask ? '等' : '按', 210, 26); g.fillStyle = L.ask ? '#ff4a35' : '#fffaf0'; g.beginPath(); g.arc(210, 82, 32, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#4a3a33'; g.stroke();
    g.fillStyle = '#2c6fb8'; g.fillRect(164, 136, 92, 120); g.fillStyle = '#fffaf0'; g.fillRect(180, 178, 60, 40); g.fillStyle = '#f4bf4b'; g.fillRect(188, 190, 14, 12); man(210, 158, .4, '#5ff09a', 1); tex.needsUpdate = true; }
  { const A = [], U = [], quad = (x, y, z, d, w, h, [a, b, c, e]) => { const r = [d[1], -d[0]]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { A.push(x + r[0] * i * w / 2, y + j * h / 2, z + r[1] * i * w / 2); U.push((i < 0 ? a : a + c) / 256, 1 - (j < 0 ? b + e : b) / 256); } };
    const q = W.ZEBRA[SIG]; q.posts.forEach(([x, z], k) => { const s = k ? 1 : -1, y = W.groundAt(x, z), u = q.u.map(v => v * s), v = [q.u[1] * s, -q.u[0] * s], put = (d, off, yy, w, h, cell) => quad(x + d[0] * off, y + yy, z + d[1] * off, d, w, h, cell); put(u, .305, 3.25, .36, 1.12, [82, 0, 78, 256]); put(v, .305, 2.2, .4, 1.28, [0, 0, 80, 256]); const n_ = u.map(t => -t); put(n_, .165, 1.02, .24, .32, [164, 0, 92, 128]); put(n_, .165, 1.36, .2, .26, [164, 136, 92, 120]); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T.Mesh(g, patch(new T.MeshBasicMaterial({ map: tex }), { plain: 1 })); m.name = 'signal'; group.add(m); }

  /* ---------- the student ---------- */
  const town = () => !away() && rides()?.kind !== 'bus', X = (x, z) => kerb.at(x, z), low = (x, z, y) => kerb.on(x, z, y ?? pos.y);
  let block = null; const begin = () => { block = null; };
  // the other places: the same rule, from the roads they hand over (roads and crossings of each place, js/kerb.js)
  let Pl = null, Pk = '', Pc = null, Pt = -1; const place = () => { const Z = ctx.place?.() || null, now = performance.now(); if (Z !== Pl || now - Pt > 200) { Pl = Z; Pt = now; const r = Z?.roads, key = r?.length ? r.join('|') : ''; if (key !== Pk) { Pk = key; Pc = key ? streetKerb(r, Z.crossings) : null; } } return Pc; }, bars = (x, z) => { const s = place(); return !!s && s.no(x, z); }, step = (x0, z0, x, z) => { const s = place(); if (!s) return true; if (s.road(x, z) < 0 && s.road(x0, z0) >= 0 && s.at(x, z) >= 0 && Pl.crossClear && !Pl.crossClear()) return false; /* a vehicle is still rolling over this crossing: one moment */ if (!s.no(x, z)) return true; const out = s.no(x0, z0); if (out && s.road(x, z) > s.road(x0, z0)) return true; if (!block) block = 'kerb'; return false; };
  // may the student go from (x0, z0) to (x, z)? f is the floor there. Off the road, always; on to it, only at a crossing, and only when it is time
  function may(x0, z0, x, z, f) { if (!kerb.on(x, z, f)) return true; const i = X(x, z), was = kerb.on(x0, z0, pos.y); if (i < 0) { if (was && X(x0, z0) < 0) return true; const l = hypot(x - x0, z - z0) || 1, e = .3, nx = W.roadAt(x0 + e, z0) - W.roadAt(x0 - e, z0), nz = W.roadAt(x0, z0 + e) - W.roadAt(x0, z0 - e), k = hypot(nx, nz) || 1; if (!block && -((x - x0) * nx + (z - z0) * nz) / l / k > .55 && !was) block = 'kerb'; return false; }
    const q = kerb.cross[i], b0 = kerb.local(q, x0, z0)[1], b1 = kerb.local(q, x, z)[1]; if (was && (granted || abs(b0) < 2.2) || abs(b1) >= abs(b0) || abs(b1) > 2.2 && W.roadAt(x, z) > 0) return true; /* the kerb itself is still pavement */ tried = time; want[i] = time + 1.2; if (waitAt !== i) { waitAt = i; waitT = 0; } if (i === SIG && (ctx.auto() || rides()?.active)) press(); // someone being taken there presses by themselves
    if (waitT > (i === SIG ? .25 : .9) && open(i, 2.2)) { entry = sign(b0); granted = 1; return true; } block = 'wait'; return false; }
  const waiting = () => block === 'wait';
  let sx = 0, sz = 0; function steer(dt, ix, iy, cy) { moving = hypot(ix, iy) > .05; const d = hypot(pos.x - sx, pos.z - sz); sx = pos.x; sz = pos.z; if (onX < 0 || !town()) { idle = 0; return [ix, iy]; } idle = d > .4 * dt && moving ? 0 : idle > 1.6 && !moving ? idle : idle + dt; if (idle < (moving ? 2.6 : 1.6) || idle > 30) return [ix, iy]; const q = kerb.cross[onX], [x, z] = kerb.world(q, 0, -entry * 5), a = x - pos.x, b = z - pos.z, l = hypot(a, b) || 1, s = sin(cy), c = cos(cy); return [(a * c - b * s) / l * .4, (a * s + b * c) / l * .4]; } // nobody stays in the middle of the road: 云帆 walks on to the other side
  const hurry = () => onX < 0 || !town() || rides()?.active ? 1 : onX === SIG && walkLeft() < 4 || onX !== SIG && crossT > 5 ? .85 : .6; // nobody runs over a crossing; when the time is nearly up the steps get quicker
  // an old saved place in the road, or a push from somebody: back to the pavement
  const RING = W.LANEC.getSpacedPoints(120), isle = (x, z) => { let c = false; for (let i = 0, j = RING.length - 1; i < RING.length; j = i++) { const a = RING[i], b = RING[j]; if (a.z > z !== b.z > z && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; }; // the green in the middle of the two turning loops: no crossing leads there
  // put down on a road by an arrival, a door or a push: to the pavement
  function rescue(px, pz, free) { const s = place(); if (!s || mode() !== 'play' || !bars(pos.x, pos.z)) return; if (!bars(px, pz) && hypot(px - pos.x, pz - pos.z) < 1) { pos.x = px; pos.z = pz; return; } const p = s.pavement(pos.x, pos.z, free, 16); if (p) { pos.x = p[0]; pos.z = p[1]; } }
  let gx = 0, gz = 0;
  function guard(px, pz, free, put) { const far = hypot(px - gx, pz - gz) > 3; gx = pos.x; gz = pos.z; if (far && town() && low(pos.x, pos.z)) { const p = kerb.pavement(pos.x, pos.z, free, 14); if (p) { put(...p); gx = pos.x; gz = pos.z; return; } } // set down on a crossing by an old save or the map: starts on the pavement
    if (town() && (isleT -= .016) < 0) { isleT = 1; if (pos.y < W.groundAt(pos.x, pos.z) + 2.4 && isle(pos.x, pos.z) && kerb.at(pos.x, pos.z) < 0) { const p = kerb.pavement(pos.x, pos.z, (x, z) => !isle(x, z) && free(x, z), 24); if (p) return put(...p); } }
    if (town() && !granted && rides()?.kind !== 'bus' && low(pos.x, pos.z) && kerb.at(pos.x, pos.z) >= 0 && W.roadAt(pos.x, pos.z) < min(0, W.roadAt(px, pz))) { pos.x = px; pos.z = pz; return; } // others who wait do not push anybody over the line
    if (!town() || !kerb.no(pos.x, pos.z, WW.floorAt(pos.x, pos.z, pos.y))) return; if (!kerb.no(px, pz, WW.floorAt(px, pz, pos.y))) { pos.x = px; pos.z = pz; return; } const p = kerb.pavement(pos.x, pos.z, free, 14) || kerb.pavement(pos.x, pos.z, undefined, 14); if (p) put(...p); }
  const parkAt = (x, z) => W.roadAt(x, z) < .5 && W.floorAt(x, z, pos.y) < W.groundAt(x, z) + 1.2 ? kerb.pavement(x, z, (a, b) => W.roadAt(a, b) > .6 && kerb.at(a, b, .6) < 0, 9) : null; // nothing is left standing on the road
  const push = () => { const k = rides()?.kind; if (k !== 'bike' && k !== 'kick' || !town() || pos.y > W.groundAt(pos.x, pos.z) + 1.2) return false; return kerb.cross.some(q => { const [a, b] = kerb.local(q, pos.x, pos.z); return abs(a) < 2.1 && abs(b) < 4.7; }); };

  /* ---------- the picture that shows the way ---------- */
  const PIC = { zebra: '<rect width="44" height="44" rx="9" fill="#2c6fb8"/><path d="M22 5 39 37H5Z" fill="#fff"/><path d="M12 33h4M20 33h4M28 33h4" stroke="#222" stroke-width="3"/><circle cx="23" cy="15" r="2.6"/><path d="m23 18-1 6 4 5m-4-5-4 5m4-10 4 3m-4-3-4 4" stroke="#222" stroke-width="2.4" fill="none" stroke-linecap="round"/>', signal: '<rect x="8" width="28" height="44" rx="7" fill="#1b1e20"/><circle cx="22" cy="12" r="7" fill="#7a2b22"/><circle cx="23" cy="24" r="2.8" fill="#36e07c"/><path d="m22 27-1 6 4 6m-4-6-4 6m5-11 4 4m-4-4-5 4" stroke="#36e07c" stroke-width="2.6" fill="none" stroke-linecap="round"/>', bridge: '<rect width="44" height="44" rx="9" fill="#2c6fb8"/><path d="M4 36h7v-6h5v-6h5v-6h18M39 18v18" stroke="#fff" stroke-width="3.4" fill="none"/><circle cx="27" cy="7" r="2.6" fill="#fff"/><path d="m27 10-1 5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' };
  function nearestWay() { const deep = (x, z) => { for (let i = 1; i < 24; i++) if (W.roadAt(lerp(pos.x, x, i / 24), lerp(pos.z, z, i / 24)) < -1.2) return 45; return 0; }; const O = kerb.cross.flatMap(q => kerb.ends(q).map(([x, z]) => ({ x, z, zh: q.sig ? '有红绿灯的过路处' : '斑马线', pic: q.sig ? 'signal' : 'zebra' }))).concat(LIFTDOOR.map(([x, z]) => ({ x, z, zh: '行人天桥', pic: 'bridge' }))); for (const o of O) o.d = hypot(o.x - pos.x, o.z - pos.z) + deep(o.x, o.z); return O.sort((a, b) => a.d - b.d)[0]; }
  function sideOf(x, z) { cam.getWorldDirection(P1); const l = hypot(P1.x, P1.z) || 1, f = [P1.x / l, P1.z / l], dx = x - pos.x, dz = z - pos.z, ff = dx * f[0] + dz * f[1], rr = -dx * f[1] + dz * f[0]; return [abs(rr) > abs(ff) ? rr > 0 ? '右边' : '左边' : ff > 0 ? '前面' : '后面', Math.round(atan2(rr, ff) * 57.3)]; }
  function hintAway(s) { hinted = time; S.roadTip = 1; ctx.save?.(); const c = s.nearest(pos.x, pos.z, q => s.ends(q).some(([x, z]) => ctx.free(x, z))); if (!c) { const t = '马路上有车，请走人行道。'; toast('这里不能走上马路', t); ctx.speak?.(t, 'c', undefined, 1); return; }
    const { x, z } = c, [side, deg] = sideOf(x, z), text = `这里不能过马路。最近的斑马线在${side}。`; ctx.invite?.()?.show({ who: '斑马线', text, go: () => ctx.goTo(x, z) }); picture('zebra', deg); ctx.speak?.(text, 'c', undefined, 1); }
  function hint() { { const s = place(); if (s) return hintAway(s); } const w = nearestWay(), inv = ctx.invite?.(); if (!inv) return; hinted = time; const [side, deg] = sideOf(w.x, w.z), text = `这里不能过马路。最近的${w.zh}在${side}。`;
    inv.show({ who: w.zh, text, go: () => ctx.access.walkTo(w.x, w.z, .5) }); picture(w.pic, deg);
    if (!S.roadTip) { S.roadTip = 1; ctx.save?.(); } ctx.speak?.(text, 'c', undefined, 1); }
  function picture(pic, deg) { const i = document.querySelector('#invite>i'); if (i) { i.style.cssText = 'background:none;width:78px;height:44px;display:flex;align-items:center;gap:4px'; i.innerHTML = `<svg width="44" height="44" viewBox="0 0 44 44">${PIC[pic]}</svg><svg width="30" height="30" viewBox="0 0 30 30" style="transform:rotate(${deg}deg)"><path d="M15 27V6M6 14l9-10 9 10" fill="none" stroke="#e2604d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; } }

  /* ---------- everybody else ---------- */
  // js/life.js asks once a step for a group that walks a route: must it stand still now? People stop, look to both sides, and go when it is safe and there is time for all of them
  function cuts(R) { if (R.cuts) return R.cuts; const C = [], n = R.p.length; let a = -1; for (let i = 0; i < n * 2 && C.length < 8; i++) { const p = R.p[i % n], on = kerb.on(p[0], p[1]); if (on && a < 0 && (i > 0)) { a = i; } if (!on && a >= 0) { const s0 = R.s[a % n] + (a >= n ? R.len : 0), s1 = R.s[i % n] + (i >= n ? R.len : 0); if (!C.some(c => abs(((c.a - s0) % R.len + R.len) % R.len) < .1)) C.push({ a: s0 % R.len, l: s1 - s0, i: max(0, X(...R.p[(a + i >> 1) % n])) }); a = -1; } } return R.cuts = C; }
  function hold(S_, R, d, dt) { const C = cuts(R); if (!C.length) return 0; const back = max(...d.who.map(w => w.back || 0)), front = d.who.some(w => w.dog) ? 1.5 : .3, s = ((S_.s % R.len) + R.len) % R.len, to = (a, b) => ((b - a) % R.len + R.len) % R.len;
    for (const c of C) { const past = to(c.a - front, s); if (past < c.l + front + back + .2) { // on the crossing now
        if (!S_.crossed) { if (S_.seenOnce) { S_.crossed = 1; } else { S_.s -= past + .4; S_.seenOnce = 1; return 1; } } /* made in the middle of the road: starts at the kerb instead */ folk.set(S_, [c.i, 1, time + .6]); S_.lookT = 0; return 0; }
      const d0 = to(s, c.a - front); if (d0 < .25) { S_.seenOnce = 1; if (S_.crossed && S_.wx !== c.a) S_.crossed = 0; if (S_.crossed) { folk.set(S_, [c.i, 1, time + .6]); return 0; } S_.wx = c.a; S_.wt = (S_.wt || 0) + dt; S_.lookT = S_.wt; folk.set(S_, [c.i, 0, time + .6]); if (c.i === SIG && S_.wt > .8) { if (d.plus && !S_.tap) { S_.tap = 1; S_.wave = 1; if (!told && hypot(kerb.cross[SIG].x - pos.x, kerb.cross[SIG].z - pos.z) < 13 && mode() === 'play' && town()) { told = 1; toast('婆婆拍了卡', '绿人会亮得久一点，让她慢慢走。', 5200); } } press(!!d.plus); }
        if (S_.wt > 1.7 && open(c.i, (c.l + front + back) / d.v * .92)) { S_.crossed = 1; S_.wt = 0; S_.lookT = 0; S_.tap = 0; folk.set(S_, [c.i, 1, time + .6]); return 0; } return 1; } }
    S_.crossed = 0; S_.wt = 0; S_.lookT = 0; S_.seenOnce = 1; return 0; }
  const wide = R => cuts(R).length ? .55 : 9; // how far someone may step aside on a route that crosses

  function near() { if (!town() || mode() !== 'play' || onX >= 0 || pos.y > W.groundAt(pos.x, pos.z) + 1.2) return null; const q = kerb.cross[SIG], [a, b] = kerb.local(q, pos.x, pos.z); if (abs(a) > 3 || abs(b) > 5.6 || L.st === 'walk') return null; return { first: true, label: L.ask ? '等绿人' : '按按钮', run() { if (!L.ask) { press(); toast('按了按钮', '请站在黄线后面，等绿人。'); } else toast('红人还亮着', '再等一会儿，绿人就来了。'); } }; }

  let okx = 0, okz = 0; function feel(dt) {
    if (place() && mode() === 'play') { if (!bars(pos.x, pos.z)) { okx = pos.x; okz = pos.z; } else if (hypot(okx - pos.x, okz - pos.z) < 1.5) { pos.x = okx; pos.z = okz; } } // a passer-by does not push anybody off the pavement
    // the kerb is felt: a look to the right, the left and the right again, and once the picture with the way
    if (block === 'kerb' && mode() === 'play' && moving) { bump += dt; bumped = time; } else if (time - bumped > .6) bump = 0; if ((bump > .1 || block === 'wait') && time - looked > 5) looked = time; if (bump > .25 && (!S.roadTip || bump > 2.6) && time - hinted > (S.roadTip ? 60 : 0) && mode() === 'play' && !ctx.auto()) hint(); if (block === 'wait' && waitAt === SIG && waitT > .5 && time - warned > 14 && L.st !== 'walk') { warned = time; toast('红人亮着', '按按钮，等绿人亮了再走。'); }
    { const m = me(), u = time - looked; if (m) { if (u < 2.1) { m.look = lerp(m.look || 0, u < .7 ? -1.2 : u < 1.4 ? 1.2 : u < 1.9 ? -1.2 : 0, 1 - Math.exp(-dt * 12)); turned = 1; } else if (turned) { m.look = 0; turned = 0; } } }
  }
  function update(dt, t) { dt = min(dt, .05); time += dt; const show = !away(); group.visible = show; if (!show) { lastKey = ''; onX = -1; feel(dt); return; }
    for (const [k, v] of folk) if (v[2] < time || !k.root?.parent) folk.delete(k); busy.fill(0); for (const v of folk.values()) { if (v[1]) busy[v[0]]++; else want[v[0]] = max(want[v[0]], time + .4); }
    onX = town() && low(pos.x, pos.z) ? X(pos.x, pos.z) : -1; if (onX >= 0 && !granted) { if (abs(kerb.local(kerb.cross[onX], pos.x, pos.z)[1]) < 2.2) granted = 1; else onX = -1; /* only the toes are over the edge */ } if (onX >= 0) offT = 0; else if ((offT += dt) > .5) granted = 0; crossT = onX >= 0 ? crossT + dt : 0; if (onX >= 0) { busy[onX]++; if (!entry) entry = sign(kerb.local(kerb.cross[onX], pos.x, pos.z)[1]) || 1; } else entry = 0;
    if (onX >= 0 || time - tried > .5) { if (waitAt >= 0 && waitAt !== SIG && onX < 0 && time - tried < 3) want[waitAt] = time + .3; if (time - tried > 3 || onX >= 0) waitAt = -1; } if (waitAt >= 0) waitT += dt;
    { let i = -1; if (onX < 0 && town()) i = kerb.cross.findIndex(q => { const [a, b] = kerb.local(q, pos.x, pos.z); return abs(a) < 1.7 && abs(b) < 4.4 && pos.y < W.groundAt(pos.x, pos.z) + 1.2; }); stood = i >= 0 ? stood + dt : 0; if (i >= 0 && i !== SIG && stood < 5) want[i] = max(want[i], time + .3); } // cars stop for someone who stands at the zebra, and drive on if that person only stands there
    lights(dt); drive(dt, show); paint();
    feel(dt);
    // for people who cannot see the lights: slow ticks while the red man shows, quick ones for the green man
    { const q = kerb.cross[SIG], d = hypot(q.x - pos.x, q.z - pos.z); vol = clamp(1.25 - d / 12); if (vol > .03 && mode() === 'play' && town() && (tickT -= dt) < 0) { const go = L.st === 'walk' || L.st === 'flash'; tickT = go ? .13 : 1.1; sfx.tick?.(vol, go); } } }
  let warned = -99, turned = 0, lastKey = '', crossT = 0, isleT = 0, granted = 0, offT = 0;
  return { close, kerb, step, bars, rescue, place, parkAt, isle, may, begin, waiting, steer, hurry, guard, push, hold, wide, near, update, press, cars, group,
    bus: (s, v, on) => { bus.s = s; bus.v = v; bus.on = on; return limit(bus, 9); }, room: s => cars.every(c => { const d = ahead(s, c.s); return min(d, LEN - d) > (c.len + bus.len) / 2 + 3; }) && LINES.every(l => { const d = ahead(s, l.s); return min(d, LEN - d) > 8; }),
    get on() { return onX; }, get light() { return L; }, test: { L, LINES, LEN, all, busy, want, folk, safe, open, over, limit, hint, nearestWay, get block() { return block; }, get waitAt() { return waitAt; }, walkLeft, SIG } };
}
