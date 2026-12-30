// Under block 108: a long table and a round table for 为什么喜欢“圆”？ (data/quests.json, round). The bay right of the lift is free at every hour.
// It also tells js/quests.js where the people of that question stand, in the shape { on, at, who, go } of js/round_links.js.
import { T, G, Paint, MAT } from './core.js?v=12302222';
export const LONG = [-86.3, -28], ROUND = [-83.2, -28], CHESS = [-96.8, -27.6], MID = [-84.7, -28];
const TOP = .74, lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), SEAT = '#e2604d';
const WHO = { aunt: ['林阿姨', -84.75, -29.55, .25], rav: ['拉维叔叔', -84.15, -26.6, 1.57], wei: ['伟强叔叔', -82.25, -26.6, -1.57] };
let phase = 'wait', k = 0;
// neighbours for js/life.js; a scene like the others there, but it follows the question and not the clock
export const deckLife = h => [{ id: 'tables', when: 'DAE', dry: 1, must: () => phase !== 'wait' && phase !== 'done', who: [
  { c: h.cast('林阿姨', 'f', { skin: 2, hair: 'wavy', hairC: 1, face: 'oval', outfit: 'tee', topC: 2, bottom: 'trousers', lowC: 8, height: 2, build: 2, mouth: 1 }), at: WHO.aunt.slice(1, 3), yaw: WHO.aunt[3], act: 'clasp', in: 1 },
  { c: h.cast('拉维叔叔', 'm', { outfit: 'smart', skin: 6, hair: 'swept', hairC: 0, topC: 3, lowC: 0, bottom: 'trousers', height: 3, build: 3, face: 'oval', mouth: 1 }), at: WHO.rav.slice(1, 3), yaw: WHO.rav[3], act: 'talk', in: 1 },
  { c: h.cast('伟强叔叔', 'm', { skin: 3, hair: 'swept', hairC: 0, face: 'square', outfit: 'stripe', topC: 2, bottom: 'trousers', lowC: 14, height: 3, build: 3, glasses: 'square', mouth: 5 }), at: WHO.wei.slice(1, 3), yaw: WHO.wei[3], act: 'listen', in: 1 }],
  tick(S) { const [l, r, w] = S.actors; if (l) { const c = phase === 'cakes'; l.x = c ? -84.25 : WHO.aunt[1]; l.z = c ? -28.75 : WHO.aunt[2]; l.ry = c ? 1 : WHO.aunt[3]; } if (!w) return; const move = phase === 'carry', z = move ? lerp(-26.6, -28, ease(k)) : phase === 'wait' ? -26.6 : null;
    if (z === null) { r.x = -83.3; r.z = -29.65; r.ry = .1; w.x = -82.05; w.z = -28.9; w.ry = -.9; } else { r.x = -84.2; w.x = -82.2; r.z = w.z = z; r.ry = Math.PI / 2; w.ry = -Math.PI / 2; }
    r.act = move ? 'carry' : phase === 'wait' ? 'talk' : 'watch'; w.act = move ? 'carry' : phase === 'wait' ? 'listen' : 'clasp'; r.run = w.run = move && k > 0 && k < 1 ? .35 : 0; } }];
