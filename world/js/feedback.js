// 意见反馈: a short form a student can open at any moment. See docs/feedback_integration.md.
// Nothing leaves the device while CONFIG.live is false. No name, no account, no device id is ever part of an item.
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';
export const CONFIG = {
  live: true,           // turned on by the owner on 27 Dec 2026; nobody else changes this
  adapter: 'inbox',     // which sender in ADAPTERS is used when live is true
  inbox: { auth: 'https://identitytoolkit.googleapis.com', token: 'https://securetoken.googleapis.com', db: 'https://firestore.googleapis.com', project: 'vocabsummit', key: 'AIzaSyBX-U43naSZRjDNdjQBnwVO7ArJhZipifY', school: '', perDay: 20 }, // a public web key; the database rules decide who may read
  perDay: 5, gap: 20, max: 300, picBytes: 60000, keep: 40,
};
export const KINDS = [['wrong', '有错误'], ['unclear', '看不懂'], ['chinese', '中文有问题'], ['idea', '有个想法'], ['like', '我喜欢']];
const NAME = Object.fromEntries(KINDS), STORE = 'ta3d-feedback.v1'; // not a "topicatlas3d." key, so it is never part of an exported progress file
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flat = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, n).join('');
const today = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10), stamp = () => new Date(Date.now() + 288e5).toISOString().slice(0, 16).replace('T', ' '), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

/* ---------- things students must not send ---------- */
export function personal(text) {
  const t = String(text).normalize('NFKC'), tight = t.replace(/[\s\-.()]/g, '');
  if (/[\w.+-]+\s*(@|\(at\)|\[at\])\s*[\w-]+\s*(\.|\(dot\)|\[dot\])\s*\w{2,}/i.test(t)) return '电邮地址';
  if (/(^|[^A-Za-z])[STFGM]\d{7}[A-Z](?![A-Za-z])/i.test(tight)) return '身份证号码';
  if (/(^|\D)(\+?65)?[3689]\d{7}(?!\d)/.test(tight) || /\d{9,}/.test(tight)) return '电话号码';
  if (/我叫(?![了他她它你大不一])[\u4e00-\u9fff]{2}|我的名字[是叫]|my name is /i.test(t)) return '名字';
  return '';
}

