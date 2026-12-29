// 郑爷爷去哪儿了？ (data/quests.json, music): the sound heard from the front and from the back, the speaker 云帆 carries to be mended, and the short film of Saturday morning.
import { T, Paint, MAT } from './core.js?v=12291316';
import { makePerson } from './people.js?v=12291316'; import { strike } from './life.js?v=12291316';
const { sin, cos, PI, min } = Math, LEAD = [-55.9, 57.1], RED = '#e2604d', DARK = '#3b3a40';
export function initDrill({ scene, npcs, pos, W, away, quests, muted, visible, reel, face, calm, morning }) {
  /* ---------- the sound: made here, so nothing has to load. near = beside 王奶奶, far = ten steps behind, good = after the repair ---------- */
  let AC = null, live = [];
  const quiet = keep => { for (const n of live) try { n.stop(); } catch { } live = []; if (!keep) try { speechSynthesis.cancel(); } catch { } };
  const call = (t, at, v) => setTimeout(() => { try { const V = speechSynthesis.getVoices().filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue/i.test(v.lang)), u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; if (V[0]) u.voice = V.find(x => /SG|CN/i.test(x.lang)) || V[0]; u.volume = v; u.rate = .95; speechSynthesis.speak(u); } catch { /* the words are on the page too */ } }, at);
  function hear(kind) { if (muted?.()) return; quiet(kind === 'good'); try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); const t0 = AC.currentTime + .05, D = 4.4, out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination);
      const hiss = { near: .035, far: .16, good: 0 }[kind], tune = { near: .3, far: .018, good: .2 }[kind];
      if (hiss) { const b = AC.createBuffer(1, AC.sampleRate * D, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .0009 ? 3 : 1); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = 2600; g.gain.value = hiss; s.connect(f); f.connect(g); g.connect(out); s.start(t0); live.push(s); }
      const note = (f, t, d, v, type = 'triangle') => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); live.push(o); };
      [392, 440, 523, 440, 392, 330, 392, 294].forEach((f, i) => { note(f, t0 + i * .5, .45, tune); note(i % 2 ? 196 : 131, t0 + i * .5, .2, tune * 1.1, 'sine'); });
      if (kind === 'far') for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const o = AC.createOscillator(), g = AC.createGain(), t = t0 + .3 + i * 1.4 + k * .16; o.frequency.setValueAtTime(2300, t); o.frequency.linearRampToValueAtTime(3100, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.linearRampToValueAtTime(0, t + .11); o.connect(g); g.connect(out); o.start(t); o.stop(t + .13); live.push(o); }
      if (kind === 'near') call('向左转！', 1500, 1); if (kind === 'far') { call('向', 1400, .2); call('转', 2500, .2); } } catch { /* the words say what is heard */ } }
  /* ---------- the speaker: beside 王奶奶, then in 云帆's right hand until it is mended and brought back ---------- */
  const box = (() => { const p = new Paint(), g = new T.Group(); p.box(RED, 0, 0, 0, .3, .36, .2, .05); for (const [y, r] of [[.12, .085], [.27, .05]]) p.cyl(DARK, 0, y, .1, r, r, .014, { r: [PI / 2, 0, 0] }, 20).cyl('#8b979b', 0, y, .108, r * .45, r * .45, .012, { r: [PI / 2, 0, 0] }, 14); p.box(DARK, 0, .42, 0, .2, .025, .035, .01); for (const s of [-1, 1]) p.box(DARK, s * .09, .35, 0, .022, .08, .03, .008); g.add(p.mesh(MAT.solid, true)); g.visible = false; scene.add(g); return g; })();
  const has = () => { const Q = quests?.(); if (!Q?.begun('music') || Q.stamped('music')) return ''; const s = Q.state('music'); return s.st === 'new' ? '' : s.st === 'act' ? 'home' : s.ev.p ? 'hand' : 'home'; };
  let cast = [], clock = 0, turn = 0, mic = null;
  function update(dt) { const h = away() ? '' : has(); box.visible = !!h && !cast.length; if (h === 'home') { box.position.set(-55.7, W.floorAt(-55.7, 57.5), 57.5); box.rotation.y = 0; } else if (h) { const a = face(); box.position.set(pos.x - cos(a) * .36, pos.y + .2, pos.z + sin(a) * .36); box.rotation.y = a + PI / 2; }
    if (!cast.length) return; for (const [r] of away1) r.scale.setScalar(.001); clock += dt; for (const c of cast) { c.p.update?.(dt, clock); strike(c, clock * 2, dt); if (c.lead && mic) { c.p.aR.rotation.set(-.95, 0, -.12); c.p.fR.rotation.set(-1.55, 0, 0); c.p.aL.rotation.set(.05, 0, .16); c.p.fL.rotation.set(-.25, 0, 0); } c.y0 += (c.yaw + turn * (c.wrong ? -1 : c.lead ? 0 : 1) - c.y0) * min(1, dt * 3); c.p.root.rotation.y = c.y0; } }
  /* ---------- 星期六早上 ---------- */
  let later = null, away1 = []; // the three who really stand here wait out of sight
  function gather() { if (cast.length) return; later = morning(); for (const n of npcs) if (n.id === 's3u2' && n.p) { away1.push([n.p.root, n.p.root.scale.x]); } visible(false);
    const add = (o, x, z, yaw, more) => { const p = makePerson(o), y = W.floorAt(x, z); p.root.position.set(x, y, z); p.root.rotation.y = yaw; scene.add(p.root); const c = { p, act: 'stretch', sc: p.root.scale.y || 1, seed: 0, yaw, y0: yaw, ...more }; cast.push(c); return c; };
    const v = (id, i) => { const n = npcs.find(n => n.id === id && n.i === i); return { name: n.v.name, g: n.v.g }; }, wang = add(v('s3u2', 2), ...LEAD, 0, { lead: 1 });
    add({ name: '美珍阿姨', g: 'f' }, -57, 59.4, PI); add({ name: '志明叔叔', g: 'm' }, -54.8, 59.4, PI); add(v('s2u1', 1), -57, 61, PI); add({ name: '何阿姨', g: 'f' }, -54.8, 61, PI); add(v('s3u2', 1), -57, 62.6, PI, { wrong: 1 }); add(v('s3u2', 0), -54.8, 62.6, PI);
    const p = new Paint(); p.cyl(DARK, 0, -.12, 0, .024, .03, .19, {}, 14).ball('#aab4b8', 0, .1, 0, [.052, .056, .052], {}, 2); mic = new T.Group(); mic.add(p.mesh(MAT.solid)); const m = Object.values(wang.p.mounts || {}).find(m => m.bone === wang.p.fR && m.at[1] < -.2); mic.position.set(...(m ? m.at : [0, -.24, .01])); mic.rotation.x = 2.7; wang.p.fR.add(mic); turn = 0; clock = 0; }
  function part() { for (const c of cast) { c.p.root.removeFromParent(); c.p.dispose?.(); } cast = []; mic = null; quiet(); later?.(); later = null; for (const [r, s] of away1) r.scale.setScalar(s); away1 = []; visible(true); }
  function film(F) { const y = W.floorAt(...LEAD), S = F.shots, shot = (i, d, p, more) => ({ t: S[i][1], who: S[i][0], g: S[i][2], d, p, ...more }); return reel([
      shot(0, 6, [[-49, y + 2.1, 57.6], [-49.9, y + 1.9, 57.8], [-56, y + .62, 58.5]], { tall: 56, pre: () => { gather(); hear('good'); } }),
      shot(1, 5, [[-59.1, y + 1.5, 59.7], [-58.9, y + 1.4, 60], [-56.2, y + .95, 62.4]], { tall: 60, pre: () => { turn = PI / 2; } }),
      shot(2, 5, [[-58.9, y + 1.35, 58.9], [-58.7, y + 1.3, 59.1], [-56.6, y + 1, 61.6]], { tall: 60 }),
      shot(3, 4.5, [[-55.6, y + 1.35, 59.2], [-55.75, y + 1.3, 59.4], [-56.8, y + .95, 61]], { tall: 60, pre: () => { turn = 0; } }),
      shot(4, 5.5, [[-55.5, y + 1.75, 58.9], [-55.7, y + 1.6, 59.2], [-56.7, y + .85, 61.4]], { tall: 60 })
    ], F).then(part, part); }
  return { update, hear, quiet, film, get on() { return cast.length > 0; } };
}
