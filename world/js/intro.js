// first visit: a moving picture lesson in the real world. A drawn hand shows each move while 云帆 or the view follows it, then the player tries.
// One finger walks; two fingers turn and zoom. With a mouse: keys, dragging, the wheel. Any real touch ends the showing and starts the trying.
export function initIntro(c) { // c: touch, calm, S, save, sfx, voice, getMode, walk(x,y)|walk(null), turn(d), zoom(k), state() -> [x,z,yaw,dist], pad(), onEnd
  const el = document.createElement('div'); el.id = 'learn'; el.hidden = true; el.innerHTML = '<i class="in-h a"></i><i class="in-h b"></i><div class="in-keys"><b data-k="ArrowUp">↑</b><b data-k="ArrowLeft">←</b><b data-k="ArrowDown">↓</b><b data-k="ArrowRight">→</b></div><div class="in-card" role="status"><p class="in-now"></p><p class="in-t"></p><div class="in-steps"><i></i><i></i><i></i></div></div><button type="button" class="in-skip">跳过</button>'; document.body.append(el);
  const [A, B] = el.querySelectorAll('.in-h'), now = el.querySelector('.in-now'), text = el.querySelector('.in-t'), marks = [...el.querySelectorAll('.in-steps i')], keys = el.querySelector('.in-keys');
  const STEPS = () => c.touch ? [c.pad() ? '用一根手指，推一推下面的箭头。' : '用一根手指按住地面，云帆就跟着走。', '用两根手指一起滑动，看看四周。', '两根手指张开，看近一点。合起来，看远一点。'] : ['按上、下、左、右键走路。', '按住鼠标拖一拖，看看四周。', '滚动滑轮，看近一点，看远一点。'];
  let early = false, smooth = 0, began = 0, seen = 0, on = false, at = 0, phase = '', t = 0, last = 0, raf = 0, from = null, done = null, base = null, ox = 0, oz = 1;
  const put = (e, x, y, show = 1) => { e.style.opacity = show; e.style.transform = `translate(${x}px,${y}px)`; };
  const wave = q => Math.sin(q * Math.PI * 2);
  // where the hands are, q = 0..1 through the showing
  function hands(q) { const w = innerWidth, h = innerHeight, m = Math.min(w, 700), cx = w / 2, cy = h * .56;
    if (at === 0) { if (!c.touch) return [null, null]; if (c.pad()) { const r = document.querySelector('#stick').getBoundingClientRect(); return [[r.left + r.width / 2 + wave(q) * 34, r.top + r.height / 2 - 20], null]; } return [[cx + wave(q) * m * .27, h * .6 + Math.cos(q * Math.PI * 2) * h * .07], null]; }
    if (at === 1) { const d = wave(q) * m * .17; return c.touch ? [[cx - 62 + d, cy], [cx + 62 + d, cy]] : [[cx + d * 1.3, cy], null]; }
    if (!c.touch) { const r = document.querySelector(q < .5 ? '#zin' : '#zout')?.getBoundingClientRect(); return [r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null, null]; }
    const d = 74 + wave(q) * 48; return [[cx - d, cy + d * .5], [cx + d, cy - d * .5]]; }
  function step(n) { at = n; if (n > 2) return finish(); phase = 'show'; t = 0; ox = 0; oz = 1; base = c.state(); el.dataset.step = n; el.dataset.phase = 'show'; now.textContent = '先看一看'; text.textContent = STEPS()[n]; marks.forEach((m, i) => m.className = i < n ? 'ok' : i === n ? 'on' : ''); c.voice(STEPS()[n]); }
  function tryIt() { c.walk(null); phase = 'try'; t = 0; from = c.state(); el.dataset.phase = 'try'; now.textContent = '轮到你了！'; keys.querySelectorAll('b').forEach(b => b.classList.remove('on')); }
  const did = () => { const s = c.state(); return at === 0 ? Math.hypot(s[0] - from[0], s[1] - from[1]) > 2.5 : at === 1 ? Math.abs(Math.atan2(Math.sin(s[2] - from[2]), Math.cos(s[2] - from[2]))) > .35 : Math.abs(Math.log(s[3] / from[3])) > .14; };
  function frame(ms) { if (!on) return; raf = requestAnimationFrame(frame); if (early) { if (c.getMode() === 'play' && c.ready()) { seen ||= ms; if (ms - last < 220) smooth++; } if (smooth > 8 && ms - seen > 700 || seen && ms - seen > 3500 || ms - began > 20000) { early = false; el.classList.remove('early'); step(0); } last = ms; return; } // the world must be on the screen and moving first
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; const free = c.getMode() === 'play'; el.classList.toggle('wait', !free); if (!free) { if (phase === 'show') c.walk(null); return; } t += dt; const LONG = at === 0 ? 4.4 : 4;
    if (phase === 'show') { const q = Math.min(1, t / LONG), [a, b] = hands(q); a ? put(A, ...a) : put(A, 0, 0, 0); b ? put(B, ...b) : put(B, 0, 0, 0);
      if (at === 0) { if (c.touch && !c.pad()) c.walk(...a); else { c.walk(innerWidth / 2 + wave(q) * 170, innerHeight * .42); const k = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp'][Math.min(3, q * 4 | 0)]; keys.querySelectorAll('b').forEach(e => e.classList.toggle('on', e.dataset.k === k)); } }
      if (at === 1 && !c.calm) { const w = wave(q) * .75; c.turn(w - ox); ox = w; } if (at === 2 && !c.calm) { const z = Math.exp(-wave(q) * .42); c.zoom(z / oz); oz = z; }
      if (t > LONG) tryIt(); return; }
    if (phase === 'try') { if (did()) { phase = 'good'; t = 0; c.sfx.get?.(); el.dataset.phase = 'good'; now.textContent = '做到了！'; marks[at].className = 'ok'; put(A, 0, 0, 0); put(B, 0, 0, 0); return; }
      const idle = t > 5, q = (t % 3.2) / 3.2, [a, b] = idle ? hands(q) : [null, null]; a ? put(A, ...a, .85) : put(A, 0, 0, 0); b ? put(B, ...b, .85) : put(B, 0, 0, 0); return; } // stuck: the hand shows it again, softly
    if (phase === 'good' && t > 1.1) step(at + 1); }
  function touched(e) { if (!on || early || e.target.closest?.('#learn')) return; if (phase === 'show') { if (e.type === 'keydown' && !/^(Key[WASDZC]|Arrow)/.test(e.code)) return; tryIt(); } }
  function finish() { if (!on) return; on = false; cancelAnimationFrame(raf); c.walk(null); el.hidden = true; document.body.classList.remove('introing'); for (const k of ['pointerdown', 'keydown', 'wheel']) removeEventListener(k, touched, true); c.S.intro = 1; c.save(); c.onEnd?.(); const f = done; done = null; f?.(); }
  el.querySelector('.in-skip').onclick = () => { c.sfx.tap?.(); c.voice(''); finish(); };
  function start(f) { if (on) return; done = f; on = true; last = performance.now(); el.hidden = false; document.body.classList.add('introing'); for (const k of ['pointerdown', 'keydown', 'wheel']) addEventListener(k, touched, { capture: true, passive: true }); early = true; smooth = seen = 0; began = last; el.classList.add('early'); raf = requestAnimationFrame(frame); }
  return { start, finish, get active() { return on; }, get at() { return [at, phase]; } };
}