export function initDeck({ scene, pos, W, away, walkTo, home, back, folk, quests }) {
  const g = new T.Group(), y = W.floorAt(...MID), parts = {}; g.visible = false; scene.add(g);
  const part = (n, f) => { const p = new Paint(), o = new T.Group(); f(p); o.add(p.mesh(MAT.solid)); g.add(o); return parts[n] = o; };
  const cake = (p, x, z, h = y + TOP + .03) => { p.cyl('#c98a45', x, h, z, .058, .055, .036, {}, 20).cyl('#dba55e', x, h + .034, z, .046, .05, .008, {}, 20); for (let i = 0; i < 6; i++) p.ball('#c98a45', x + Math.cos(i * 1.047) * .026, h + .043, z + Math.sin(i * 1.047) * .026, [.011, .004, .011], {}, 1); };
  const plate = (p, x, z) => { p.cyl('#fff8ec', x, y + TOP + .012, z, .2, .15, .018, {}, 28); [[0, 0], [.11, 0], [-.055, .095], [-.055, -.095], [-.11, .0], [.055, .095], [.055, -.095]].forEach(a => cake(p, x + a[0], z + a[1])); };
  const stool = (p, x, z) => { p.cyl(SEAT, x, y + .4, z, .19, .19, .05, {}, 20).cyl(SEAT, x, y, z, .19, .13, .4, {}, 14); };
  function build() { if (g.userData.made) return; g.userData.made = 1;
    part('long', p => { const [x, z] = LONG; p.add(G.rbox(.74, .05, 2.5, .022), '#f3e7d3', [x, y + TOP - .015, z]); for (const a of [-1, 1]) for (const b of [-1, 1]) p.cyl('#8f979c', x + a * .28, y, z + b * 1.05, .025, .025, TOP - .03, {}, 10); for (const b of [-.75, 0, .75]) for (const a of [-1, 1]) stool(p, x + a * .66, z + b); stool(p, x, z + 1.62); });
    part('legs', p => { const [x, z] = ROUND; for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; p.cyl('#8f979c', x + Math.cos(a) * .42, y, z + Math.sin(a) * .42, .025, .025, TOP - .03, {}, 10); } });
    part('seats', p => { for (let i = 0; i < 6; i++) { const a = i * 1.047 + .52; stool(p, ROUND[0] + Math.cos(a) * 1.1, ROUND[1] + Math.sin(a) * 1.1); } });
    part('top', p => { p.cyl('#d2523f', 0, -.022, 0, .76, .76, .044, {}, 48).add(new T.TorusGeometry(.76, .022, 12, 64).toNonIndexed(), '#b8432f', [0, 0, 0], { r: [Math.PI / 2, 0, 0] }); });
    part('cakes', p => { plate(p, ...ROUND); }); part('cakes2', p => { plate(p, ...LONG); });
    part('lamps', p => { ['#ee5a48', '#f6bd4a', '#7ec46a', '#f3a5b2'].forEach((c, i) => { const x = LONG[0] + (i % 2 ? .12 : -.1), z = LONG[1] - .84 + i * .56, h = y + TOP + .01; p.ball(c, x, h + .15, z, [.15, .13, .15], {}, 3).cyl('#7a4a34', x, h, z, .06, .06, .03, {}, 14).cyl('#7a4a34', x, h + .27, z, .05, .05, .025, {}, 14); }); });
    { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const a = c.getContext('2d'); a.fillStyle = '#fffaf0'; a.fillRect(0, 0, 512, 256); a.strokeStyle = '#d2523f'; a.lineWidth = 10; a.strokeRect(12, 12, 488, 232); a.fillStyle = '#3d2f29'; a.textAlign = 'center'; a.textBaseline = 'middle'; a.font = '700 58px "Kaiti SC","STKaiti","Noto Sans SC",serif'; a.fillText('中秋快乐！', 256, 86); a.font = '700 42px "Kaiti SC","STKaiti","Noto Sans SC",serif'; a.fillText('请坐，一起分月饼。', 256, 170); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(.42, .21), new T.MeshBasicMaterial({ map: t })); m.position.set(ROUND[0] - .1, y + TOP + .13, ROUND[1] + .42); m.rotation.x = -.28; const o = parts.card = new T.Group(); o.add(m); g.add(o); } }
  // 'wait' the top stands on its edge between the two men, 'carry' it is carried over and set down, 'set' both tables ready, 'done' as the student leaves it
  let forced = '', put = {}; const now = () => { const q = quests?.(); return forced || (q?.stamped('round') || put.lamps && put.cakes ? 'done' : q?.begun('round') ? 'set' : 'wait'); };
  function show() { const p = phase, t = parts.top; for (const n of ['long', 'legs', 'seats']) parts[n].visible = n !== 'seats' || p === 'set' || p === 'done'; const c = p === 'wait' ? 0 : p === 'carry' ? k : 1, u = ease(Math.min(1, c)); t.position.set(ROUND[0], p === 'wait' ? y + .78 : y + (c < 1 ? .98 - .02 * Math.sin(c * 12) : TOP), lerp(-26.6, ROUND[1], u)); t.rotation.x = p === 'wait' ? Math.PI / 2 : 0;
    parts.cakes.visible = p === 'cakes' || p === 'set' || p === 'done' || !!put.cakes; parts.cakes2.visible = p === 'set' && !put.cakes; parts.lamps.visible = p === 'done' || !!put.lamps; parts.card.visible = p === 'done'; }
  function update(dt) { const near = !away() && Math.hypot(pos.x - MID[0], pos.z - MID[1]) < 60; if (near) build(); g.visible = near && !!g.userData.made; if (!g.visible) return; phase = now(); if (phase === 'carry') k = Math.min(1, k + dt / 3.6); show(); }
  const actor = (id, name) => folk()?.test.live.find(L => L.d.id === id)?.S?.actors.find(a => a.p?.v?.name === name || a.name === name)?.p || null;
  const at = { t: [-84.9, -26.9, 3], linayi: [-84.75, -29.55, 2.7], chen: [CHESS[0] + Math.cos(.5) * 1.25, CHESS[1] + Math.sin(.5) * 1.25, 2.6] };
  const link = { get on() { return !away() && pos.x > -400 && pos.x < 400 && Math.abs(pos.z) < 400; }, at, get who() { const S = id => folk()?.test.live.find(L => L.d.id === id)?.S?.actors; return { linayi: { p: S('tables')?.[0]?.p }, chen: { p: S('chess')?.[0]?.p } }; }, async go() { if (!await home()) walkTo?.(MID[0], -26.6, 1.4); } };
  return { update, link, scene: s => { forced = s; if (s === 'carry') k = 0; }, place: n => { put[n] = 1; }, get phase() { return phase; }, need: () => { const s = quests?.()?.begun('round') && quests().state('round'); return !!s && s.on === 'round' && !!s.ev.a && !s.ev.c; }, at };
}
