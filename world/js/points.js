// 金币: points earned by learning, kept on this device only. Nothing here depends on luck, waiting, streaks or other students.
// Every amount is stored under a key that names the task, so the same task can never pay twice. The balance is always
// worked out again (all earned minus all exchanged), so a damaged number cannot take anything away.
// initPoints(ctx) always returns the same object; calling it again only adds to ctx. See docs/points_integration.md.
const KEY = 'topicatlas3d.points.v1', NAME = '金币', isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
export const WORTH = { // reason: [amount, words shown to the student]
  heard: [5, '听完三种看法'], word: [1, '收集词语'], cloze: [1, '填对了'], clozeTry: [1, '填对了'], topic: [5, '得到印章'], l: [8, '听一听'], s: [12, '说一说'], r: [8, '读一读'], w: [12, '写一写'], brief: [4, '试了一试'],
  again: [2, '隔天再用学过的词语'], redo: [2, '隔天再练一次'], scroll: [2, '读到一句话'], moling: [1, '找到墨灵'], plant: [3, '认识植物'], place: [10, '找到答案'], learn: [5, '写下学到的'], quiz: [2, '一次就答对'], placeWord: [1, '收集词语'], early: [3, '以前的选词填空'], goal: [15, '探索成就'], mend: [0, '修好记录'] };
// 30 Dec 2026: taking part, collecting and first-try luck no longer pay (see the research brief, 20261230). What was paid before stays.
const OFF = new Set(['heard', 'word', 'l', 's', 'r', 'brief', 'redo', 'scroll', 'moling', 'plant', 'placeWord', 'goal', 'quiz', 'early']);
const SKILL = ['l', 's', 'r', 'w'], MAX_AGAIN = 3, SPEAK_MS = 15000, GOAL = { G1: 40, G2: 80, G3: 120, HCL: 160 }, ITEM = /^(?!hat:)\w+:[\w-]+$/; // no headgear in this game: anything exchanged for it comes back as points
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, num = (v, hi) => Number.isFinite(v) && v >= 0 && v <= hi, bad = k => k === '__proto__' || k === 'constructor' || k === 'prototype';

let one = null;
export function initPoints(c = {}) { if (one) one.bind(c); else one = make(c); return one; }

