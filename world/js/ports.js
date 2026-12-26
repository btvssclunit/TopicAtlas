// The four places where one leaves Singapore, open for a visit: 樟宜机场, 兀兰关卡, 丹那美拉渡轮码头 (the halls of js/journeys.js) and the jetty at 樟宜尾.
// No destination yet: the student walks about, talks to people, reads the board, and chooses at the glowing spot.
import { T, Paint, MAT } from './core.js?v=12270739';
const { PI, sin, hypot } = Math; export let P = null;
export const ready = fetch('data/ports.json?v=12270739').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => P = d).catch(e => console.warn('ports.json', e));
const pad = (p, c, x, y, z, w, h, d, o) => p.box(c, x, y, z, w, h, d, .06, o);

// the board: only places that can really be reached from here, and no invented times
function board(R, k, x, z, names) {
  const { C, FONT } = k, W = 5.4, H = 2.5; pad(R.s, '#33404f', x, 1.15, z, W + .3, H + .3, .2); for (const m of [-1, 1]) { pad(R.s, '#5a6470', x + m * W * .42, 0, z, .18, 1.2, .3); R.solid(x + m * W * .42 - .25, x + m * W * .42 + .25, z - .25, z + .25); }
  R.sign('', W, H, x, 1.3 + H / 2, z + .13, 0, { draw: (g, a, b) => { g.fillStyle = '#22303f'; g.fillRect(0, 0, a, b); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `900 ${b * .15}px ${FONT}`; g.fillText(P.board, a * .045, b * .12); g.fillStyle = '#c9d4dd'; g.font = `600 ${b * .075}px ${FONT}`; g.fillText(P.boardEn, a * .045 + b * .36, b * .13);
    const n = names.length, col = n > 8 ? 3 : n > 4 ? 2 : 1, row = Math.ceil(n / col), h = Math.min(.18, .76 / row), f = Math.min(h * .68, n > 8 ? .098 : .13); names.forEach((t, i) => { const u = i % col, v = Math.floor(i / col), X = a * (.03 + u * .94 / col), Y = b * (.215 + v * h); g.fillStyle = v % 2 ? '#2c3d50' : '#34485e'; g.fillRect(X, Y, a * (.94 / col - .012), b * (h - .018)); g.fillStyle = '#fff8ea'; g.font = `700 ${b * f}px ${FONT}`; g.fillText(t, X + a * .018, Y + b * (h - .018) / 2, a * (.94 / col - .04)); }); } });
}
const say = (n, L) => { if (L?.length) { n.d.lines = L; n.d.line = L[0]; } };
function choosing(R, k, x, z) { R.pickAt = { k: 'pick', x, z, r: 1.4 }; R.armed = 0; R.anim.push(() => { if (hypot(k.pos.x - k.OX - x, k.pos.z - k.OZ - z) > 2.6) R.armed = 1; }); }

/** room for a visit. k: the building tools of journeys.js; names: the places on the board */
export function build(id, k, names) {
  const q = P.ports[id], h = q.hall, L = P.talk[h]; let R;
  if (h === 'cp') R = jetty(k); else {
    R = k.hall(h, h === 'wl' ? ['lane', 'hear', 'board'] : ['docs', 'lane', 'bag', 'hear', 'board']); const gate = R.st.lane.gate.z;
    R.people = R.people.filter(n => n.z > gate - 3 && n.id !== 'after'); for (const n of R.people) if (n.staff) say(n, L[n.kind] || [n.d.line]);
    const [gx, gz, yaw] = h === 'wl' ? [-3, 14.4, .5] : [8.2, 6.8, -1.2]; R.people.push({ kind: 'friend', reach: 2.2, x: gx, z: gz, yaw, d: { name: h === 'wl' ? '美娜' : h === 'tm' ? '丽莎' : '秀英', g: 'f', who: P.guest, lines: L.guest }, look: { adult: true, top: h === 'wl' ? k.C.green : k.C.blue } });
    if (h === 'wl') { board(R, k, 6.9, 9.4, names); choosing(R, k, 2.6, 11.4); } else { board(R, k, -2.4, 4.6, names); choosing(R, k, 1.7, 8.4); }
  }
  R.visit = id; R.tip = q.tip; return R;
}

