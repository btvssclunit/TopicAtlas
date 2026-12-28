// first visit: a moving picture lesson in the real world. A drawn hand shows each move while 云帆 or the view follows it, then the player tries.
// One finger walks; two fingers turn and zoom. With a mouse: keys, dragging, the wheel. Any real touch ends the showing and starts the trying.
export function initIntro(c) { // c: touch, calm, S, save, sfx, voice, getMode, walk(x,y)|walk(null), turn(d), zoom(k), state() -> [x,z,yaw,dist], pad(), onEnd
  const el = document.createElement('div'); el.id = 'learn'; el.hidden = true; el.innerHTML = '<svg class="in-ar" aria-hidden="true"><g></g></svg><i class="in-h a"></i><i class="in-g swipe"></i><i class="in-g pinch"></i><div class="in-keys"><b data-k="ArrowUp">↑</b><b data-k="ArrowLeft">←</b><b data-k="ArrowDown">↓</b><b data-k="ArrowRight">→</b></div><div class="in-card" role="status"><p class="in-now"></p><p class="in-t"></p><div class="in-steps"><i></i><i></i><i></i></div></div><button type="button" class="in-skip">跳过</button>'; document.body.append(el);
  const A = el.querySelector('.in-h'), [SW, PI2] = el.querySelectorAll('.in-g'), art = el.querySelector('.in-ar g'), now = el.querySelector('.in-now'), text = el.querySelector('.in-t'), marks = [...el.querySelectorAll('.in-steps i')], keys = el.querySelector('.in-keys');
  const STEPS = () => c.touch ? [c.pad() ? '用一根手指，推一推下面的箭头。' : '用一根手指按住地面，云帆就跟着走。', '用两根手指一起滑动，看看四周。', '两根手指张开，看近一点。合起来，看远一点。'] : ['按上、下、左、右键走路。', '按住鼠标拖一拖，看看四周。', '滚动滑轮，看近一点，看远一点。'];
  let early = false, smooth = 0, began = 0, seen = 0, on = false, at = 0, phase = '', t = 0, last = 0, raf = 0, from = null, done = null, base = null, ox = 0, oz = 1;
  const put = (e, x, y, show = 1) => { e.style.opacity = show; e.style.transform = `translate(${x}px,${y}px)`; };
  const wave = q => Math.sin(q * Math.PI * 2);
  /* the hand acts out the real move; dots show where it touches; arrows show which way the fingers go */
  const line = (x, y, dx, dy, o = 1) => { const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, X = x + dx, Y = y + dy, d = `M${x} ${y}L${X} ${Y}M${X - ux * 17 - uy * 15} ${Y - uy * 17 + ux * 15}L${X} ${Y}L${X - ux * 17 + uy * 15} ${Y - uy * 17 - ux * 15}`; return `<g opacity="${o.toFixed(2)}"><path class="o" d="${d}"/><path d="${d}"/></g>`; };
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="17"/>`;
  function clear() { put(A, 0, 0, 0); for (const e of [SW, PI2]) e.style.opacity = 0; art.innerHTML = ''; }
  function hands(q, o = 1) { const w = innerWidth, h = innerHeight, m = Math.min(w, 700), cx = w / 2, cy = h * (h < 480 ? .34 : .47), k = w <= 600 || h < 480 ? .5 : .64, v = Math.cos(q * Math.PI * 2), s1 = wave(q); clear();
    const pose = (e, x, y, a) => { e.style.width = e.w * k + 'px'; e.style.height = e.h * k + 'px'; put(e, x, y, a * o); };
    if (at === 0) { if (!c.touch) return null; if (c.pad()) { const r = document.querySelector('#stick').getBoundingClientRect(), x = r.left + r.width / 2 + s1 * 34, y = r.top + r.height / 2 - 20; put(A, x, y, o); art.innerHTML = dot(x, y) + (Math.abs(v) > .3 ? line(x + Math.sign(v) * 34, y, Math.sign(v) * 52, 0, o * Math.min(1, Math.abs(v) * 1.6)) : ''); return [x, y]; }
      const x = cx + s1 * m * .2, y = h * .36, fx = cx, fy = h * .5, dx = x - fx, dy = y - fy, l = Math.hypot(dx, dy) || 1; put(A, x, y, o); art.innerHTML = line(fx + dx / l * 24, fy + dy / l * 24, dx / l * Math.max(20, l - 60), dy / l * Math.max(20, l - 60), o) + dot(x, y); return [x, y]; }
    if (at === 1) { const x = cx + s1 * m * .17, R = m * .17 + 46, y = cy - 36 * k - 34, L = v < 0; if (c.touch) { pose(SW, x - 69 * k, cy - 22 * k, 1); } else put(A, x, cy);
      art.innerHTML = (c.touch ? dot(x - 24 * k, cy + 2) + dot(x + 24 * k, cy) : dot(x, cy)) + line(cx - 26, y, -R, 0, o * (L ? 1 : .32)) + line(cx + 26, y, R, 0, o * (L ? .32 : 1)); return null; }
    if (!c.touch) { const b = document.querySelector(q < .5 ? '#zin' : '#zout')?.getBoundingClientRect(); if (b?.width) put(A, b.left + b.width / 2, b.top + b.height / 2, o); return null; }
    const g = Math.max(0, Math.min(3, (1 + s1) * 1.5)), n = Math.round(g), k2 = k * 1.25, x0 = cx - 100 * k2, y0 = cy - 70 * k2; pose(PI2, x0, y0, 1); PI2.style.backgroundPosition = `${n / 3 * 100}% 0`; // four drawn frames: closed to wide open
    const T4 = [[56, 52, 46, 68], [50, 52, 36, 84], [64, 28, 26, 94], [64, 22, 12, 100]], [a1, b1, a2, b2] = T4[n], ix = x0 + a1 * k2, iy = y0 + b1 * k2, tx = x0 + a2 * k2, ty = y0 + b2 * k2, U = 26, E = 58, a = Math.min(1, Math.abs(v) * 1.8) * o;
    art.innerHTML = dot(ix, iy) + dot(tx, ty) + (v > 0 ? line(ix + .62 * U, iy - .79 * U, .62 * E, -.79 * E, a) + line(tx - .62 * U, ty + .79 * U, -.62 * E, .79 * E, a) : line(ix + .62 * (U + E), iy - .79 * (U + E), -.62 * E, .79 * E, a) + line(tx - .62 * (U + E), ty + .79 * (U + E), .62 * E, -.79 * E, a)); return null; }
  Object.assign(SW, { w: 220, h: 320 }); Object.assign(PI2, { w: 275, h: 302 });
  function step(n) { at = n; if (n > 2) return finish(); phase = 'show'; t = 0; ox = 0; oz = 1; base = c.state(); el.dataset.step = n; el.dataset.phase = 'show'; now.textContent = '先看一看'; text.textContent = STEPS()[n]; marks.forEach((m, i) => m.className = i < n ? 'ok' : i === n ? 'on' : ''); c.voice(STEPS()[n]); }
  function tryIt() { c.walk(null); phase = 'try'; t = 0; from = c.state(); el.dataset.phase = 'try'; now.textContent = '轮到你了！'; keys.querySelectorAll('b').forEach(b => b.classList.remove('on')); }
  const did = () => { const s = c.state(); return at === 0 ? Math.hypot(s[0] - from[0], s[1] - from[1]) > 2.5 : at === 1 ? Math.abs(Math.atan2(Math.sin(s[2] - from[2]), Math.cos(s[2] - from[2]))) > .35 : Math.abs(Math.log(s[3] / from[3])) > .14; };
  function frame(ms) { if (!on) return; raf = requestAnimationFrame(frame); if (early) { if (c.getMode() === 'play' && c.ready()) { seen ||= ms; if (ms - last < 220) smooth++; } if (smooth > 8 && ms - seen > 700 || seen && ms - seen > 3500 || ms - began > 20000) { early = false; el.classList.remove('early'); step(0); } last = ms; return; } // the world must be on the screen and moving first
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; const free = c.getMode() === 'play'; el.classList.toggle('wait', !free); if (!free) { if (phase === 'show') c.walk(null); return; } t += dt; const LONG = at === 0 ? 3.4 : 4;
    if (phase === 'show') { const q = Math.min(1, t / LONG), a = hands(q);
      if (at === 0) { if (c.touch && !c.pad() && a) c.walk(...a); else { c.walk(innerWidth / 2 + wave(q) * 170, innerHeight * .42); const k = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp'][Math.min(3, q * 4 | 0)]; keys.querySelectorAll('b').forEach(e => e.classList.toggle('on', e.dataset.k === k)); } }
      if (at === 1 && !c.calm) { const w = wave(q) * .75; c.turn(w - ox); ox = w; } if (at === 2 && !c.calm) { const z = Math.exp(-wave(q) * .42); c.zoom(z / oz); oz = z; }
      if (t > LONG) tryIt(); return; }
    if (phase === 'try') { if (did()) { phase = 'good'; t = 0; c.sfx.get?.(); el.dataset.phase = 'good'; now.textContent = '做到了！'; marks[at].className = 'ok'; clear(); return; }
      if (t > 2) hands(((t - 2) % 3.4) / 3.4, .85 * Math.min(1, (t - 2) * 2)); else clear(); return; } // the hand keeps showing it, softly, until the player has done it
    if (phase === 'good' && t > 1.1) step(at + 1); }
  function touched(e) { if (!on || early || e.target.closest?.('#learn')) return; if (phase === 'show') { if (e.type === 'keydown' && !/^(Key[WASDZC]|Arrow)/.test(e.code)) return; tryIt(); } }
  function finish() { if (!on) return; on = false; cancelAnimationFrame(raf); c.walk(null); el.hidden = true; document.body.classList.remove('introing'); for (const k of ['pointerdown', 'keydown', 'wheel']) removeEventListener(k, touched, true); c.S.intro = 1; c.save(); c.onEnd?.(); const f = done; done = null; f?.(); }
  el.querySelector('.in-skip').onclick = () => { c.sfx.tap?.(); c.voice(''); finish(); };
  function start(f) { if (on) return; done = f; on = true; last = performance.now(); el.hidden = false; document.body.classList.add('introing'); for (const k of ['pointerdown', 'keydown', 'wheel']) addEventListener(k, touched, { capture: true, passive: true }); early = true; smooth = seen = 0; began = last; el.classList.add('early'); raf = requestAnimationFrame(frame); }
  return { start, finish, get active() { return on; }, get at() { return [at, phase]; } };
}