/* ---------- senders. Each one: send(item, memory) returns { ok } or { ok: false, stop, why }. memory is a small object kept on the device. ---------- */
const post = async (url, body, head = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...head }, body: JSON.stringify(body), signal: c.signal, credentials: 'omit' }); let j = {}; try { j = await r.json(); } catch { } return { s: r.status, j }; } finally { clearTimeout(t); } };
const fire = v => typeof v === 'number' ? Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v } : { stringValue: String(v) };
export const inboxDoc = (item, uid, day, school) => { // the shape the present Vocab Summit inbox accepts and shows
  const { text, kind, pic, ...rest } = item, ctx = ['谈天说地', item.place, item.who && `${item.who}：${flat(item.line, 60)}`].filter(Boolean).join(' · ').slice(0, 160);
  const d = { uid, day, status: 'new', type: { wrong: 'bug', chinese: 'content', idea: 'idea' }[kind] || 'other', text: `【${NAME[kind]}】${text}`, ctx, page: '谈天说地', stream: 'atlas3d', appV: 'atlas3d-' + item.game, ua: JSON.stringify({ kind, ...rest }) }; if (school) d.school = school; return d;
};
export const ADAPTERS = {
  // the feedback inbox of Vocab Summit, over plain web requests, with its own random sign-in made only when the first item is sent
  inbox: (c = CONFIG.inbox) => ({ async send(item, mem) {
    if (!(c.auth && c.token && c.db && c.project && c.key)) return { ok: false, stop: true, why: 'not set up' };
    let id = ''; if (mem.refresh) { const q = await post(`${c.token}/v1/token?key=${c.key}`, { grant_type: 'refresh_token', refresh_token: mem.refresh }); if (q.s === 200) { id = q.j.id_token; mem.uid = q.j.user_id; mem.refresh = q.j.refresh_token; } else if (q.s >= 500 || q.s === 429) return { ok: false, why: 'busy' }; else { delete mem.refresh; delete mem.slots; } }
    if (!id) { const q = await post(`${c.auth}/v1/accounts:signUp?key=${c.key}`, { returnSecureToken: true }); if (q.s !== 200) return { ok: false, stop: q.s < 500 && q.s !== 429, why: 'sign-in ' + q.s }; id = q.j.idToken; mem.uid = q.j.localId; mem.refresh = q.j.refreshToken; }
    const day = today(), again = item.slot && item.slot.day === day && item.slot.uid === mem.uid; if (mem.slots?.day !== day) mem.slots = { day, n: 0 }; const { slot, ...clean } = item;
    for (let tried = again; ; tried = false) {
      if (!tried) { if (mem.slots.n >= c.perDay) return { ok: false, stop: true, why: 'full today' }; item.slot = { day, uid: mem.uid, n: mem.slots.n++ }; mem.keep?.(); } // remembered before sending, so a lost answer never makes a second copy
      const F = inboxDoc(clean, mem.uid, day, c.school), q = await post(`${c.db}/v1/projects/${c.project}/databases/(default)/documents:commit`, { writes: [{ update: { name: `projects/${c.project}/databases/(default)/documents/feedback/${mem.uid}__${day}__${item.slot.n}`, fields: Object.fromEntries(Object.entries(F).map(([k, v]) => [k, fire(v)])) }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }, { Authorization: 'Bearer ' + id });
      if (q.s === 200) return { ok: true }; if (q.s === 409) { if (tried) return { ok: true }; continue; } return { ok: false, stop: q.s < 500 && q.s !== 429, why: 'inbox ' + q.s };
    } } }),
};

/* ---------- what is kept on this device ---------- */
const load = () => { let o; try { o = JSON.parse(localStorage.getItem(STORE)); } catch { } o = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; return { out: Array.isArray(o.out) ? o.out.filter(i => i && typeof i === 'object' && NAME[i.kind]) : [], day: o.day === today() ? o.day : today(), n: o.day === today() ? +o.n || 0 : 0, last: +o.last || 0, mem: o.mem && typeof o.mem === 'object' ? o.mem : {}, sent: +o.sent || 0 }; };
const keep = o => { for (;;) { try { localStorage.setItem(STORE, JSON.stringify(o)); return true; } catch { const i = o.out.find(q => q.pic); if (!i) return false; delete i.pic; } } }; // when the device is full, pictures go first

/* ---------- the last five script errors ---------- */
const errs = [], note = (m, f, l) => { const t = flat(m, 140) + (f ? ` (${flat(String(f).split(/[?#]/)[0].split('/').pop(), 40)}:${l || 0})` : ''); if (errs[errs.length - 1] !== t) errs.push(t); if (errs.length > 5) errs.shift(); };
addEventListener('error', e => { if (e.message) note(e.message, e.filename, e.lineno); }); addEventListener('unhandledrejection', e => { const s = /([\w-]+\.js)[^\s)]*?:(\d+):\d+/.exec(e.reason?.stack || ''); note(e.reason?.message || e.reason, s?.[1], s?.[2]); });
const browser = () => { const u = navigator.userAgent, pad = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), m = /(Edg|CriOS|FxiOS|Firefox|Chrome|Version)\/(\d+)/.exec(u.replace(/Chrome(?=.*Edg)/, 'C')); return `${{ Edg: 'Edge', CriOS: 'Chrome', FxiOS: 'Firefox', Version: 'Safari' }[m?.[1]] || m?.[1] || '其他'} ${m?.[2] || ''} / ${pad ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /CrOS/.test(u) ? 'Chromebook' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : '其他'}`; };