// 樟宜尾: an open shelter on the water, wooden boats, no immigration, because 乌敏岛 is part of Singapore
function jetty(k) {
  const { C, Room, bx, sea, bench, tree, plant } = k, R = new Room('cp'), { s, w, f, l } = R, zb = -5.4; R.st = {}; R.gates = []; R.open = 1; R.spawn = [0, 13]; R.fog = [90, 420]; R.zones.push([-10.6, 10.6, zb, 16.6], [-1.5, 1.5, -13.2, zb + .1]);
  const m = sea(900, 520, -1.7); m.position.z = -254; R.g.add(m); bx(f, '#9fc97f', 0, -.6, 66, 260, .5, 100, { grad: [1, 1] }); bx(f, C.stone, 0, -2.6, zb - .3, 260, 2.5, 1.2); bx(f, '#e6dcc6', 0, -.6, 5.6, 260, .5, 21, { grad: [1, 1] });
  for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) bx(f, (i + j) % 2 ? '#e9ddc6' : '#dfd0b4', -10 + i * 2, -.12, zb + 1 + j * 2, 1.985, .12, 1.985, { j: .015, grad: [1, 1] });
  for (const x of [-9.6, -3.4, 3.4, 9.6]) for (const z of [zb + 1, 6.4]) s.cyl('#fffaf0', x, 0, z, .16, .16, 3.9, {}, 12); const lid = new Paint(), M = MAT.solid; lid.add(new T.BoxGeometry(1, 1, 1).toNonIndexed(), '#d5694f', [0, 4.5, .8], { s: [22.4, .2, 7.4], r: [.12, 0, 0], j: 0 }); bx(lid, '#f6efdf', 0, 3.9, .9, 21, .16, 6.4); R.lid = lid.mesh(M); R.g.add(R.lid); R.anim.push(() => { R.lid.visible = !(k.cam.position.y - k.FY > 3.1 && k.cam.position.z - k.OZ < 6 && k.cam.position.z - k.OZ > -4) && k.cam.position.y - k.FY < 9; });
  // rail with one opening, and the wooden landing
  for (const a of [-1, 1]) { for (const y of [.5, .98]) bx(s, C.white, a * 6.1, y, zb + .25, 9.2, .07, .07); for (let i = 0; i < 6; i++) s.cyl(C.white, a * (1.6 + i * 1.8), 0, zb + .25, .05, .05, 1, {}, 7); R.solid(a > 0 ? 1.6 : -10.8, a > 0 ? 10.8 : -1.6, zb - .2, zb + .5); for (const y of [.5, .98]) bx(s, C.white, a * 1.55, y, zb - 4, .07, .07, 8); for (let i = 0; i < 5; i++) s.cyl(C.white, a * 1.55, 0, zb - i * 2, .05, .05, 1, {}, 7); R.solid(a * 1.55 - .1, a * 1.55 + .1, -13.4, zb); }
  bx(f, '#b98e63', 0, -.18, -9.4, 3.4, .2, 8.2); for (let i = 0; i < 18; i++) bx(f, '#a67b52', 0, .022, -5.6 - i * .44, 3.4, .005, .05); R.solid(-1.7, 1.7, -13.6, -13.1); for (const x of [-1.5, 1.5]) for (const z of [-7.4, -12.8]) s.cyl(C.dark, x, -2.6, z, .15, .15, 3.7, {}, 8);
  const boat = c => { const p = new Paint(); p.ball(c, 0, .15, 0, [1.35, .85, 4.3], { grad: [.72, 1.06] }, 3); bx(p, '#c69a68', 0, .62, .2, 2, .1, 6); for (const x of [-.95, .95]) for (const z of [-1.7, .2, 2.1]) p.cyl(C.dark, x, .7, z, .05, .05, 1.6, {}, 6); p.box('#fff3d9', 0, 2.28, .2, 2.4, .14, 4.8, .06); for (const x of [-.7, .7]) bx(p, '#b98558', x, .95, .2, .4, .08, 3.6); for (const x of [-1.28, 1.28]) for (const z of [-1.6, 0, 1.6]) p.add(new T.TorusGeometry(1, .34, 6, 12).toNonIndexed(), '#33383d', [x, .35, z], { s: [.26, .26, .26], r: [0, PI / 2, 0], j: 0 }); return p.mesh(M); };
  const B = [['#3f8f7d', 3.6, -10.4, 0], ['#b8604a', -3.6, -9.6, PI], ['#3f5f8a', 9.6, -12, .5], ['#c9a23f', -11, -13, -.4]].map(([c, x, z, r], i) => { const o = boat(c); o.position.set(x, -1.5, z); o.rotation.y = r; R.g.add(o); return [o, i]; }), go = boat('#7b5a8c'); R.g.add(go); R.anim.push(t => { for (const [o, i] of B) { o.position.y = -1.5 + sin(t * 1.1 + i) * .07; o.rotation.z = sin(t * .9 + i) * .02; } const u = (t * .02) % 1; go.position.set(-90 + u * 180, -1.45, -44 - sin(u * PI) * 16); go.rotation.y = PI / 2; });
  for (const x of [-7.4, 7.4]) { bench(s, x, 1.4, 4, 0, C.teal); R.solid(x - 1.6, x + 1.6, .9, 1.9); } for (const x of [-9.9, 9.9]) plant(s, x, 15.6, '#e7a071', 1.3); for (let i = 0; i < 8; i++) tree(s, (i < 4 ? -46 : 13) + (i % 4) * 11, 20 + (i % 2) * 5, 1.3, i % 3 ? 'round' : 'palm', -.2);
  for (let i = 0; i < 26; i++) f.ball(['#6fae6a', '#8cc27c', '#5fa066'][i % 3], -200 + i * 16, -4, -205 - (i % 4) * 7, [15, 9 + i * 7 % 6, 9], { grad: [.85, 1.1] }, 1); // 乌敏岛 across the water
  R.sign([P.ports.cpft.zh], 6.4, .8, 0, 4.32, 6.62, 0, { bg: C.teal, ink: '#fffaf0', both: .24 }); bx(w, C.teal, 0, 3.9, 6.5, 6.6, .86, .2);
  const L = P.talk.cp, man = (kind, name, g, who, x, z, yaw, lines, top, o = {}) => R.people.push({ kind, id: kind, x, z, yaw, reach: 2.2, d: { name, g, who, lines, line: lines[0] }, look: { adult: true, top, low: '#33404f', bottom: 'long' }, ...o });
  man('boat1', '林伯', 'm', P.boatman, 2.7, -3.6, .3, L.boat1, C.cream, { staff: 1 }); man('boat2', '阿里', 'm', P.boatman, 1, -11.6, 0, L.boat2, C.aqua, { staff: 1 }); man('friend', '建华', 'm', P.guest, 6.2, 9.6, -.9, L.guest, C.green);
  { const p = new Paint(), b = (a, c, r = .035) => { const v = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = v.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); p.add(new T.CylinderGeometry(1, 1, 1, 7).toNonIndexed(), C.coral, a.map((q, i) => (q + c[i]) / 2), { s: [r, n, r], r: [e.x, e.y, e.z], j: 0 }); }; for (const z of [-.5, .55]) p.add(new T.TorusGeometry(1, .09, 6, 20).toNonIndexed(), '#33383d', [0, .34, z], { s: [.33, .33, .33], r: [0, PI / 2, 0], j: 0 }); b([0, .34, -.5], [0, .36, 0]); b([0, .36, 0], [0, .86, -.2]); b([0, .36, 0], [0, .8, .34]); b([0, .8, -.18], [0, .78, .34]); b([0, 1.02, .3], [0, .34, .55]); b([-.26, 1.03, .26], [.26, 1.03, .26]); b([0, .34, -.5], [0, .82, -.2]); bx(p, '#33383d', 0, .86, -.22, .16, .07, .28); const o = p.mesh(M); o.scale.setScalar(1.1); o.position.set(7.3, 0, 9.2); o.rotation.y = .7; R.g.add(o); R.solid(6.8, 7.8, 8.7, 9.8); }
  board(R, k, -6.6, 5.4, k.names); choosing(R, k, -2, 9.4); return R;
}
