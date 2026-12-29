// 郑爷爷去哪儿了？ (data/quests.json, music): 朵朵 and her pink water bottle, and two short films: that evening at the pavilion, and Tuesday morning at the exercise corner.
import { T, Paint, MAT } from './core.js?v=12300224';
import { makePerson } from './people.js?v=12300224'; import { strike } from './life.js?v=12300224';
const { sin, cos, PI, min } = Math, LEAD = [-55.9, 57.1], PINK = '#ee8fae', HOME = [-87.35, 4.55, -.9], KID = { name: '朵朵', g: 'c', fem: true, avatar: { hair: 'pigs', hairC: '#4a3630', outfit: 'tee', topC: '#f4cf7d', bottom: 'shorts', lowC: '#4f86b8', shoes: 'sneaker', shoeC: '#fffaf0', socks: 'ankle', sockC: 0, bag: 'none', glasses: 'none', hold: 'none', watch: 'none', skin: 1 } };
export function initDrill({ scene, npcs, pos, W, away, quests, visible, reel, morning, me, getMode, knock }) {
  const floor = (x, z) => W.groundAt(x, z); // the paving itself, never the roof above it
  const hand = new T.Vector3(), real = (id, i) => npcs.find(n => n.id === id && n.i === i);
  /* ---------- the bottle: with 郑爷爷, then in 云帆's hand, then with 朵朵 ---------- */
  const bottle = (() => { const p = new Paint(), g = new T.Group(); p.cyl(PINK, 0, 0, 0, .052, .05, .15, {}, 18).cyl('#fff4ec', 0, .15, 0, .042, .046, .035, {}, 18).cyl('#d9688e', 0, .185, 0, .03, .034, .03, {}, 14); g.add(p.mesh(MAT.solid, true)); const s = new T.Mesh(new T.TorusGeometry(.036, .008, 10, 28).toNonIndexed(), new T.MeshLambertMaterial({ color: '#d9688e' })); s.position.y = .225; g.add(s); g.visible = false; scene.add(g); return g; })();
  let took = false, gave = false;
  const hear = k => { if (k === 'take') took = true; if (k === 'give') gave = true; }, quiet = () => { };
  const stage = () => { const Q = quests?.(); if (!Q || Q.stamped('music') || !Q.begun('music')) return null; const s = Q.state('music'); return s.st === 'new' ? null : s.ev || {}; };
  const grip = (p, side) => { const g = p?.mounts?.[side]; if (!g) return false; hand.set(...g.at); g.bone.updateWorldMatrix(true, false); g.bone.localToWorld(hand); bottle.position.set(hand.x, hand.y - .235, hand.z); return true; };
  /* ---------- 朵朵 waits beside her mother while the question is open ---------- */
  let duo = null, clock = 0; const card = { id: 'duo', i: 0, x: HOME[0], z: HOME[1], p: null, v: { name: '朵朵', g: 'c' } };
  const folk = name => name === '朵朵' ? card : null;
  const child = () => { const p = makePerson(KID); scene.add(p.root); return p; };
  /* ---------- the films ---------- */
  let cast = [], turn = 0, later = null, away1 = [], stood = null;
  const hide = (...L) => { for (const [id, i] of L) { const n = real(id, i); if (n) away1.push([n, 0]); } hush1(); };
  const hush1 = () => { for (const a of away1) { const r = a[0].p?.root; if (!r) continue; a[1] ||= r.scale.x; r.scale.setScalar(.001); } }; // also those who only wake up when the scene comes near
  const add = (o, x, z, yaw, more) => { const p = o === KID ? child() : makePerson(o), y = floor(x, z) + (more?.up || 0); p.root.position.set(x, y, z); p.root.rotation.y = yaw; if (o !== KID) scene.add(p.root); const c = { p, name: o.name, act: 'idle', sc: p.root.scale.y || 1, seed: cast.length, yaw, y0: yaw, ...more }; cast.push(c); return c; };
  const v = (id, i) => { const n = real(id, i); return { name: n.v.name, g: n.v.g }; }, who = n => cast.find(c => c.name === n), set = (n, o) => { const c = who(n); if (c) Object.assign(c, o); };
  const talk = n => { for (const c of cast) c.p.talk = c.name === n ? 1 : 0; };
  function clear() { for (const c of cast) { c.p.root.removeFromParent(); c.p.dispose?.(); } cast = []; }
  function part() { clear(); later?.(); later = null; for (const [n, s] of away1) if (s) n.p?.root.scale.setScalar(s); away1 = []; if (stood) { [pos.x, pos.y, pos.z] = stood; stood = null; } visible(true); }
  const EVE = [-89, 3.5]; // on the paving beside the pavilion, where they stand in the day
  function evening() { if (cast.length) return; later = morning(.6); hide(['s1u2', 0], ['s1u2', 1], ['s1u2', 2], ['s2u1', 1]); visible(false); const [x, z] = EVE; stood = [pos.x, pos.y, pos.z]; pos.x = x; pos.z = z - .2; pos.y = floor(x, z); /* the town lowers what stands between the camera and the player, so the player, unseen, waits here */ add(v('s2u1', 1), x - 1.05, z + .1, .75); add(v('s1u2', 2), x + .95, z, -.75); add(v('s1u2', 0), x - .1, z - .55, 0); add(KID, x + .35, z + .75, -.5); }
  function tuesday() { if (cast.length) return; later = morning(.07); for (const n of npcs) if (n.id === 's3u2') hide(['s3u2', n.i]); hide(['s2u1', 1], ['s1u2', 0]); visible(false); turn = 0;
    add(v('s3u2', 2), ...LEAD, 0, { act: 'qigong', lead: 1 }); const q = { act: 'qigong' }; add({ name: '美珍阿姨', g: 'f' }, -57, 59.4, PI, q); add({ name: '志明叔叔', g: 'm' }, -54.8, 59.4, PI, q); add(v('s2u1', 1), -57, 61, PI, q); add({ name: '何阿姨', g: 'f' }, -54.8, 61, PI, q); add({ name: '福安伯伯', g: 'om' }, -54.8, 62.6, PI, q);
    add(v('s1u2', 0), -62.4, 63.6, PI / 2, { go: .75 }); add(KID, -61.9, 64.15, PI / 2, { go: .75, skipping: 1 }); }
  /* ---------- 棋桌上的纸条 (tables): two games at the chess pavilion, and the next afternoon ---------- */
  const CH = [-76, 80], seat2 = k => { const a = .5 + k * PI; return [CH[0] + cos(a) * 1.25, CH[1] + sin(a) * 1.25 * .96, Math.atan2(-cos(a), -sin(a))]; }, OLD = (name, skin, topC) => ({ name, g: 'om', avatar: { skin, topC, outfit: 'polo', bottom: 'trousers', lowC: 13, hat: 'none', bag: 'none' } });
  const RING = [[-.5, -2.15], [.65, -2.1], [-1.75, 1.15], [-2.05, .45], [1.75, -1.2]].map(([x, z]) => [CH[0] + x, CH[1] + z, Math.atan2(-x, -z)]);
  function chess(day) { if (cast.length) return; later = morning(day); hide(['s4G21', 0], ['s4G21', 1], ['s4G21', 2], ...(day > .25 ? [['s1u4', 2]] : [])); visible(false); stood = [pos.x, pos.y, pos.z]; pos.x = CH[0]; pos.z = CH[1] + 2.9; pos.y = floor(pos.x, pos.z);
    [day > .25 ? v('s4G21', 0) : OLD('国华伯伯', 2, 0), day > .25 ? v('s1u4', 2) : OLD('阿海伯伯', 4, 7)].forEach((o, k) => { const [x, z, a] = seat2(k); add(o, x, z, a, { act: 'chess', seat: .66 }); }); }
  function crowd(L) { L.forEach((o, i) => { const [x, z, a] = RING[i]; add(o, x, z, a, { act: 'watch', up: .2 }); }); }
  const LOOK = [{ name: '看棋的叔叔', g: 'm' }, { name: '看棋的阿姨', g: 'f' }, { name: '看棋的哥哥', g: 'm' }, { name: '看棋的姐姐', g: 'f' }, { name: '看棋的伯伯', g: 'om' }];
  function film(F) { const L = F.shots, shot = (i, d, p, more) => ({ t: L[i][1], who: L[i][0], g: L[i][2], d, p, ...more, pre: () => { more?.pre?.(); talk(L[i][0]); } });
    if (F.id === 'watch' || F.id === 'next') { const y = floor(...CH), at = (dx, h, dz) => [CH[0] + dx, y + h, CH[1] + dz], tap = n => { for (let i = 0; i < n; i++) setTimeout(() => cast.length && knock?.(), 900 + i * 1500); };
      if (F.id === 'watch') return reel([
        shot(0, 6, [at(2.6, 1.95, 4.1), at(2.1, 1.75, 3.4), at(0, 1.05, 0)], { tall: 60, pre: () => { chess(.2); tap(3); } }),
        shot(1, 4.5, [at(3.1, 2.1, 4.5), at(2.8, 2, 4.2), at(0, 1.1, -.4)], { tall: 62, pre: () => { crowd(LOOK); tap(2); } }),
        shot(2, 3.5, [at(-.25, 1.75, 1.75), at(-.25, 1.7, 1.45), at(-.45, 1.3, -2.1)], { tall: 56, pre: () => set('看棋的叔叔', { act: 'point' }) }),
        shot(3, 3.5, [at(-.5, 1.75, 1.7), at(-.4, 1.7, 1.4), at(.65, 1.3, -2.1)], { tall: 54, pre: () => { set('看棋的叔叔', { act: 'talk' }); set('看棋的阿姨', { act: 'point' }); } }),
        shot(4, 5, [at(-1.05, 1.85, 2.75), at(-1, 1.75, 2.35), at(.1, .95, 0)], { tall: 58, pre: () => { set('看棋的阿姨', { act: 'talk' }); set('看棋的哥哥', { act: 'talk' }); } })
      ], F).then(part, part);
      return reel([
        shot(0, 5.5, [at(3.1, 2.1, 4.5), at(2.7, 1.95, 4), at(0, 1.1, -.3)], { tall: 62, pre: () => { chess(.3); crowd([v('s4G21', 1), v('s4G21', 2), LOOK[0], LOOK[1], LOOK[4]]); tap(2); } }),
        shot(1, 4, [at(-.3, 1.7, 1.5), at(-.3, 1.65, 1.15), at(-.48, 1.25, -2.1)], { tall: 54, pre: () => { set('伟伦', { act: 'point' }); setTimeout(() => set('伟伦', { hush: 1, act: 'idle' }), 1100); } }),
        shot(2, 5, [at(-1.5, 1.75, 2.5), at(-1.3, 1.65, 2.2), at(1, 1.05, .4)], { tall: 56 }),
        shot(3, 5.5, [at(2.7, 1.95, 4), at(3.2, 2.15, 4.7), at(0, 1.1, -.3)], { tall: 62, pre: () => set('伟伦', { act: 'watch', hush: 0 }) })
      ], F).then(part, part); }
    if (F.id === 'eve') { const [x, z] = EVE, y = floor(x, z), at = (dx, h, dz) => [x + dx, y + h, z + dz]; return reel([
      shot(0, 6, [at(.5, 1.75, 5.1), at(.3, 1.6, 4.5), at(0, .95, .1)], { tall: 58, pre: evening }),
      shot(1, 3.5, [at(-.5, 1.45, 2.9), at(-.4, 1.4, 2.7), at(.75, 1.02, 0)], { tall: 56, pre: () => set('秋云阿姨', { act: 'talk' }) }),
      shot(2, 5, [at(-.75, 1.5, 2.7), at(-.65, 1.45, 2.5), at(-.1, 1.02, -.5)], { tall: 56, pre: () => { set('秋云阿姨', { act: 'idle' }); set('林奶奶', { act: 'talk' }); } }),
      shot(3, 4, [at(-.7, 1.35, 3.1), at(-.6, 1.3, 2.9), at(.65, .85, .3)], { tall: 56, pre: () => { set('林奶奶', { act: 'idle' }); set('朵朵', { yaw: .9 }); } }),
      shot(4, 5, [at(-.2, 1.05, 3.2), at(-.1, 1, 2.9), at(.2, .72, .6)], { tall: 54, pre: () => set('朵朵', { yaw: -.9, act: 'clasp' }) }),
      shot(5, 6, [at(.1, 1.5, 4.2), at(.2, 1.65, 4.9), at(0, .95, .1)], { tall: 58, pre: () => set('朵朵', { yaw: .1 }) })
    ], F).then(part, part); }
    const y = floor(...LEAD); return reel([
      shot(0, 5, [[-59.7, y + 1.7, 59.2], [-59.4, y + 1.55, 59.5], [-56.6, y + .9, 61]], { tall: 60, pre: tuesday }),
      shot(1, 5.5, [[-57.4, y + 1.35, 67.2], [-56.9, y + 1.3, 67], [-59.4, y + .85, 63.2], [-57.6, y + .85, 63.2]], { tall: 60, pre: () => { set('林奶奶', { x: -61.2 }); set('朵朵', { x: -60.6 }); setTimeout(() => set('郑爷爷', { act: 'idle', yaw: -.35 }), 500); } }),
      shot(2, 5, [[-59.5, y + 1.45, 61.1], [-59.3, y + 1.4, 61], [-56.95, y + 1, 59.75]], { tall: 56, pre: () => { for (const c of cast) if (!c.go) c.act = 'idle'; set('美珍阿姨', { x: -55.4, z: 58.6 }); set('王奶奶', { x: -56.95, z: 59.7, yaw: 0 }); set('郑爷爷', { yaw: PI }); } }),
      shot(3, 3.5, [[-59.5, y + 1.45, 59.6], [-59.3, y + 1.4, 59.7], [-57, y + 1, 60.95]], { tall: 56 }),
      shot(4, 5, [[-60.1, y + 1.5, 60.4], [-60.7, y + 1.6, 60.4], [-57, y + .95, 60.35]], { tall: 58 })
    ], F).then(part, part); }
  function update(dt) { clock += dt; const ev = away() ? null : stage(), near = (p, r) => Math.hypot(pos.x - p[0], pos.z - p[1]) < r;
    if (!ev) took = gave = false;
    const want = !!ev && !cast.length && near(HOME, 60); if (want && !duo) duo = card.p = child(); if (!want && duo) { duo.root.removeFromParent(); duo.dispose?.(); duo = card.p = null; }
    if (duo) { const y = floor(HOME[0], HOME[1]); duo.root.position.set(HOME[0], y, HOME[1]); const d = Math.hypot(pos.x - HOME[0], pos.z - HOME[1]), a = d < 3.5 ? Math.atan2(pos.x - HOME[0], pos.z - HOME[1]) : HOME[2]; let k = (a - duo.root.rotation.y) % (2 * PI); if (k > PI) k -= 2 * PI; if (k < -PI) k += 2 * PI; duo.root.rotation.y += k * min(1, dt * 4); duo.level?.(d < 12 ? 0 : d < 28 ? 1 : 2); duo.update(dt, clock); strike({ p: duo, act: 'idle', sc: duo.root.scale.y || 1, seed: 2 }, clock, dt); }
    bottle.visible = !!ev && !cast.length && (ev.c || gave ? grip(duo, 'gripR') : ev.a && (took || getMode() === 'play') ? grip(me(), me().brolly > .03 ? 'gripL' : 'gripR') : near([-103.1, -10.1], 40) && grip(real('s2u1', 1)?.p, 'gripL'));
    if (!cast.length) return; hush1();
    for (const c of cast) { if (c.x != null) { c.p.root.position.x = c.x; c.x = null; } if (c.z != null) { c.p.root.position.z = c.z; c.z = null; } if (c.go) { c.p.pace = c.go; c.p.root.position.x += c.go * dt; c.p.root.position.y = floor(c.p.root.position.x, c.p.root.position.z); } c.p.update?.(dt, clock); if (!c.go) strike(c, clock * 1.6, dt); if (c.hush) c.p.reachHand?.(1, [.03, 1.13, .24], 1, .9); c.y0 += (c.yaw - c.y0) * min(1, dt * 3); c.p.root.rotation.y = c.y0; } }
  return { update, hear, quiet, film, folk, get on() { return cast.length > 0; } };
}