// keys typed in the form must never move the walker. This listener is made when the file loads, so it runs before the game's own.
let form = null; for (const k of ['keydown', 'keypress']) addEventListener(k, e => { if (!form) return; e.stopImmediatePropagation(); if (k !== 'keydown' || e.isComposing) return;
  if (e.key === 'Escape') { e.preventDefault(); form.close(); } else if (e.key === 'Tab') { const L = [...form.el.querySelectorAll('button:not(:disabled),textarea,input,summary')].filter(b => b.offsetParent), i = L.indexOf(document.activeElement), n = e.shiftKey ? i - 1 : i + 1; e.preventDefault(); L[(n + L.length) % L.length]?.focus(); } }, true);

/* ---------- labels for "会送出什么": every part of an item is shown, also a part without a label ---------- */
const LABEL = { v: '格式', id: '这条意见的编号', game: '游戏版本', when: '时间', kind: '种类', text: '你写的话', stream: '课程', zone: '地点编号', place: '地点', topic: '话题编号', who: '谁在说话', line: '说的话', at: '站在哪里', cam: '看的方向', day: '一天里的时间', season: '时节', tier: '画面质量', screen: '屏幕大小', browser: '浏览器', fps: '每秒几张画面', errs: '程序错误', pic: '画面图片' };
const shown = (k, v) => k === 'kind' ? NAME[v] : k === 'pic' ? `一张图片，${Math.ceil(v.length / 1000)} KB` : k === 'day' ? `${v}（0 是早上，0.5 是下午，0.8 是夜晚）` : Array.isArray(v) ? v.length ? v.join(k === 'errs' ? '；' : ', ') : '没有' : v === '' ? '没有' : v;

