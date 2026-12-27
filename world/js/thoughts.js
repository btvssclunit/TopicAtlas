// 云帆 sometimes thinks aloud in a soft cloud above the head: a thing noticed, a question, two clues that belong together.
// Never during a talk, at most one a minute, short and skippable; a tap opens 任务本. The words come from data/quests.json (js/quests.js: thought()).
// 任务探索: the thought is a question with three choices: 我想知道 / 等一下 / 换一个问题. It comes once, only right beside its place, never blocks walking, and goes away by itself.
// One other person nearby may show a small picture thought, without words.
import { T, bendAt } from './core.js?v=12280013';
export function initThoughts({ scene, cam, pos, npcs, W, say, hush, sounding, key, quests, getMode, busy = () => false, calm }) {
  const el = document.createElement('div'); el.id = 'think'; el.hidden = true; el.innerHTML = '<button type="button" class="tb" aria-label="打开任务本"><span></span></button><div class="tm" hidden><button type="button" data-m="go">我想知道</button><button type="button" data-m="wait">等一下</button><button type="button" data-m="other">换一个问题</button></div><button type="button" class="tx" aria-label="关闭">×</button><i></i><i></i>'; document.body.append(el); el.addEventListener('pointerdown', e => e.stopPropagation());
  const v = new T.Vector3(); let cur = null, left = 0, rest = 12, look = 0, spoke = 0, ask = 25; const GAP = 60, LATER = 240, tm = el.querySelector('.tm');
  const shut = quiet => { if (!cur) return; if (cur.go) ask = Math.max(ask, LATER); cur = null; el.hidden = true; rest = GAP; if (!quiet && spoke) hush(); spoke = 0; };
  el.querySelector('.tb').onclick = () => { if (cur?.go) return void say(cur.t, 'c', key(cur.t), 1); const o = cur?.open; shut(); o?.(); }; el.querySelector('.tx').onclick = () => shut();
  tm.onclick = e => { const k = e.target.closest('button')?.dataset.m, c = cur; if (!k || !c) return; if (k === 'go') { shut(); ask = 20; return c.go(); } shut(); if (k === 'other') { c.other(); ask = .3; rest = Math.max(rest, 20); } };
  // a question to choose from; also called from outside, e.g. when a tap at home is turned on: thoughts.offer('water')
  const offer = id => { const m = !cur && quests.mission(id); if (!m) return false; show(m); left = 45; tm.querySelector('[data-m="other"]').hidden = !!m.one || !!id; return true; };
  function show(t) { cur = t; t.seen(); el.classList.toggle('ms', !!t.go); tm.hidden = !t.go; el.querySelector('.tb').setAttribute('aria-label', t.go ? '听问题' : '打开任务本'); el.querySelector('span').textContent = t.t; el.hidden = false; left = 3.2 + t.t.length * .2; spoke = 1; say(t.t, 'c', key(t.t), 1); }
  /* a picture thought: one sprite, one picture at a time */
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, fog: false, transparent: true, depthWrite: false })); sp.visible = false; scene.add(sp); let who = null, dt0 = 0, wait = 6;
  function dream(n, k) { const im = new Image(); im.onload = () => { const g = cv.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#fffaf0'; for (const [x, y, r] of [[40, 46, 28], [70, 36, 30], [92, 56, 26], [66, 66, 32], [36, 66, 22], [40, 104, 9], [28, 119, 5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.drawImage(im, 36, 22, 60, 60); tex.needsUpdate = true; who = n; dt0 = 5; }; im.src = `art/st-${k}.webp`; wait = 25; }
  function update(dt, time) { const play = getMode() === 'play' && !busy(); if (quests.active) ask = Math.max(ask, 90); // a quiet stretch after every finished question
    if (cur) { if (!play || (left -= dt) < 0 && !sounding()) shut(getMode() === 'talk'); else { v.set(pos.x, pos.y + 1.95, pos.z).project(cam); const w = el.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, (v.x * .5 + .5) * innerWidth - w / 2)), y = Math.max(76, (-v.y * .5 + .5) * innerHeight - el.offsetHeight - 14); el.style.transform = `translate(${x | 0}px,${y | 0}px)`; } }
    else if (play && (ask -= dt) < 0 && !sounding()) { if (!offer()) ask = 1.5; }
    else if (play && (rest -= dt) < 0 && (look -= dt) < 0) { look = .5; const t = !sounding() && quests.thought(); if (t) show(t); }
    if (who) { dt0 -= dt; const n = who, d = Math.hypot(n.x - pos.x, n.z - pos.z); sp.visible = play && dt0 > 0 && d < 16 && d > 3.2 && !!n.p?.root.visible; if (sp.visible) { sp.scale.setScalar(.8); sp.position.set(n.x + .62, W.floorAt(n.x, n.z) + (n.v.g === 'c' ? 1.75 : 2.15) + (calm ? 0 : Math.sin(time * 1.6) * .04) - bendAt(n.x, n.z), n.z); } if (dt0 < 0) { who = null; sp.visible = false; } }
    else if (play && (wait -= dt) < 0) { wait = 4; const n = npcs.filter(n => n.p?.root.visible && !n.home && quests.dream(n.v.name) && Math.hypot(n.x - pos.x, n.z - pos.z) < 13 && Math.hypot(n.x - pos.x, n.z - pos.z) > 4)[0]; if (n) dream(n, quests.dream(n.v.name)); } }
  return { update, offer, get on() { return cur; }, shut, _: { sp, now: () => { rest = look = -1; }, ask: () => { ask = -1; } } };
}
