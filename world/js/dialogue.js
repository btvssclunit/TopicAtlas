// 对话: short back-and-forth talks with the three people of each topic. Data: data/dialogue.json and data/relations.json (待审).
// Warmth, memories and tapped words stay on this device only. A wrong or unsuitable reply never lowers warmth.
import { makeReader, sign, signOf, aids } from './skip.js?v=12291731';
const KEY = 'topicatlas3d.dialogue.v1', esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), isO = o => !!o && typeof o === 'object' && !Array.isArray(o);
export const hash = s => { let x = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) x = Math.imul(x ^ b, 0x01000193) >>> 0; return x.toString(16).padStart(8, '0'); };
const NEED = [0, 2, 5, 9, 14]; // points that lift warmth by 0, 1, 2, 3, 4 stages
const today = () => new Date().toDateString(), GONE = new Set(['stranger', 'visitor', 'strangerchild', 'transport']);
const FEEL = { 开玩笑: 'happy', 做一做: 'happy', 分享经历: 'happy', 问候: 'happy', 说心情: 'think', 回应: 'happy', 表示不同意: 'think', 提出疑问: 'surprise', 追问: 'think', 请对方解释: 'think', 举例: 'happy', 语气: 'surprise' };

export function initDialogue({ data, relations: R, care: C = null, greetings: H = null, me = () => 'care', world = () => ({}), A, stream, topics = {}, unitOf = () => '', calm = () => false, onEnd = () => { }, onWarm = () => { }, onReact = () => { }, onWord = () => { }, onLine = null, say = null, acts = null, hero = () => 'g', small = null, root = document.body }) {
  const T = data?.topics || {}, PP = R?.people || {}, TY = R?.types || {}, V = data?.vocab || {}, IN = data?.where || {}, LEVEL = data?.level || {}; if (C?.where) for (const w in C.where) if (!IN[w]) { IN[w] = C.where[w]; V[w] = C.vocab[w]; }
  const speak = (...a) => say ? say(...a) : A.say(...a); let mem = { v: 1, p: {}, words: {}, marks: true, w: null, ev: [], g: [] }; try { const m = JSON.parse(localStorage.getItem(KEY)); if (isO(m)) mem = { v: 1, p: isO(m.p) ? m.p : {}, words: isO(m.words) ? m.words : {}, marks: m.marks !== false, w: isO(m.w) ? m.w : null, ev: Array.isArray(m.ev) ? m.ev.filter(isO).slice(-24) : [], g: Array.isArray(m.g) ? m.g.slice(0, 8) : [] }; } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { } };
  const rec = n => Object.hasOwn(mem.p, n) && isO(mem.p[n]) ? mem.p[n] : null, need = n => rec(n) || (mem.p[n] = { n: 0, pts: 0, met: Date.now() });
  const lift = pts => { let k = 0; while (k < 4 && pts >= NEED[k + 1]) k++; return k; };
  const warmth = n => Math.min(4, (PP[n]?.warmth || 0) + lift(+rec(n)?.pts || 0)), ladder = n => R.stages[TY[PP[n]?.type]?.[1]] || R.stages.default, stageName = n => ladder(n)[warmth(n)];
  function warm(n, k) { if (!PP[n]) return 0; if (!(k > 0)) return warmth(n); const a = warmth(n), r = need(n); r.pts = Math.min(20, (+r.pts || 0) + k); save(); const b = warmth(n); if (b > a) onWarm(n, b, stageName(n)); return b; }

  /* ---- syllabus words: longest first, only words in this student's own list ---- */
  let lists = {}; const wordsFor = s => lists[s] ||= Object.keys(IN).filter(w => IN[w][s]).sort((a, b) => b.length - a.length);
  function split(text, id) { // [text, word, strong]
    const s = stream(), L = mem.marks ? wordsFor(s) : [], now = LEVEL[id]?.[s] ?? LEVEL[id]?.any ?? 9, hits = [], used = Array(text.length).fill(0), bad = data.avoid || [];
    for (const w of L) for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) {
      if (used.slice(i, i + w.length).some(Boolean)) continue; if (bad.some(([b, ctx]) => b === w && ctx.split('|').some(c => { const k = text.indexOf(c); return k >= 0 && k <= i && k + c.length >= i + w.length; }))) continue;
      const at = IN[w][s], strong = at.includes(id); if (!strong && !at.some(t => (LEVEL[t]?.[s] ?? 9) <= now)) continue; for (let k = 0; k < w.length; k++) used[i + k] = 1; hits.push({ i, w, strong });
    }
    let a = 0, b = 0; const keep = hits.sort((x, y) => x.i - y.i).filter(h => h.strong ? ++a <= 3 : ++b <= 1), out = []; let c = 0; for (const h of keep) { if (h.i > c) out.push([text.slice(c, h.i)]); out.push([h.w, h.w, h.strong]); c = h.i + h.w.length; } if (c < text.length) out.push([text.slice(c)]); return out;
  }
  const paint = (seg, n = 1e9, live) => { let h = '', c = 0; for (const [t, w, s] of seg) { if (c >= n) break; const x = esc(t.slice(0, n - c)); h += w ? `<span class="w${s ? '' : ' lite'}"${live ? ` role="button" tabindex="0" data-w="${esc(w)}"` : ''}>${live && s && aids().py && t.length <= n - c && V[w] ? `<ruby>${x}<rt>${esc(V[w][0])}</rt></ruby>` : x}</span>` : x; c += t.length; } return h; };

  /* ---- the panel ---- */
  const box = document.createElement('section'); box.id = 'dlg'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '对话');
  box.innerHTML = '<button class="skip" type="button" aria-label="先告辞，离开对话"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg></button><div class="who"></div><div class="mine" hidden></div><p class="now"></p><div class="sr" aria-live="polite"></div><div class="glos" lang="en" hidden></div><div class="tip" role="status" hidden></div><div class="lead" hidden></div><div class="picks"></div><ol class="log" hidden tabindex="0" aria-label="刚才说过的话"></ol><div class="row"><button class="back" type="button" aria-expanded="false">回看</button><button class="say" type="button" aria-label="再听一次"></button><button class="next" type="button">继续</button></div><div class="card" role="dialog" aria-label="词语" hidden></div>';
  root.append(box); const $ = q => box.querySelector(q), E = {}; for (const k of ['who', 'mine', 'now', 'sr', 'tip', 'lead', 'picks', 'log', 'skip', 'back', 'say', 'next', 'card', 'glos']) E[k] = $('.' + k);
  E.say.innerHTML = sign('loud') + '<span>再听</span>'; const rd = makeReader({ A, calm: calm() }); let S = null, from = null, spoken = false, pickAt = 0, pickedBy = 0; const high = () => /G3|HCL/.test(stream());
  const show = () => { const end = S.i >= S.text.length; E.now.innerHTML = paint(S.seg, S.i, end); if (end) { const L = aids().en ? S.seg.filter(x => x[1] && x[2] && V[x[1]]) : []; E.glos.innerHTML = L.map(x => `<b>${esc(x[1])}</b> ${esc(V[x[1]][3].split(/[;,]/)[0])}`).join('　'); E.glos.hidden = !L.length; } else E.glos.hidden = true; };
  addEventListener('ta3d-aids', () => { if (S && S.text && S.seg) show(); });
  function type(t) { S.text = t; S.seg = split(t, S.id); S.i = calm() ? t.length : 0; S.k = 0; S.key = `${S.id}-${S.name}-${hash(t)}`; S.voiced = (A.hasClip(S.key) || A.canSpeak(S.g)) && A.voiceOn() && !A.muted(); if (onLine) onLine(S.name, t); else E.sr.textContent = S.name + '：' + t; E.now.classList.toggle('long', t.length > 30); show(); E.say.hidden = !A.canSpeak(S.g) && !A.hasClip(S.key); E.now.classList.remove('done'); if (S.voiced && !S.ff) speak(t, S.g, S.key, 1); else A.hush(); S.log.push([S.name, t]); }
  const focus = b => b?.focus({ preventScroll: true });
  function step() {
    const q = S.q.shift(); if (!q) return finish(); unCard(); E.tip.hidden = true; E.picks.innerHTML = ''; E.lead.hidden = true; E.next.hidden = false; S.pick = null; if (q.pick) return choose(q.pick);
    if (!q.after) E.mine.hidden = true; S.tip = q.tip || null; if (q.m) onReact(S.n, q.m, q); type(q.say); E.next.textContent = S.q.length ? '继续' : '再见'; if (E.log.hidden) focus(E.next); if (S.ff) S.i = S.text.length; if (S.i >= S.text.length) shown();
  }
  function shown() { show(); if (S.tip) { E.tip.textContent = '语气小提示：' + S.tip; E.tip.hidden = false; S.tip = null; return; } if (S.q[0]?.pick) choose(S.q.shift().pick); }
  function choose(o) {
    if (o.length === 1 && o[0].k !== '做一做') { S.pick = o; S.lone = 1; if (S.ff) return answer(0); E.next.hidden = false; E.next.textContent = '继续'; if (E.log.hidden) focus(E.next); return; } // nothing to choose: 云帆 simply says it
    S.lone = 0; if (o.length > 3) o = o.slice(0, 3); S.pick = o; S.ff = 0; pickAt = performance.now(); E.next.hidden = true; E.lead.hidden = false; lead('');
    E.picks.innerHTML = o.map(x => { const k = signOf(x.k, x.r); return `<div class="pk"><button type="button" class="go${k === 'hand' ? ' do' : ' tell'}">${sign(k)}<span>${paint(split(x.r, S.id), 1e9, 1).replace(/ role="button" tabindex="0" data-w="[^"]*"/g, '')}</span></button>${A.canSpeak('c') ? `<button type="button" class="ear" aria-label="听这一句：${esc(x.r)}">${sign('loud')}</button>` : ''}</div>`; }).join('');
    const pk = [...E.picks.children]; goes().forEach((b, i) => b.onclick = e => { if (performance.now() - pickAt < 250 && e.detail) return; answer(i); }); pk.forEach((q, i) => { const e = q.querySelector('.ear'); if (e) e.onclick = () => rd.one(i); });
    rd.start(o.map((x, i) => ({ el: pk[i], t: x.r, key: x.k === '做一做' ? '' : meKey(x.r) })), { on: lead, auto: (!S.v && S.reads !== 0 || aids().aloud) && A.canSpeak('c') && A.voiceOn() && !A.muted() }); if (E.log.hidden) focus(goes()[0]);
  }
  const goes = () => [...E.picks.querySelectorAll('.go')], meKey = t => `me-${hero()}-${hash(t)}`, busy = () => !!S?.wait || !!acts?.active;
  const lead = (k, c) => { E.lead.innerHTML = c === 'hear' ? `${sign('loud')}听一听` : rd.auto ? `${sign('loud')}听一听` : A.canSpeak('c') ? `点${sign('loud')}听一听，再选一个。` : '选一个。'; };
  function answer(i) {
    const o = S.pick?.[i]; if (!o || busy()) return; const act = o.k === '做一做'; rd.stop(); acts?.release(); S.pick = null; S.chosen++; unCard(); toggleLog(false); A.sfx?.tap?.(); S.log.push(['我', act ? `（${o.r}）` : o.r]); E.mine.innerHTML = act ? `${sign('hand')}${paint(split(o.r, S.id), 1e9, 1)}` : paint(split(o.r, S.id), 1e9, 1); E.mine.hidden = false; E.picks.innerHTML = ''; E.lead.hidden = true; E.next.hidden = false; E.next.textContent = '继续'; if (E.log.hidden) focus(E.next);
    if (o.mem) S.mem = o.mem; if (o.soft) S.q = [...o.a.map(t => ({ say: t, after: 1 })), { pick: mix(o.soft) }]; else if (o.go) S.q = o.go(); else S.q.unshift(...o.a.map((t, k) => ({ say: t, after: 1, tip: k === o.a.length - 1 ? o.tip : null }))); mine(o, act);
  }
  function mine(o, act) { // the student really does it, or says it aloud; only then does the other person answer. 继续 and ⏩ go on at once
    const s = S, feel = () => onReact(s.n, o.m || FEEL[o.k] || 'happy', o), go = () => { if (S !== s || s.wait !== go) return; s.wait = null; spoken = false; if (!act) feel(); step(); }; s.wait = go;
    if (act) { if (acts?.play(o.src || o.r, s.n, go)) { if (s.ff) acts.skip(); return; } feel(); return void setTimeout(go, 500); } if (s.ff) return go(); spoken = true; A.sayThen(o.r, 'c', meKey(o.r), go);
  }
  const mix = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const turns = L => L.flatMap(t => [...t.p.map(s => ({ say: s })), { pick: mix(t.o) }]), says = L => L.map(s => ({ say: s }));
  const elderly = (r, name) => /elder|principal|teacher|formteacher|staff/.test(r?.type) || name === '林奶奶';
  /* ---- greetings: each person's own hello, chosen by time of day, school day, heat or a long absence; only people who know the student use the name. Data: data/greetings.json (待审) ---- */
  const HI = /^(……)?((乖孩子|小同学|同学|孩子|小棋手|小帮手|小红豆|少辣的|薏米水)[，！])?(你好|嗨|嘿|哈|喂|咦|哟|哎|早|来啦|来，|来得正好|来报仇|你来|你也来|你又来|你真的来|你也喜欢来|回来啦|又见|又来|又是你|是你|欢迎|放学|快来)/, called = s => s.replace(/\{n\}/g, H?.names?.one?.[0] || '云帆');
  const SAME = { ate: /吃/, hungry: /吃|饿/, eat: /吃/, sleep: /睡/, water: /水|渴/, thirsty: /水|渴/, how: /最近|好吗|怎么样/, school: /放学|放假/, read: /书/, busy: /忙/, home: /回家/ };
  function hello(name, r, skip, rest = '') { // the greeting, then a short answer to choose when it asks something
    const g = H?.people?.[name]; if (!g) return null; const w = look(), t = new Date(), h = t.getHours(), m = t.getMonth(), school = t.getDay() % 6 && h > 12 && h < 19 && m !== 5 && !(m === 10 && t.getDate() > 14) && m !== 11, gap = r?.n ? Date.now() - (+r.last || Date.parse(r.day) || Date.now()) : 0;
    let L = null; if (!r?.n) { L = g.f; if (!L) return null; if (L[0][1] === 'school2' && !school) L = g.a; } else { const now = [['l', gap > 4 * 864e5], ['n', w.night], ['s', school && !w.night], ['m', w.morning], ['h', w.hot]].filter(([k, ok]) => ok && k !== skip && g[k]).map(x => x[0]); const k = now.find(k => k === 'l') || (now.length && Math.random() < .6 ? now[Math.random() * now.length | 0] : ''); L = (k ? g[k] : g.a).filter(x => school || x[1] !== 'school2'); if (!L.length) L = g.a; }
    { const ok = L.filter(x => !SAME[x[1]]?.test(rest)), any = ok.length ? ok : g.a.filter(x => !SAME[x[1]]?.test(rest)); if (any.length) L = any; } // never ask the same thing twice in one chat
    const c = isO(r?.hi) ? r.hi : r ? r.hi = {} : {}, x = lru(c, L, q => hash(q[0])), a = H.ask[x[1]], U = /[您]/.test(PP[name]?.call || '') || /elder|teacher|principal|staff|neighbour|leader|volunteer|service|shop|stall|transport/.test(PP[name]?.type) || /叔叔|阿姨|伯|爷爷|奶奶|教练|师傅|先生|博士|姑姑|姨|老师/.test(name) ? '您' : '你';
    const b = H.back?.[x[1]], re = b && b[U === '您' ? 'e' : 'f'], said = re ? [re[parseInt(hash(name + x[1]), 16) % re.length]] : []; // 寒暄 goes both ways: the student answers, asks back, and hears an answer
    return [{ say: called(x[0]) }, ...(a ? [{ pick: a.map(s => ({ k: '问候', r: (s + (b ? b.q : '')).replaceAll('{U}', U), a: said })) }] : [])];
  }
  const txt = L => L.flatMap(t => t.p).join('');
  const greeted = q => HI.test(q?.say || '');
  function start(n) {
    const name = n.v ? n.v.name : n.name, id = n.id, d = T[id]?.[name], r = PP[name]; if (!d || S) return false;
    const old = rec(name), v = +old?.n || 0, ty = TY[r?.type] || ['', 'default', 'kind'], who = n.v?.who || data.extra?.[name]?.who || '';
    S = { n, id, name, r, g: n.v?.g || data.extra?.[name]?.g || 'f', d, v, ty, log: [], q: [], chosen: 0 };
    const greet = (R.greet[ty[2]] || R.greet.kind)[warmth(name)], first = d.first.filter(t => !t.hi || high());
    if (n.a) n.a.mind = 0; const back = v >= 2 && small?.g && again(name, r, old, d, first, id); if (back) S.q = back; else if (!v) { S.q = [...turns(first), ...says(d.end)]; S.q.unshift(...(hello(name, null, '', txt(first)) || [])); }
    else if (v === 1 && ((old.mu = old.mem) || 1)) S.q = [...turns(d.again.slice(0, 1)), ...(old.mem ? [...says([old.mem]), ...(/？/.test(old.mem) && C?.memo?.[C.people?.[name]?.g] ? [{ pick: C.memo[C.people[name].g].map(([q, a]) => ({ k: '回应', r: q, a: [a] })) }] : [])] : []), ...turns(d.again.slice(1)), ...says(d.end2)], greeted(S.q[0]) || S.q.unshift(...(hello(name, old, '', txt(d.again)) || []));
    else if (C?.people?.[name] && known(name)) S.q = checkIn(name, need(name), d, first, id);
    else { const e = elderly(r, name), a = e ? R.later.askElder : R.later.ask; S.q = [...(hello(name, old) || [{ say: greet }]), { pick: [{ r: a[0], go: () => [...turns(first.slice(1)), ...says(d.end)] }, { r: a[1], go: () => [...turns(d.again), ...says(d.end2)] }, { r: a[2], go: () => says([R.later.bye[e ? 1 : 0]]) }] }]; }
    E.who.innerHTML = `${esc(name)}<small>${esc(who)}</small>${r ? `<em>${esc(v || !GONE.has(r.type) ? stageName(name) : ty[0])}</em>` : ''}`;
    { const n0 = S, pic = last => { if (S !== n0) return; const c = acts?.portrait?.(n, last); if (c) { E.who.querySelector('canvas')?.remove(); E.who.prepend(c); E.who.classList.add('pic'); } }; setTimeout(pic, 260); setTimeout(pic, 1500, 1); setTimeout(pic, 4000, 1); E.who.querySelector('canvas')?.remove(); E.who.classList.remove('pic'); } box.dataset.unit = unitOf(id); E.mine.hidden = true; toggleLog(false); box.hidden = false; box.classList.toggle('calm', !!calm()); step(); return true;
  }
  /* ---- coming back again and again: something short and new each time, shorter still within minutes, then they go on with what they were doing. Data: data/smalltalk.json (待审) ---- */
  // a festival is talked about only by someone who keeps it; and 云帆's own family keeps the Chinese ones, so classmates never ask about the others that way
  const MUS = /^(阿米娜|哈里斯|纳迪雅|阿都叔叔|沙林叔叔|法里斯|西蒂|莫哈末教练)$/, HIN = /^(拉维|古玛教练|苏雅阿姨|维杰|普丽雅|拉妮阿姨|卡维|迪帕克叔叔)$/, NONE = /^(丹尼尔|艾伦|伊莎贝尔|马丁伯伯|苏菲|莎拉|伊凡|凯文|安妮塔|海伦|米拉|蒂娜阿姨|食堂摊主|图书管理员|年级主任)$/;
  const keeps = (name, id, own) => /^(chuxi|cny|yuanxiao|duanwu|zhongqiu|dongzhi)$/.test(id) ? !MUS.test(name) && !HIN.test(name) && !NONE.test(name) : own && (/^(hariraya|haji)$/.test(id) ? MUS.test(name) : /^(deepavali|pongal)$/.test(id) && HIN.test(name));
  const KIND = (r, name) => /child/.test(r?.type) ? 'child' : /stall/.test(r?.type) ? 'stall' : /爷爷|奶奶|伯/.test(name) ? 'elder' : /叔叔|阿姨|姑姑|姨|教练|师傅|先生|博士|老师|主任|管理员|妈妈|爸爸/.test(name) || /teacher|principal|staff/.test(r?.type) ? 'adult' : 'peer';
  const chat3 = (x, f = '') => { const F = s => s.replace('{fest}', f); return [{ say: F(x[0]), m: 'happy' }, { pick: mix(x.slice(1).map(([q, a]) => ({ k: '回应', r: q, a: [F(a)] }))) }]; };
  function again(name, r, old, d, first, id) {
    const g = small.g[KIND(r, name)], c = isO(old.s) ? old.s : old.s = {}, w = look(), gap = Date.now() - (+old.last || 0); mem.s = Array.isArray(mem.s) ? mem.s : []; c.n = gap < 12e5 ? (c.n || 0) + 1 : 0;
    const one = L => { const f = L.filter(x => !mem.s.includes(hash(x[0].length > 1 ? x[0] : x))), x = lru(c, (f.length ? f : L), y => hash(typeof y === 'string' ? y : y[0])); mem.s = [hash(typeof x === 'string' ? x : x[0]), ...mem.s].slice(0, 9); save(); return x; };
    if (c.n) { S.short = c.n; if (c.n > 2) return [{ say: one(g.soon3), m: 'happy' }]; return chat3(one(c.n === 1 ? g.soon1 : g.soon2)); }
    const care = C?.people?.[name] && known(name); if (care && !(c.t = (c.t || 0) + 1 & 1)) return null; // people who know the student take turns: a real check-in, then small talk
    const ev = [...mem.ev].reverse().find(e => Date.now() - e.at < 3 * DAY && /^(quest|topic)$/.test(e.k) && !(c.e || []).includes(e.k + e.id)), key = w.fest && keeps(name, w.fest.id, /adult|elder|stall/.test(KIND(r, name))) && !(c.e || []).includes('f' + w.fest.id) ? 'fest' : ev ? ev.k : w.night ? 'night' : w.rain ? 'rain' : w.hot && Math.random() < .5 ? 'hot' : w.morning && Math.random() < .5 ? 'morn' : 'chat';
    if (key === 'fest' || ev && key === ev.k) c.e = [key === 'fest' ? 'f' + w.fest.id : ev.k + ev.id, ...(c.e || [])].slice(0, 12); const fresh = !c[hash(g[key][0][0])] || key === 'chat' || key === 'fest' || key === ev?.k, x = one(fresh ? g[key] : g.chat), e = elderly(r, name), a = e ? R.later.askElder : R.later.ask;
    return [...(hello(name, old, { rain: '', night: 'n', morn: 'm', hot: 'h' }[key] || '', x.flat().join('')) || []).slice(0, 1), ...chat3(x, w.fest?.zh), { pick: [{ r: R.later.bye ? (e ? '我先走了，您慢慢来。' : '我先走了，再见！') : '', k: '', go: () => says([R.later.bye[e ? 1 : 0]]) }, { k: '', r: a[1], go: () => [...turns(d.again), ...says(d.end2)] }, { k: '', r: a[0], go: () => [...turns(first.slice(1)), ...says(d.end)] }] }];
  }
  /* ---- care: short check-ins for people who already know the student. Data: data/care.json (待审) ---- */
  const DAY = 864e5, URGENT = /^(bike|late|away|rain)$/, KNOWN = /^(friend|classmate|family|teacher|formteacher|staff|elder|neighbour|stall)$/;
  const known = n => KNOWN.test(PP[n]?.type) || warmth(n) >= 2;
  const lru = (h, L, key) => { let best = [], t = Infinity; for (const x of L) { const k = h[key(x)] || 0; if (k < t) { t = k; best = [x]; } else if (k === t) best.push(x); } const x = best[Math.random() * best.length | 0]; if (x !== undefined) h[key(x)] = stamp(); return x; };
  let last = 0; const stamp = () => last = Math.max(Date.now(), last + 1);
  let bikeAt = 0, tick = 0;
  function look() { // compare what the game knows now with the last look; only new things become something to talk about
    let w = {}; try { w = world() || {}; } catch { } if (w.ride === 'bike' || w.ride === 'kick') bikeAt = Date.now();
    const now = { q: (w.quests || []).map(x => x.id), p: (w.places || []).map(x => x.id), t: (w.topics || []).map(x => x.id), f: String(w.fit ?? '') }, was = mem.w, add = (k, x) => { mem.ev = [...mem.ev.filter(e => !(e.k === k && e.id === x.id)), { k, id: x.id, zh: x.zh, at: Date.now() }].slice(-24); };
    if (was) { for (const x of w.quests || []) if (!was.q?.includes(x.id)) add('quest', x); for (const x of w.places || []) if (!was.p?.includes(x.id)) add(x.by === 'plane' ? 'fly' : 'trip', x); for (const x of w.topics || []) if (!was.t?.includes(x.id)) add('topic', x); if (now.f && was.f && was.f !== now.f) { mem.ev = mem.ev.filter(e => e.k !== 'fit'); add('fit', { id: hash(now.f), zh: '' }); } }
    if (JSON.stringify(was) !== JSON.stringify(now)) { mem.w = now; save(); } return w;
  }
  function moments(name, r, id, w) { // [tag, key, words to fill in], most pressing first
    const o = [], d = today(), gap = Date.now() - (+r.last || Date.parse(r.day) || Date.now()); if (Date.now() - bikeAt < 9e4) o.push(['bike', d]); if (gap > 4 * DAY) o.push(['away', d]); if (w.night) o.push(['late', d]); else if (w.rain) o.push(['rain', d]);
    for (const e of [...mem.ev].reverse()) if (Date.now() - e.at < 3 * DAY && !(e.k === 'topic' && e.id === id)) o.push([e.k, e.id, { place: e.zh, quest: e.zh, topic: e.zh }]);
    if (w.fest && keeps(name, w.fest.id, /adult|elder|stall/.test(C.people[name]?.g))) o.push(['fest', w.fest.id + new Date().getFullYear(), { fest: w.fest.zh }]); if (w.quest && !w.quest.by?.includes(name)) o.push(['qon', w.quest.id, { quest: w.quest.zh }]); if (w.hot) o.push(['hot', d]); if (w.morning) o.push(['morn', d]); return o.filter(x => !r.c.k?.[x[0] + x[1]]);
  }
  function checkIn(name, r, d, first, id) {
    const P = C.people[name], g = P.g, w = look(), c = r.c = isO(r.c) ? r.c : {}; for (const k of ['h', 'o', 'b', 'a', 'k']) if (!isO(c[k])) c[k] = {};
    const call = PP[name].call, fix = (s, f) => { let t = s.replace('{call}', /^[你您]$/.test(call) ? '' : call + '，').replace(/\{(\w+)\}/g, (m, k) => f?.[k] || ''); return t; }, sub = s => (P.sub || []).reduce((t, [a, b]) => t.split(a).join(b), s);
    const pool = C.pool[g].filter(i => !P.no?.includes(i.id)), all = [...(P.i || []), ...pool], plain = i => !i.tag || i.tag === 'near' || (i.tag === 'day' && !w.night), day = Date.now();
    let item = null, fill = null; for (const [tag, key, f] of moments(name, r, id, w)) { if ((!URGENT.test(tag) && c.ev) || mem.gt?.includes(tag)) continue; const L = all.filter(i => i.tag === tag && i.id !== c.l && Date.now() - (c.h[i.id] || 0) > 4 * DAY); if (L.length) { item = lru(c.h, L, i => i.id); fill = f; c.k[tag + key] = 1; c.ev = 1; mem.gt = [tag, ...(mem.gt || [])].slice(0, 2); break; } }
    if (!item) { c.ev = 0; mem.gt = mem.gt?.slice(0, 1); const L = all.filter(i => plain(i) && i.id !== c.l && day - (c.h[i.id] || 0) > 14 * DAY), fresh = L.filter(i => !mem.g.includes(i.id)), use = fresh.length ? fresh : L, own = use.filter(i => P.i?.includes(i) && !c.h[i.id]); if (use.length) item = lru(c.h, own.length && (!c.own || own.length === use.length) ? own : use.filter(i => !own.includes(i)).length ? use.filter(i => !own.includes(i)) : use, i => i.id); c.own = own.includes(item) ? 1 : 0; }
    if (item) { c.l = item.id; mem.g = [item.id, ...mem.g.filter(x => x !== item.id)].slice(0, 8); }
    const V0 = (h, L) => lru(h, L, hash), late = w.night && C.late[g], bye = () => [{ say: sub(V0(c.b, late || C.bye[g])), after: 1 }], T1 = s => fix(sub(s), fill), out = [];
    out.push(...(hello(name, r, { away: 'l', late: 'n', morn: 'm', hot: 'h' }[item?.tag], txt(item?.t || [])) || [{ say: item ? sub(V0(c.o, C.open[g])) : sub(V0(c.o, C.warm[g])) }]));
    const asks = [...(P.a || []), ...C.ask[g].filter(a => !P.no?.includes(a.id)).map(a => ({ ...a, r: fix(sub(a.r)), a: a.a.map(sub), n: sub(a.n) }))]; const back = asks.find(a => a.id === c.q); if (back) { out.push({ say: back.n }); c.q = 0; } else if (r.mem && r.mu !== r.mem) out.push({ say: r.mem }, ...(/？/.test(r.mem) ? [{ pick: C.memo[g].map(([q, a]) => ({ k: '回应', r: sub(q), a: [sub(a)] })) }] : [])); r.mu = r.mem;
    const soft = C.soft[g].map(([q, a]) => ({ k: '', r: sub(q), a: [sub(a)], go: () => [{ say: sub(a), after: 1 }] }));
    if (item) for (const t of item.t) { out.push(...t.p.map(s => ({ say: T1(s) })), { pick: mix(t.o.map(o => ({ k: o.k, src: o.r, r: T1(o.r), a: o.a.map(T1), ...(o.k === '说心情' ? { soft } : {}) }))) }); }
    const left = asks.filter(a => a.id !== c.qa), q = lru({ ...c.a }, (P.a || []).some(a => !c.a[a.id]) ? P.a.filter(a => !c.a[a.id]) : left, a => a.id), tn = topics[id]?.name;
    out.push({ pick: [{ k: '问候', r: q.r, go: () => { c.a[q.id] = stamp(); c.q = c.qa = q.id; save(); return [...q.a.map(s => ({ say: s, after: 1 })), ...bye().map(x => ({ say: x.say }))]; } }, { k: '', r: tn ? C.topic[g].replace('{t}', tn) : R.later[elderly(PP[name], name) ? 'askElder' : 'ask'][0], go: () => [...turns(first.slice(1)), ...says(d.end)] }, { k: '', r: fix(sub(V0(c.b, C.leave[g]))), go: bye }] });
    S.item = item?.id || ''; S.bye = () => [fix(sub(V0(c.b, C.leave[g]))), sub(V0(c.b, late || C.bye[g]))]; save(); return out;
  }
  function finish() {
    if (!S) return; rd.stop(); acts?.release(); spoken = false; const s = S, r = need(s.name); if (s.short > 1 && s.n.a) s.n.a.mind = Date.now() + 2e4; const enough = !s.left || s.chosen >= 3, fresh = r.day !== today(); A.hush(); unCard(); S = null; box.hidden = true;
    if (enough) { r.n = (+r.n || 0) + 1; r.day = today(); r.last = Date.now(); } if (s.mem) r.mem = s.mem; save(); if (enough) warm(s.name, r.n <= 2 ? 2 : fresh ? 1 : 0); onEnd(s.n, { visits: r.n, heard: enough, left: !!s.left });
  }
  function next() { if (!S) return; if (acts?.active) return void acts.skip(); if (S.wait) { A.hush(); return S.wait(); } if (S.i < S.text.length) { S.i = S.text.length; return shown(); } if (S.pick) { if (S.lone && !busy()) { S.lone = 0; answer(0); } return; } if (S.q[0]?.pick) { E.tip.hidden = true; return choose(S.q.shift().pick); } step(); }
  // ⏩ one step: this line is finished and the next one begins. true when it moved. Nothing is lost: skipped talks count like heard ones
  function ff() { if (!S) return false; if (S.pick) { if (!S.lone || busy()) return false; S.lone = 0; S.ff = 1; answer(0); return true; } if (!E.card.hidden) unCard(); const s = S; s.ff = 1; if (acts?.active) acts.skip(); else if (s.wait) { A.hush(); s.wait(); } else { if (s.i < s.text.length) { s.i = s.text.length; shown(); if (S !== s || s.pick) { s.ff = 0; return true; } } if (s.q[0]?.pick) { E.tip.hidden = true; choose(s.q.shift().pick); } else step(); } if (S === s) s.ff = 0; return true; }
  function leave() { // the red cross: closes at once, with a friendly wave
    if (!S) return; S.left = 1; onReact(S.n, 'happy', { bye: 1 }); finish();
  }
  function toggleLog(on = E.log.hidden) { E.log.hidden = !on; E.back.setAttribute('aria-expanded', String(on)); E.back.textContent = on ? '收起' : '回看'; box.classList.toggle('reading', on); if (on && S) { E.log.innerHTML = S.log.map(([w, t]) => `<li class="${w === '我' ? 'me' : ''}"><b>${esc(w === '我' ? '云帆' : w)}</b>${esc(t)}</li>`).join(''); E.log.scrollTop = 1e6; focus(E.log); } }
  /* ---- word card: the talk stays exactly where it was ---- */
  function card(w, at) { const v = V[w]; if (!v || !S) return; from = at; const L = mem.words[S.id] ||= []; if (!L.includes(w)) { L.push(w); save(); onWord(S.id, w); } E.card.innerHTML = `<div><b>${esc(w)}</b><span>${esc(v[0])}</span><em>${esc(v[1])}</em></div><p>${esc(v[2])}</p><p class="en" lang="en" hidden>${esc(v[3])}</p><div class="row"><button class="eng" type="button">看英文</button>${A.canSpeak() ? '<button class="hear" type="button">听读音</button>' : ''}<button class="shut" type="button">知道了</button></div>`; E.card.hidden = false; const hear = E.card.querySelector('.hear'); if (hear) hear.onclick = () => speak(w, 'f'); const eng = E.card.querySelector('.eng'); if (eng) eng.onclick = () => { E.card.querySelector('.en').hidden = false; eng.remove(); }; E.card.querySelector('.shut').onclick = () => unCard(1); focus(E.card.querySelector('.shut')); }
  function unCard(back) { if (E.card.hidden) return; E.card.hidden = true; if (back) focus(from?.isConnected ? from : E.next.hidden ? goes()[0] : E.next); from = null; }
  box.addEventListener('click', e => { const w = e.target.closest?.('[data-w]'); if (w) card(w.dataset.w, w); });
  E.next.onclick = next; E.skip.onclick = leave; E.back.onclick = () => toggleLog(); E.say.onclick = () => { if (S) { rd.stop(); speak(S.text, S.g, S.key); } };
  box.addEventListener('click', e => { if (S && (!S.pick || S.lone) && E.log.hidden && E.card.hidden && !e.target.closest('button,a,[data-w],.log,.card')) next(); }); // a tap anywhere on the panel goes on
  function key(e) { // true when the key was used
    if (!S) return false; const on = document.activeElement, use = () => { e.preventDefault(); return true; };
    if (!E.card.hidden) { if (e.code === 'Escape' || e.code === 'KeyE') { unCard(1); return use(); } return false; }
    if (on?.dataset?.w && /^(Enter|Space)$/.test(e.code)) { card(on.dataset.w, on); return use(); }
    const i = /^(Digit|Numpad)([1-3])$/.exec(e.code); if (i && S.pick && !S.lone) { if (performance.now() - pickAt > 250) answer(i[2] - 1); return use(); }
    if (/^Arrow(Up|Down|Left|Right)$/.test(e.code) && S.pick && E.log.hidden) { const b = goes(), k = b.indexOf(on); focus(b[(k + (/Down|Right/.test(e.code) ? 1 : -1) + b.length) % b.length]); return use(); }
    if (e.code === 'KeyE' || (e.code === 'Space' && !box.contains(on))) { if (S.lone && S.pick) next(); else if (S.pick && b4(on)) on.click(); else if (S.pick) focus(goes()[0]); else next(); return use(); }
    if (e.code === 'KeyL') { toggleLog(); return use(); } if (e.code === 'Escape') { E.log.hidden ? leave() : toggleLog(false); return use(); } return false;
  }
  const b4 = on => !!on && E.picks.contains(on), PITCH = { m: 210, f: 330, om: 150, of: 260, c: 420 };
  function update(dt) { if (S) rd.update(dt);  if (C && !S && (tick += dt) > 4) { tick = 0; look(); } if (!S || S.i >= S.text.length) return; S.k += dt * 26; const was = S.i; while (S.k > 1 && S.i < S.text.length) { S.k--; S.i++; if (S.i % 2 && !S.voiced) A.sfx?.blip?.(PITCH[S.g] || 260); } if (S.i >= S.text.length) shown(); else if (S.i !== was) show(); }
  /* ---- everything a 关系网 page needs; pass true to include people not met yet ---- */
  function network(all) {
    const met = n => !!(+rec(n)?.n), names = Object.keys(PP).filter(n => all || met(n)), has = new Set(names), links = [], seen = new Set(), info = n => topics[PP[n].topic]?.voices?.find(v => v.name === n) || data.extra?.[n] || {};
    const people = names.map(n => { const r = PP[n]; return { name: n, who: info(n).who || '', type: r.type, relation: TY[r.type]?.[0] || '', how: r.how, call: r.call, callsYou: r.callsYou, warmth: warmth(n), stage: stageName(n), stages: ladder(n), met: met(n), visits: +rec(n)?.n || 0, topic: r.topic, topicName: topics[r.topic]?.name || '', view: met(n) ? info(n).view || '' : '' }; });
    for (const n of names) for (const k of PP[n].knows) { const id = [n, k.name].sort().join('|'); if (has.has(k.name) && !seen.has(id)) { seen.add(id); links.push({ a: n, b: k.name, how: k.how }); } }
    return { people, links, met: names.filter(met).length, total: Object.keys(PP).length, rules: { head: R.ruleHead, rows: R.rules } };
  }
  return { start, known, next, key, update, leave, network, warmth, stageName, card, relation: n => PP[n] || null, help: (n, k = 1) => warm(n, Math.min(3, k)), talking: n => !!S && S.n === n && S.i < S.text.length, has: (id, name) => !!T[id]?.[name],
    words: id => (id ? mem.words[id] || [] : Object.keys(mem.words).flatMap(t => mem.words[t].map(w => ({ topic: t, w })))).map(x => typeof x === 'string' ? { topic: id, w: x } : x).filter(x => V[x.w]).map(x => ({ ...x, py: V[x.w][0], pos: V[x.w][1], zh: V[x.w][2], en: V[x.w][3] })),
    get marks() { return mem.marks; }, setMarks(v) { mem.marks = !!v; save(); if (S) { S.seg = split(S.text, S.id); show(); if (S.pick) choose(S.pick); } }, ff, get canFf() { return !!S && (!S.pick || !!S.lone); }, get mine() { return spoken; }, stop() { if (S) { rd.stop(); acts?.release(); spoken = false; A.hush(); unCard(); S = null; box.hidden = true; } }, get active() { return !!S; }, get now() { return S; }, split, forget() { mem = { v: 1, p: {}, words: {}, marks: mem.marks, w: null, ev: [], g: [] }; save(); } };
}