function make(ctx) {
  const subs = new Set(), gone = new Set(); let D = load(), box = null, shown = 0, raf = 0, sayT = 0, first = !D.start;
  function load() { // keep every part that still makes sense; owned items also have a second copy inside the main save (S.mobao)
    const o = read(KEY), d = { v: 1, start: 0, paid: {}, own: {}, last: {}, seen: null, log: [] };
    if (isObj(o)) { d.start = o.start ? 1 : 0; if (isObj(o.paid)) for (const k in o.paid) { const q = o.paid[k]; if (!bad(k) && Array.isArray(q) && num(q[0], 5000)) d.paid[k] = [Math.round(q[0]), num(q[1], 1e6) ? q[1] : 0]; }
      if (isObj(o.last)) for (const k in o.last) if (!bad(k) && typeof o.last[k] === 'string') d.last[k] = o.last[k]; if (Array.isArray(o.seen)) d.seen = o.seen.filter(k => typeof k === 'string'); if (Array.isArray(o.log)) d.log = o.log.filter(e => isObj(e) && typeof e.t === 'string' && Number.isFinite(e.n) && num(e.d, 1e6)).slice(-60); }
    if (isObj(o)) copy(o.own, d.own); copy(ctx.S?.mobao?.own, d.own); return d; }
  function copy(q, to) { let n = 0; if (isObj(q)) for (const k in q) if (!bad(k) && ITEM.test(k) && !(k in to) && !gone.has(k)) { to[k] = num(q[k], 1000) ? Math.round(q[k]) : 0; n++; } return n; }
  let note = 0, owe = !D.start && num(ctx.S?.mobao?.earned, 1e5) ? ctx.S.mobao.earned : 0; const mirror = () => ({ own: { ...D.own }, earned: sum() });
  const sum = () => { let n = 0; for (const k in D.paid) n += D.paid[k][0]; return n; }, cost = () => { let n = 0; for (const k in D.own) n += D.own[k]; return n; }, balance = () => Math.max(0, sum() - cost());
  function keep(main) { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { } if (ctx.S) { ctx.S.mobao = mirror(); if (main) try { ctx.save?.(); } catch { } } }
  const tell = () => { for (const f of subs) try { f(balance()); } catch { } };
  /* ---------- earning ---------- */
  // puts an amount under a key; a second, larger amount for the same key only adds the difference
  function put(reason, key, amount, day = today()) { if (OFF.has(reason)) return 0; const [n0, label] = WORTH[reason], n = Math.round(amount ?? n0), had = D.paid[key]?.[0] || 0; if (bad(key) || !(n > had)) return 0; D.paid[key] = [n, D.paid[key]?.[1] || day]; const got = n - had, l = D.log.find(e => e.t === label && e.d === day); if (l) l.n += got; else D.log.push({ t: label, n: got, d: day }); if (D.log.length > 60) D.log.shift(); return got; }
  function add(reason, key, amount) { if (!key || !WORTH[reason] || (amount != null && !num(amount, 100))) return 0; const n = put(reason, String(key), amount); if (n) { keep(); show(n, WORTH[reason][1]); tell(); } return n; }
  const stream = () => ctx.S?.stream || 'G3', times = head => Object.keys(D.paid).filter(k => k.startsWith(head)).length, hanzi = t => [...String(t || '')].filter(c => /[\u4e00-\u9fff]/.test(c));
  // enough different characters for the length asked; typing one character over and over is not writing
  const rich = t => { const h = hanzi(t), g = GOAL[stream()] || 80; return h.length >= g && new Set(h).size >= g * .3; };
  function reuse(words) { let n = 0; const day = today(); for (const w of words) { const a = D.paid['w:' + w]; if (!a || a[1] >= day || D.paid[`ag:${w}:${day}`] || times(`ag:${w}:`) >= MAX_AGAIN || Object.keys(D.paid).filter(k => k.startsWith('ag:') && k.endsWith(':' + day)).length >= 5) continue; n += put('again', `ag:${w}:${day}`); } return n; }
  const inAny = (id, k, not) => Object.keys(D.paid).some(q => q !== not && q.startsWith('sk:') && q.endsWith(`:${id}:${k}`));
  // one of 听说读写 finished. ms: how long the speaking page was open. Returns what was earned.
  function task(id, k, ms = 1e9) {
    if (!SKILL.includes(k)) return 0; const S = ctx.S || {}, day = today(), key = `sk:${stream()}:${id}:${k}`, text = k === 'w' ? String(S.writing?.[id] || '') : '', full = k === 's' ? ms >= SPEAK_MS : k === 'w' ? rich(text) : true, half = inAny(id, k, key) ? 2 : 1, was = D.paid[key]; let why = WORTH[k][1]; // the same task in a second course earns half
    let n = put(full ? k : 'brief', key, (full ? WORTH[k][0] : WORTH.brief[0]) / half);
    if (!n && full && was && was[1] < day && times(`re:${id}:${k}:`) < MAX_AGAIN) { n = put('redo', `re:${id}:${k}:${day}`); why = WORTH.redo[1]; }
    if (full && k === 'w') { const old = D.last[id] || '', all = [...new Set(Object.values(isObj(S.words) ? S.words : {}).flat().filter(w => typeof w === 'string' && w))], q = reuse(all.filter(w => text.includes(w) && !old.includes(w))); if (q) why = n ? why + '，' + WORTH.again[1] : WORTH.again[1]; n += q; D.last[id] = text.slice(0, 1200); }
    keep(); if (n) { show(n, why); tell(); } if (!full && (D.paid[key]?.[0] || 0) < WORTH[k][0] / half) say(k === 'w' ? '再写丰富一点' : '再说长一点', '用上不同的词语，金币会更多。', 4200); return n; }
  function cloze(word, right) { let n = put(right ? 'cloze' : 'clozeTry', 'cz:' + word); if (right) n += reuse([word]); if (n) { keep(); show(n, WORTH[right ? 'cloze' : 'clozeTry'][1]); tell(); } return n; }
  const plant = id => add('plant', 'fl:' + id);
  // everything the game already remembers: earlier progress, and rooms, cities and islands that save { stamps, words } in topicatlas3d.<name>.v1
  function sync() {
    const S = ctx.S; if (!S) return 0; let n = 0, why = ''; const was = first, day = was ? today() - 1 : today(), g = (r, k, a) => { const q = put(r, k, a, day); if (q) { n += q; why ||= WORTH[r][1]; } }, idx = i => Number.isInteger(i) && i >= 0 && i < 200, each = (o, f) => { if (isObj(o)) for (const id of Object.keys(o).slice(0, 80)) f(id, o[id]); };
    each(S.heard, (id, v) => Array.isArray(v) && new Set(v).size >= 3 && g('heard', 'h:' + id)); each(S.words, (id, v) => { if (Array.isArray(v)) for (const w of v) if (typeof w === 'string' && w) g('word', 'w:' + w); });
    each(S.done, (id, v) => { if (v) { g('topic', 'd:' + id); if (was) g('early', 'ez:' + id); } }); each(S.skills, (id, v) => { if (isObj(v)) for (const k of SKILL) if (v[k] && !inAny(id, k)) g(k, `sk:${stream()}:${id}:${k}`); });
    if (Array.isArray(S.scrolls)) for (const i of S.scrolls) if (idx(i)) g('scroll', 'sc:' + i); const sp = read('topicatlas3d.moling.v1'); if (Array.isArray(sp)) for (const i of sp) if (idx(i)) g('moling', 'mo:' + i);
    try { for (let i = 0; i < localStorage.length; i++) { const m = /^topicatlas3d\.([\w-]+)\.v\d+$/.exec(localStorage.key(i) || ''); if (!m || m[1] === 'points' || m[1] === 'moling') continue; const o = read(m[0]); if (!isObj(o)) continue;
      each(o.stamps, (id, v) => v && g('place', `pl:${m[1]}:${id}`)); each(o.words, (id, v) => { if (Array.isArray(v)) for (const w of v.slice(0, 12)) g('placeWord', `pw:${m[1]}:${id}:${w}`); });
      for (const id of (Array.isArray(o.plants) ? o.plants : isObj(o.plants) ? Object.keys(o.plants).filter(k => o.plants[k]) : []).slice(0, 80)) g('plant', 'fl:' + id); } } catch { }
    D.start = 1; first = false; const least = Math.max(cost(), owe), lost = least - sum(); owe = 0; if (lost > 0) n += put('mend', 'mend', (D.paid.mend?.[0] || 0) + lost); // after damage: items stay, the total is put back, and new points still count
    if (n || was) { keep(); if (n && was) { paint(); if (lost <= 0) note = n; } else if (n) show(n, why); if (n) tell(); } if (note && ctx.toast && box?.offsetParent) { say('以前学过的，也算进来了', `得到 ${note} ${NAME}，打开衣柜看看吧。`, 5200); note = 0; } return n; }
  /* ---------- exchanging ---------- */
  const owned = id => id in D.own;
  function spend(item) { const k = item?.key || (item?.slot ? item.slot + ':' + item.id : ''), p = Math.round(item?.price); if (!ITEM.test(k) || !num(p, 1000) || owned(k) || balance() < p) return false; D.own[k] = p; gone.delete(k); keep(1); paint(); tell(); return true; }
  function refund(k) { if (!owned(k)) return 0; const p = D.own[k]; delete D.own[k]; gone.add(k); keep(1); paint(); tell(); return p; }
  /* ---------- the small counter ---------- */
  const say = (...a) => { try { ctx.toast?.(...a); } catch { } }, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function mount(el) { if (!el || box) return; box = document.createElement('button'); box.type = 'button'; box.id = 'mobao'; box.innerHTML = '<i aria-hidden="true"></i><b></b><span role="status"></span>'; box.onclick = () => ctx.openShop?.(); el.append(box); paint(); const pl = el.querySelector('#place'), low = () => { if (pl.offsetHeight) box.style.top = pl.offsetTop + pl.offsetHeight + 10 + 'px'; }; if (pl && window.ResizeObserver) new ResizeObserver(low).observe(pl); }
  function draw() { if (!box) return; box.querySelector('b').textContent = Math.round(shown); box.setAttribute('aria-label', `${balance()} ${NAME}，打开衣柜`); }
  function paint() { cancelAnimationFrame(raf); shown = balance(); draw(); }
  function show(n, why) { if (!box) return paint(); const a = shown, b = balance(), t0 = performance.now(); box.querySelector('span').textContent = `+${n} ${why}`; box.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => box.classList.remove('on'), 2800); cancelAnimationFrame(raf); if (still()) return paint();
    let last = 0; const f = t => { const k = Math.min(1, Math.max(0, (t - t0 - 250) / 700)); shown = a + (b - a) * (1 - (1 - k) ** 3); draw(); if (k > last + .3) { last = k; try { ctx.sfx?.blip?.(620 + k * 420); } catch { } } if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  function bind(c) { ctx = { ...ctx, ...c }; copy(ctx.S?.mobao?.own, D.own); if (c.S) keep(); mount(c.hud); sync(); paint(); }
  if (ctx.hud) mount(ctx.hud); sync(); paint(); setInterval(() => { if (!document.hidden) sync(); }, 2500);
  return { name: NAME, add, task, cloze, plant, sync, balance, spend, owned, refund, bind, earned: sum, mirror, onChange: f => { subs.add(f); return () => subs.delete(f); },
    history: () => D.log.slice().reverse().map(e => ({ why: e.t, n: e.n, day: new Date(e.d * 864e5).toISOString().slice(0, 10) })),
    get fresh() { return !D.seen; }, unsee(k) { D.seen = (D.seen || []).filter(q => q !== k); keep(); }, isNew: k => Array.isArray(D.seen) && !D.seen.includes(k), saw(keys) { D.seen ||= []; const n = keys.filter(k => !D.seen.includes(k)); if (n.length) { D.seen.push(...n); keep(); } } };
}