export function initFeedback(ctx) {
  const { renderer, scene, cam, sfx = {} } = ctx, tap = () => { try { sfx.tap?.(); } catch { } }, sender = () => CONFIG.live ? ADAPTERS[CONFIG.adapter]?.() : null;
  let box = load(), fps = 0, fr = renderer.info.render.frame, ft = performance.now(), heard = null, busy = false; box.day = today();
  const mk = (t, c, h) => { const e = document.createElement(t); e.className = c; e.innerHTML = h; return e; }, waiting = () => box.out.length, tell = () => { document.querySelectorAll('[data-fb-count]').forEach(e => { e.textContent = waiting() || ''; e.hidden = !waiting(); }); };

  /* ---------- the small flag on whatever is open ---------- */
  const flag = mk('button', '', '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 18V3m0 0h10l-3 4 3 4H5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>意见'); flag.id = 'fbflag'; flag.type = 'button'; flag.hidden = true; flag.setAttribute('aria-label', '意见反馈'); document.body.append(flag); flag.onclick = e => { e.stopPropagation(); open(); };
  const OPEN = '.wd,#panel .sheet,#lifecard,#talk,#qtalk,[id$="-card"],[id$="-talk"],[id$="-pad"],.tvcard,#intro .card', seen = e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 30 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden' && (e.checkVisibility?.({ opacityProperty: true }) ?? true) ? r : null; }, topmost = () => { let b = null, z = -1; for (const e of document.querySelectorAll(OPEN)) { const r = seen(e); if (!r) continue; const q = +getComputedStyle(e.closest('.wd,#panel,#tv,#intro') || e).zIndex || 0; if (q >= z) { z = q; b = { e, r }; } } return b; };
  function place() {
    if (form || document.querySelector('#gmenu')) { flag.hidden = true; return; } const m = ctx.getMode(), t = topmost(), S = flag.style; if (!t && (m === 'play' || m === 'intro')) { flag.hidden = !document.body.classList.contains('travelling'); if (flag.hidden) return; }
    flag.hidden = false; flag.className = ''; S.left = S.right = S.top = S.bottom = ''; if (!t || document.querySelector('.tvskip.dup:not([hidden])') && !document.querySelector('.tvcard:not([hidden])')) { flag.className = 'side'; return; } const { e, r } = t; if (e.matches('.wd')) { flag.className = 'in'; S.left = '50%'; S.top = 'calc(18px + env(safe-area-inset-top))'; const s = e.querySelector('.wd-stage')?.getBoundingClientRect(); if (s) { S.left = s.left + 44 + 'px'; S.top = s.bottom - 34 + 'px'; } return; }
    if (e.id === 'qtalk') { flag.className = 'in'; S.whiteSpace = 'nowrap'; S.left = r.right - 46 + 'px'; S.top = Math.max(4, r.top - 58) + 'px'; return; } /* above the close button */
    if (e.id === 'hk-talk') { flag.className = 'in'; S.whiteSpace = 'nowrap'; S.left = r.right - 100 + 'px'; S.top = Math.max(4, r.top - 26) + 'px'; return; } /* beside the red cross */
    if (r.top > 40 && e.classList.contains('me')) { S.left = Math.max(8, r.left + 22) + 'px'; S.top = r.top - 31 + 'px'; return; } /* 云帆's own name tag is on the right */
    if (r.top > 40) { S.left = Math.min(innerWidth - 50, r.right - 62) + 'px'; S.top = r.top - 31 + 'px'; } else { flag.className = 'in'; S.left = r.left + r.width / 2 + 'px'; S.top = Math.max(r.top, 0) + 2 + 'px'; }
  }
  // the words on screen right now. Only the game's own text is read, never what the student typed.
  function spoken() {
    const l = ctx.line?.(); if (l) return { who: flat(l.who, 20), line: flat(l.text, 200), topic: l.topic };
    const t = topmost(); if (!t || t.e.closest('#intro,.wd')) return null; const e = t.e, w = e.querySelector('.who'), name = w && [...w.childNodes].find(n => n.nodeType === 3)?.data, p = [...e.querySelectorAll('.cloze,.q,.ask,h2,h3,p')].filter(n => !n.closest('.who,textarea,[contenteditable],.say-in,.gm-mine') && n.textContent.trim()), main = w ? p.find(n => n.tagName === 'P' && !n.matches('.ask,.hint')) : p.find(n => n.matches('.cloze,.q')) || p[0], head = e.querySelector('h2')?.textContent;
    return main || w ? { who: flat(name || (head && main?.tagName !== 'H2' ? `画面：${head}` : '画面'), 20), line: flat(main?.textContent, 200) } : null;
  }
  setInterval(() => { place(); const n = performance.now(), m = ctx.getMode(); if (!form) { const q = spoken(); if (q && (q.line || q.who)) heard = { ...q, t: n, z: ctx.where()?.zone }; } if (n - ft > 1500) { const f = renderer.info.render.frame; if (!document.hidden && m !== 'panel' && f > fr && !form) fps = Math.round((f - fr) / (n - ft) * 1000); fr = f; ft = n; } }, 250);

  function gather() { // everything except the student's own words
    const w = ctx.where() || {}, p = ctx.pos, v = ctx.view(), q = spoken() || (heard && performance.now() - heard.t < 6e4 && heard.z === w.zone ? heard : {}), s = ctx.season?.();
    return { v: 1, id: [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join(''), game: VERSION, when: stamp(), stream: ctx.stream(), zone: flat(w.zone, 40), place: flat(w.place, 40), topic: flat(q.topic || w.topic, 20), who: q.who || '', line: q.line || '', at: [r1(p.x), r1(p.y), r1(p.z)], cam: [r2(v[0]), r2(v[1]), r1(v[2])], day: r2(ctx.day()), season: flat(s, 20), tier: ctx.tier, screen: `${innerWidth}x${innerHeight}@${r2(devicePixelRatio)}`, browser: browser(), fps, errs: [...errs] };
  }
  function shot() { // the game canvas only: no form, no panels, nothing else on the device
    try { renderer.render(scene, cam); const a = renderer.domElement; for (let w = 640, q = .72; w >= 240; q > .45 ? q -= .12 : (w -= 100, q = .66)) { const c = document.createElement('canvas'), k = Math.min(1, w / Math.max(a.width, a.height)); c.width = Math.round(a.width * k); c.height = Math.round(a.height * k); if (w === 640 && q === .72) renderer.render(scene, cam); c.getContext('2d').drawImage(a, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', q); if (u.length < CONFIG.picBytes) return u; } } catch (e) { console.warn('feedback picture', e); } return '';
  }

  /* ---------- the form ---------- */
  function open(kind) {
    if (form) return; const was = ctx.getMode(), back = document.activeElement, item = gather(); if (was !== 'panel' && was !== 'intro') { ctx.setMode('panel'); ctx.release?.(); } tap(); flag.hidden = true; box = load();
    const host = mk('div', 'fb', ''); host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', '意见反馈'); document.body.append(host); let k = NAME[kind] ? kind : '', text = '', pic = '';
    const close = () => { if (!form) return; form = null; host.remove(); if (was !== 'panel' && was !== 'intro' && ctx.getMode() === 'panel') ctx.setMode(was); ctx.release?.(); if (back?.isConnected && back !== document.body) back.focus?.({ preventScroll: true }); tell(); place(); }; form = { el: host, close };
    host.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === host && !text.trim()) { e.preventDefault(); close(); } }); for (const n of ['pointerup', 'wheel', 'touchstart', 'touchmove']) host.addEventListener(n, e => e.stopPropagation(), { passive: true });
    const full = () => { const o = { ...item, kind: k, text: flat(text, CONFIG.max) }; if (pic) o.pic = pic; return o; };
    const page = html => { host.innerHTML = `<div class="fb-card"><button type="button" class="fb-x" aria-label="关闭">×</button>${html}</div>`; host.querySelector('.fb-x').onclick = () => { tap(); close(); }; return s => host.querySelector(s); };
    const canPic = () => !CONFIG.live || CONFIG.inbox.sendPic;

    function write() {
      const $ = page(`<h2>意见反馈</h2><div class="fb-kinds" role="radiogroup" aria-label="种类">${KINDS.map(([i, t]) => `<button type="button" role="radio" aria-checked="${i === k}" data-k="${i}">${t}</button>`).join('')}</div>
        <textarea maxlength="${CONFIG.max}" aria-label="说说你的意见" placeholder="说说你看到了什么，或者希望怎么改"></textarea><div class="fb-under"><span>不要写名字、电话或其他个人资料</span><em>0 / ${CONFIG.max}</em></div>
        ${canPic() ? '<label class="fb-pic"><input type="checkbox"><span>附上现在的游戏画面</span></label><img class="fb-shot" alt="会附上的游戏画面" hidden>' : ''}<details><summary>看看会附上什么</summary><dl></dl></details><p class="fb-say" role="status"></p>
        <div class="fb-row">${waiting() ? `<button type="button" class="fb-list">还有 ${waiting()} 条没送出</button>` : ''}<button type="button" class="fb-go">${CONFIG.live ? '送出' : '保存'}</button></div>`);
      const area = $('textarea'), say = $('.fb-say'), list = () => { if ($('details').open) $('dl').innerHTML = Object.entries(full()).map(([q, v]) => `<div><dt>${esc(LABEL[q] || q)}</dt><dd>${esc(shown(q, v))}</dd></div>`).join('') + (CONFIG.live ? '<div><dt>收件箱编号</dt><dd>第一次送出时随机产生，用来限制每天的条数。不是你的名字，也不是你的账号。</dd></div>' : ''); }; area.value = text;
      const count = () => { text = area.value; $('em').textContent = `${[...text].length} / ${CONFIG.max}`; const p = personal(text); say.textContent = p ? `这里好像有${p}，请先删掉。` : ''; list(); }; area.oninput = count; count();
      host.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { tap(); k = b.dataset.k; host.querySelectorAll('[data-k]').forEach(q => q.setAttribute('aria-checked', q === b)); say.textContent = ''; list(); if (!text && !matchMedia('(pointer:coarse)').matches) area.focus(); }; }); $('details').ontoggle = list;
      const tick = $('.fb-pic input'); if (tick) { const see = () => { const i = $('.fb-shot'); i.hidden = !pic; if (pic) i.src = pic; list(); }; tick.checked = !!pic; see(); tick.onchange = () => { pic = tick.checked ? shot() : ''; if (tick.checked && !pic) { tick.checked = false; say.textContent = '这次拍不到画面，可以只写文字。'; } see(); }; }
      $('.fb-list')?.addEventListener('click', () => { tap(); saved(); }); $('.fb-go').onclick = () => { tap(); const why = send(); if (why) { say.textContent = why; if (!k) $('[data-k]').focus(); else if (!text.trim()) area.focus(); } }; (k ? area : $('[data-k]')).focus({ preventScroll: true });
    }
    function send() {
      const t = flat(text, CONFIG.max), p = personal(text), now = Date.now(); if (!k) return '先选一个种类。'; if (t.length < 2 && k !== 'like') return '写几个字，我们才知道怎么改。'; if (p) return `这里好像有${p}，请先删掉。`; box = load(); if (box.n >= CONFIG.perDay) return '今天的意见够多了，谢谢你！明天再写吧。';
      const left = Math.ceil(CONFIG.gap - (now - box.last) / 1000); if (left > 0 && left <= CONFIG.gap) return `刚刚写过一条，请等 ${left} 秒。`; if (box.out.some(i => i.text === t && i.kind === k && i.place === item.place)) return '这条意见已经记下了。'; if (box.out.length >= CONFIG.keep) return '这台设备存满了，请先交给老师。';
      box.out.push(full()); box.n++; box.last = now; if (!keep(box)) { box = load(); return '这台设备存不下，请直接告诉老师。'; } text = ''; pic = ''; tell(); done(); return '';
    }
    async function done() {
      const $ = page(`<h2>写好了，谢谢你！</h2><p class="fb-big" role="status">${CONFIG.live ? '正在送出……' : `先存在这台设备上，一共有 ${waiting()} 条。`}</p><div class="fb-row"><button type="button" class="fb-list">看看存着的意见</button><button type="button" class="fb-go">继续玩</button></div>`); $('.fb-go').onclick = () => { tap(); close(); }; $('.fb-list').onclick = () => { tap(); saved(); }; $('.fb-go').focus({ preventScroll: true });
      if (CONFIG.live) { await flush(); const p = $('.fb-big'); if (p) p.textContent = waiting() ? `现在送不出去，先存在这台设备上，一共有 ${waiting()} 条。连上网络后会自动送出。` : '已经送出了。'; }
    }
    function saved() {
      box = load(); const $ = page(`<h2>还没送出的意见</h2><p class="fb-big" role="status">${waiting() ? `这台设备上有 ${waiting()} 条。${CONFIG.live ? '连上网络后会自动送出。' : '可以复制，或者存成文件交给老师。收件箱开通以后，这些意见会自动送出；不想送出的，可以删掉。'}` : '这里没有意见了。'}</p><ul>${box.out.map((i, n) => `<li><b>${NAME[i.kind]}</b><span>${esc(i.text || '（没有写字）')}<small>${esc(i.when)}　${esc(i.place)}${i.pic ? '　有图片' : ''}</small></span><button type="button" data-n="${n}" aria-label="删掉第 ${n + 1} 条">删掉</button></li>`).join('')}</ul><div class="fb-row">${waiting() ? '<button type="button" class="fb-copy">复制</button><button type="button" class="fb-file">存成文件</button>' : ''}<button type="button" class="fb-go">返回</button></div>`), say = $('.fb-big');
      host.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { tap(); const i = box.out[+b.dataset.n]; box = load(); box.out = box.out.filter(q => q.id !== i.id); keep(box); tell(); saved(); }; }); $('.fb-go').onclick = () => { tap(); write(); };
      $('.fb-copy')?.addEventListener('click', async () => { tap(); const t = pack(false); try { await navigator.clipboard.writeText(t); say.textContent = '复制好了，可以交给老师。图片要存成文件才有。'; } catch { const a = mk('textarea', 'fb-code', ''); a.value = t; a.readOnly = true; host.querySelector('ul').replaceWith(a); a.select(); say.textContent = '请全选以后复制。'; } });
      $('.fb-file')?.addEventListener('click', () => { tap(); const u = URL.createObjectURL(new Blob([pack(true)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `谈天说地意见_${today().replace(/-/g, '')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); say.textContent = '文件存好了，可以交给老师。'; }); $('.fb-go').focus({ preventScroll: true });
    }
    write();
  }
  const pack = pics => JSON.stringify({ app: 'topicatlas3d-feedback', v: 1, items: box.out.map(({ slot, pic, ...i }) => pics && pic ? { ...i, pic } : i) }, null, 1);

  /* ---------- sending what is waiting ---------- */
  async function flush() {
    const s = sender(); if (!s || busy || navigator.onLine === false) return; busy = true;
    const go = async () => { for (let i = 0; i < CONFIG.keep; i++) { box = load(); const q = box.out[0]; if (!q) break; const mem = { ...box.mem, keep: () => save_(q, mem) }; let r; try { r = await s.send(q, mem); } catch { r = { ok: false, why: 'offline' }; } save_(q, mem, r.ok); if (!r.ok) { console.info('feedback waits:', r.why); break; } } };
    const save_ = (q, mem, sent) => { const o = load(), { keep: _, ...m } = mem; o.mem = m; const i = o.out.findIndex(x => x.id === q.id); if (i >= 0) sent ? (o.out.splice(i, 1), o.sent++) : o.out[i] = q; keep(o); box = o; };
    try { navigator.locks ? await navigator.locks.request('ta3d-feedback', { ifAvailable: true }, l => l && go()) : await go(); } finally { busy = false; tell(); }
  }
  addEventListener('online', () => setTimeout(flush, 1500)); setTimeout(flush, 6000);

  /* ---------- opening the game at the place an item came from: ?at=x,z&cam=yaw,pitch&zone=id&topic=id&day=0.5 ---------- */
  async function arrive() {
    const Q = new URLSearchParams(location.search), num = (k, n) => { const v = (Q.get(k) || '').split(',').map(Number); return Q.has(k) && v.length >= n && v.every(Number.isFinite) ? v : null; }, at = num('at', 2), c = num('cam', 2), z = Q.get('zone') === 'cross' ? 'ubin' : Q.get('zone'); if (!at && !c && !z) return false;
    if (z) { const m = ctx.zones().find(q => q.ids.includes(z)); if (m) { try { await m.enter(z); } catch (e) { console.warn('feedback', e); } for (let i = 0; i < 60 && !(m.active() && ctx.getMode() === 'play'); i++) await new Promise(f => setTimeout(f, 200)); await new Promise(f => setTimeout(f, 500)); if (!m.active()) return false; } else return false; }
    if (at && Math.abs(at[0]) < 3000 && Math.abs(at[1]) < 3000) ctx.put(at[0], at[1]); if (c) ctx.turn(c[0], Math.max(-1.4, Math.min(1.4, c[1])), c[2] > 1 && c[2] < 40 ? c[2] : undefined); return true;
  }
  tell(); return { open, flush, arrive, gather, count: waiting, tell, row: () => `<button type="button" class="gm-btn" data-a="feedback">意见反馈<i class="fb-n" data-fb-count ${waiting() ? '' : 'hidden'}>${waiting() || ''}</i></button>` };
}
