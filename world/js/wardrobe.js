// 衣柜: choose an appearance on a live figure. mountPreview() is the small stage on the start card, initWardrobe() the full screen.
// Needs only core.js and people.js, so the start card can show it before the world is drawn. One extra WebGL context, freed when nothing shows it.
// Saved with the game: S.avatar, three outfits in S.outfits, found items in S.unlocked.
import { T, U, Paint, soft, clamp, lerp } from './core.js?v=12261008';
import { OPT, PAL, makePerson as person } from './people.js?v=12261008';

const CL = PAL.cloth.length, NUM = { skin: PAL.skin.length, hairC: PAL.hair.length, eyes: 6, brow: 4, mark: 2, topC: CL, lowC: CL, shoeC: CL, bagC: CL, hatC: CL }, IDS = { hair: OPT.hair, glasses: OPT.glasses, outfit: OPT.outfit, bottom: OPT.bottom, shoes: OPT.shoes, bag: OPT.bag, hat: OPT.hat };
const BASE = { skin: 1, hair: 'short', hairC: 1, eyes: 0, brow: 0, mark: 0, glasses: 'none', outfit: 'uniform', topC: 0, bottom: 'shorts', lowC: 8, shoes: 'school', shoeC: 0, bag: 'pack', bagC: 1, hat: 'none', hatC: 3 };
const LOOKS = [{}, { hair: 'pony', bottom: 'skirt' }, { hat: 'cap', hatC: 3, bottom: 'trousers' }, { skin: 3, hat: 'scarf', hatC: 6, bottom: 'long' }, // the four looks of the first version
  { skin: 5, hair: 'curly', hairC: 0, eyes: 3, outfit: 'hoodie', topC: 3, bottom: 'trousers', shoes: 'sneaker', shoeC: 1, bag: 'none' }, { skin: 0, hair: 'bob', hairC: 5, eyes: 1, mark: 1, outfit: 'dress', topC: 6, shoes: 'boot', shoeC: 12, bag: 'sling', bagC: 3 }, { skin: 6, hair: 'braid', hairC: 0, eyes: 4, outfit: 'kurta', topC: 9, bottom: 'trousers', lowC: 0, shoes: 'sandal', shoeC: 12, bag: 'sling' },
  { skin: 2, hair: 'spiky', hairC: 2, eyes: 2, glasses: 'round', outfit: 'sports', topC: 7, shoes: 'sneaker', shoeC: 2 }, { skin: 4, hair: 'wavy', hairC: 3, eyes: 3, outfit: 'baju', topC: 10, bottom: 'long', lowC: 11, shoes: 'sandal', shoeC: 3, bag: 'none' }, { skin: 1, hair: 'bun', hairC: 0, eyes: 1, outfit: 'cheong', topC: 1, bottom: 'long', lowC: 13, bag: 'none' },
  { skin: 7, hair: 'crop', hairC: 0, eyes: 0, brow: 1, outfit: 'polo', topC: 4, shoes: 'sneaker', shoeC: 0, bagC: 8 }, { skin: 3, hair: 'twin', hairC: 6, eyes: 5, glasses: 'square', outfit: 'tee', topC: 2, lowC: 5, shoes: 'sneaker', shoeC: 6, bagC: 9 }];
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), clone = v => JSON.parse(JSON.stringify(v)), same = a => JSON.stringify(a);
export const lookToAvatar = i => ({ ...BASE, ...(LOOKS[i] || {}) });
// damaged or old data: every wrong or missing field falls back on its own
export function fixAvatar(o, look = 0) { const a = lookToAvatar(look); if (!isObj(o)) return a; for (const k in NUM) if (Number.isInteger(o[k]) && o[k] >= 0 && o[k] < NUM[k]) a[k] = o[k]; for (const k in IDS) if (IDS[k].includes(o[k])) a[k] = o[k]; return a; }

const ZH = {
  hair: ['短发', '侧分', '寸头', '翘翘头', '卷发', '波波头', '长发', '波浪发', '马尾', '双马尾', '丸子头', '麻花辫'], eyes: ['圆圆', '明亮', '豆豆', '闪亮', '睫毛', '困困'], brow: ['弯弯', '粗粗', '细细', '短短'], mark: ['没有', '雀斑'], glasses: ['没有', '圆框', '方框'],
  outfit: ['白校服', 'T恤', 'Polo衫', '连帽衣', '运动衣', '连衣裙', '马来长衫', '中式上衣', '印度长衫'], bottom: ['短裤', '长裤', '短裙', '长裙'], shoes: ['运动鞋', '校鞋', '凉鞋', '靴子'], bag: ['不带', '书包', '斜挎包', '竹篓', '小鼓包'], hat: ['不戴', '帽子', '头巾', '草帽', '花环', '墨灵帽'],
  cloth: ['米白', '红色', '橙色', '黄色', '绿色', '深绿', '青色', '蓝色', '深蓝', '紫色', '粉红', '砖红', '棕色', '深灰'], hairC: ['黑色', '深棕', '棕色', '浅棕', '金棕', '红棕', '蓝色', '银灰']
};
const LOCK = { 'hat:straw': ['done', 3], 'hat:crown': ['scrolls', 5], 'hat:ink': ['spirits', 12], 'bag:basket': ['done', 8], 'bag:drum': ['scrolls', 10] }, NEED = { done: ['个印章', '印章'], scrolls: ['个卷轴', '卷轴'], spirits: ['个墨灵', '墨灵'] };
// tabs: [name, turn of the figure, rows of [title, key, colour list or none, camera]]
const TABS = [['脸', 0, [['眼睛', 'eyes', 0, 'face'], ['肤色', 'skin', 'skin', 'face'], ['眉毛', 'brow', 0, 'face'], ['脸颊', 'mark', 0, 'face'], ['眼镜', 'glasses', 0, 'face']]], ['头发', .35, [['发型', 'hair', 0, 'head'], ['发色', 'hairC', 'hair', 'head']]], ['上衣', 0, [['款式', 'outfit', 0, 'body'], ['颜色', 'topC', 'cloth', 'body']]],
  ['下身', .3, [['款式', 'bottom', 0, 'legs'], ['颜色', 'lowC', 'cloth', 'legs'], ['鞋子', 'shoes', 0, 'feet'], ['鞋子颜色', 'shoeC', 'cloth', 'feet']]], ['背包', 2.55, [['款式', 'bag', 0, 'back'], ['颜色', 'bagC', 'cloth', 'back']]], ['头饰', .2, [['款式', 'hat', 0, 'hat'], ['颜色', 'hatC', 'cloth', 'hat']]], ['搭配', 0, null]];
const VIEW = { face: [1.45, .98, 0], head: [1.42, 1.34, .55], hat: [1.55, 1.6, .35], body: [.8, 1.2, .3], legs: [.42, 1.1, .3], feet: [.13, .62, .75], back: [.85, 1.35, 2.6], full: [.98, 2.35, .3] }; // look height, picture height, turn
const CHEER = ['真精神！', '好看！', '这个颜色很配你。', '我喜欢！', '换个样子，心情也不一样。'], CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- one shared stage: a small renderer that moves to whichever screen needs it ---------- */
let R, cv, scene, cam, stand, cur = null, users = 0; const pics = new Map(); // finished pictures, kept and reused
function stageOn() {
  if (R) return; cv = document.createElement('canvas'); cv.tabIndex = 0; cv.className = 'wd-cv'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '我的样子，左右拖动可以转身'); R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setClearColor(0, 0); scene = new T.Scene(); cam = new T.PerspectiveCamera(24, 1, .1, 60);
  const sun = new T.DirectionalLight('#fff0cf', 2.5); sun.position.set(-3, 6, 6); scene.add(new T.HemisphereLight('#fff8ec', '#c9c3a4', 1.6), sun);
  const p = new Paint(); p.cyl('#f4bf4b', 0, -.17, 0, .88, .8, .15, { grad: [.78, 1.02], j: 0 }, 44).cyl('#e2604d', 0, -.035, 0, .885, .885, .03, { grad: [1, 1], j: 0 }, 44).cyl('#fff8ea', 0, -.02, 0, .77, .77, .025, { grad: [1, 1], j: 0 }, 44); stand = new T.Mesh(p.geometry(), soft({ plain: 1, stand: 1 })); scene.add(stand);
  let drag = null, held = 0, spin = 0; cv.addEventListener('pointerdown', e => { drag = e.clientX; held = spin = 0; cv.setPointerCapture(e.pointerId); if (cur) cur.drag = true; }); cv.addEventListener('pointermove', e => { if (drag === null || !cur) return; const d = e.clientX - drag; held += Math.abs(d); drag = e.clientX; spin = d * .012; cur.yaw = cur.want += spin; });
  const up = () => { if (drag === null || !cur) return; drag = null; cur.drag = false; if (held < 6) cur.hello(); else cur.want = cur.yaw + clamp(spin * 9, -1.5, 1.5); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', e => { if (!cur) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { cur.want += e.key === 'ArrowLeft' ? -.6 : .6; e.preventDefault(); } if (e.key === 'Enter' || e.key === ' ') { cur.hello(); e.preventDefault(); } });
}
function stageOff() { stand.geometry.dispose(); stand.material.dispose(); cv.remove(); R.dispose(); R.forceContextLoss(); R = cv = scene = cam = stand = null; }
const apart = f => { const o = [U.bend.value, U.night.value, U.wind.value], c = U.focus.value.clone(), z = U.air?.value.z; if (U.air) U.air.value.z = 0; U.bend.value = 0; U.night.value = 0; U.focus.value.set(0, 0, 0); try { f(); } finally { [U.bend.value, U.night.value, U.wind.value] = o; U.focus.value.copy(c); if (U.air) U.air.value.z = z; } }; // the world outside keeps its own settings
const aim = (y, h, asp) => { cam.aspect = asp; const d = h / 2 / Math.tan(cam.fov * Math.PI / 360) / Math.min(1, asp * 1.25); cam.position.set(0, y + d * .1, d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); };
// a live figure in a box; onGone runs when the box has left the page
function viewer(box, avatar, hey, onGone) {
  let me, raf = 0, last = 0, time = 0, W = 0, H = 0, live = false; const v = { yaw: 0, want: 0, drag: false, jobs: [], get me() { return me; },
    hello() { if (!me) return; me.wave = 1.5; hey?.(); },
    build(react) { const old = me; me = person({ name: '我', avatar: avatar() }); scene.add(me.root); old?.dispose(); me.root.rotation.y = v.yaw; if (react === 'wave') me.wave = 1.3; else if (react) { me.react(react, react === 'surprise' ? .8 : 1.1); me.squash = CALM ? 1 : .82; } },
    start(react) { if (!live) { live = true; users++; } stageOn(); if (cur && cur !== v) cur.pause(); cur = v; v.drag = false; box.append(cv); W = H = 0; v.build(react); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    pause() { cancelAnimationFrame(raf); me?.dispose(); me = null; v.jobs = []; if (cur === v) cur = null; }, stop() { v.pause(); if (live) { live = false; if (--users === 0) stageOff(); } } };
  function frame(now) {
    if (!box.isConnected) return onGone(); raf = requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0, .05); last = now; time += dt; const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(w, h); } if (!v.drag) v.yaw = lerp(v.yaw, v.want + (CALM ? 0 : Math.sin(time * .55) * .38), 1 - Math.exp(-dt * 6));
    apart(() => { const t0 = performance.now(); while (v.jobs.length && performance.now() - t0 < 12) shoot(v.jobs.shift()); me.root.rotation.y = v.yaw; me.update(dt, time); aim(.96, 2.62, W / H); R.render(scene, cam); });
  }
  function shoot([el, a, view]) { // little pictures: the player's own figure wearing the choice
    if (!el.isConnected) return; const key = view + same(a); let c = pics.get(key); if (!c) { const n = Math.min(cv.width, cv.height, view === 'full' ? 260 : 150), q = R.getPixelRatio(), p = person({ name: '我', avatar: a }), [y, h, t] = VIEW[view]; p.root.rotation.y = t; p.blink = 9; scene.add(p.root); me.root.visible = stand.visible = false; p.update(.0001, 1); aim(y, h, 1); R.setScissorTest(true); R.setScissor(0, 0, n / q, n / q); R.setViewport(0, 0, n / q, n / q); R.clear(); R.render(scene, cam); c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(cv, 0, cv.height - n, n, n, 0, 0, n, n); R.setScissorTest(false); R.setViewport(0, 0, W, H); p.dispose(); me.root.visible = stand.visible = true; pics.set(key, c); if (pics.size > 220) pics.delete(pics.keys().next().value); }
    el.width = el.height = c.width; el.getContext('2d').drawImage(c, 0, 0); el.classList.add('on'); }
  return v;
}

/* ---------- the full wardrobe ---------- */
// ctx: { S, save, progress, sfx, toast, onChange(avatar) after closing with a change, pause(on) while open }
export function initWardrobe(ctx) {
  let { S, save } = ctx; const tap = k => { try { ctx.sfx?.[k || 'tap']?.(); } catch { } }, prog = () => { try { return ctx.progress?.() || {}; } catch { return {}; } };
  const has = (k, v) => !LOCK[k + ':' + v] || S.unlocked.includes(k + ':' + v), legal = a => { for (const k of ['hat', 'bag']) if (!has(k, a[k])) a[k] = 'none'; return a; };
  function check(quiet) { const p = prog(), got = Object.keys(LOCK).filter(k => !S.unlocked.includes(k) && (p[LOCK[k][0]] || 0) >= LOCK[k][1]); if (got.length) { S.unlocked.push(...got); save?.(); if (!quiet) { const n = got.map(k => { const [a, b] = k.split(':'); return ZH[a][OPT[a].indexOf(b)]; }).join('、'); ctx.toast?.(`得到新装扮：${n}`, '打开衣柜就能换上。'); } } return got; }
  function mend() { S.avatar = fixAvatar(S.avatar, S.look); S.outfits = [0, 1, 2].map(i => Array.isArray(S.outfits) && isObj(S.outfits[i]) ? fixAvatar(S.outfits[i]) : null); S.unlocked = Array.isArray(S.unlocked) ? [...new Set(S.unlocked.filter(k => typeof k === 'string' && k in LOCK))] : []; check(true); legal(S.avatar); S.outfits.forEach(a => a && legal(a)); }
  mend();
  let host, view, undo = [], start = '', bubT, blurT, cheer = 0, after = null;
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)], bubble = (t, ms = 1900) => { const b = $('.wd-say'); b.textContent = t; b.classList.add('on'); clearTimeout(bubT); bubT = setTimeout(() => b.classList.remove('on'), ms); };
  function set(ch, react) { const b = same(S.avatar); Object.assign(S.avatar, ch); if (same(S.avatar) === b) return; undo.push(b); if (undo.length > 40) undo.shift(); save?.(); view.build(react || ['wave', 'happy', 'happy'][cheer++ % 3]); if (cheer % 4 === 1) bubble(CHEER[(cheer >> 2) % CHEER.length]); marks(); }
  function marks() { $$('[data-k]').forEach(b => { const on = String(S.avatar[b.dataset.k]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); $('.wd-undo').disabled = !undo.length; }
  function dice() { const r = n => Math.floor(Math.random() * n), a = {}; for (const k in NUM) a[k] = r(NUM[k]); for (const k in IDS) { const l = IDS[k].filter(v => has(k, v)); a[k] = l[r(l.length)]; } a.mark = r(4) ? 0 : 1; if (r(3)) a.glasses = 'none'; if (r(2)) a.hat = 'none'; if (a.lowC === a.topC) a.lowC = (a.topC + 5) % CL; return a; }
  function refresh() { view.jobs = $$('canvas[data-pic]').map(c => { const [k, v, w] = c.dataset.pic.split('|'), a = S.avatar; if (k === 'fit') return [c, S.outfits[v], w]; const o = { ...a, [k]: k in NUM ? +v : v };
    if (k === 'hair' || k === 'hairC') { if (a.hat !== 'none') o.hat = 'none'; } if (['eyes', 'brow', 'mark'].includes(k)) o.glasses = 'none'; if (k === 'hatC' && a.hat === 'none') o.hat = 'cap'; if (k === 'bagC' && a.bag === 'none') o.bag = 'pack'; if (k === 'bottom' || k === 'lowC') { if (a.outfit === 'dress') o.outfit = 'tee'; } if (k === 'outfit' || k === 'topC') o.bag = 'none'; return [c, o, w]; }); }
  function page(i) {
    $$('.wd-tabs button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; }); const [, turn, rows] = TABS[i], box = $('.wd-picks'), p = prog(); view.want = turn + Math.round((view.yaw - turn) / 6.2832) * 6.2832; box.innerHTML = ''; box.scrollTop = 0;
    for (const [title, k, pal, cam] of rows || []) {
      const h = document.createElement('h3'), g = document.createElement('div'); h.textContent = title; g.className = 'wd-grid' + (pal ? ' small' : ''); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', title); box.append(h, g);
      if (k === 'bottom' && S.avatar.outfit === 'dress') { const n = document.createElement('p'); n.className = 'wd-note'; n.textContent = '现在穿着连衣裙，换别的上衣才看得到裤子和裙子。'; h.after(n); }
      (pal ? PAL[pal] : OPT[k]).forEach((c, j) => { const val = pal ? j : c, name = !pal ? ZH[k][j] : pal === 'skin' ? '肤色' + (j + 1) : pal === 'hair' ? ZH.hairC[j] : ZH.cloth[j], b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.dataset.v = val; b.setAttribute('role', 'radio'); b.innerHTML = `<canvas data-pic="${k}|${val}|${cam}" width="8" height="8"></canvas><span>${pal ? `<i style="background:${c}"></i>` : ''}${name}</span>`; g.append(b);
        if (!pal && !has(k, val)) { const [q, n] = LOCK[k + ':' + val], c = Math.min(n, p[q] || 0); b.classList.add('lock'); b.insertAdjacentHTML('beforeend', `<b class="wd-lock" aria-hidden="true"></b><small>${NEED[q][1]} ${c} / ${n}</small><em><u style="width:${c / n * 100}%"></u></em>`); b.setAttribute('aria-label', `${name}，还没得到，要收集 ${n} ${NEED[q][0]}`); b.onclick = () => { tap('no'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); view.me.react('think', 1.6); bubble(`收集 ${n} ${NEED[q][0]}，就能得到${name}。现在有 ${c} 个。`, 3200); }; return; }
        b.onclick = () => { tap(); const ch = { [k]: val }; if ((k === 'hair' || k === 'hairC') && S.avatar.hat === 'scarf') ch.hat = 'none'; if (k === 'hatC' && S.avatar.hat === 'none') ch.hat = 'cap'; if (k === 'bagC' && S.avatar.bag === 'none') ch.bag = 'pack'; set(ch); clearTimeout(blurT); blurT = setTimeout(() => host && refresh(), 350); }; });
    }
    if (!rows) { const g = document.createElement('div'); g.className = 'wd-fits'; box.append(g); ['第一套', '第二套', '第三套'].forEach((n, j) => { const a = S.outfits[j], d = document.createElement('div'); d.innerHTML = `${a ? `<canvas data-pic="fit|${j}|full" width="8" height="8"></canvas>` : '<b class="wd-empty">空的</b>'}<h3>${n}</h3>`; const mk = (t, f, off) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.disabled = !!off; b.setAttribute('aria-label', n + '：' + t); b.onclick = f; d.append(b); }; mk('穿上', () => { tap('get'); set(legal(clone(S.outfits[j])), 'happy'); }, !a); mk(a ? '换成现在的' : '存下来', () => { tap('get'); S.outfits[j] = clone(S.avatar); save?.(); bubble(n + '存好了！'); view.me.react('happy', 1); page(6); $$('.wd-fits>div')[j].querySelector('button').focus({ preventScroll: true }); }); g.append(d); }); }
    marks(); refresh();
  }
  function back() { if (!undo.length) return; tap(); S.avatar = fixAvatar(JSON.parse(undo.pop())); save?.(); view.build('wave'); marks(); refresh(); }
  const keys = e => { if (!host) return; if (e.target !== cv) e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(); } if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); return back(); }
    if (e.key === 'Tab') { const L = $$('button:not(:disabled),canvas[tabindex]').filter(b => b.tabIndex >= 0), i = L.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === L.length - 1)) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } }
    const g = e.target.closest?.('.wd-grid,.wd-tabs'); if (g && /^Arrow/.test(e.key)) { const tabs = g.classList.contains('wd-tabs'), L = [...g.children], n = tabs ? 1 : Math.max(1, L.filter(b => b.offsetTop === L[0].offsetTop).length), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[e.key]; e.preventDefault(); const b = L[clamp(L.indexOf(document.activeElement) + d, 0, L.length - 1)]; b.focus(); if (tabs) b.click(); } };
  function open(t = 0) {
    if (host) return; ctx.pause?.(true); check(true); start = same(S.avatar); undo = []; host = document.createElement('div'); host.className = 'wd'; host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', '我的衣柜');
    host.innerHTML = `<div class="wd-stage"><h2>我的衣柜</h2><div class="wd-view"></div><div class="wd-say" role="status"></div><div class="wd-tools"><button type="button" class="wd-rnd">随机</button><button type="button" class="wd-undo">撤销</button></div></div><div class="wd-side"><div class="wd-tabs" role="tablist">${TABS.map(t => `<button type="button" role="tab">${t[0]}</button>`).join('')}</div><div class="wd-picks" role="tabpanel"></div><button type="button" class="wd-ok">完成</button></div>`; document.body.append(host);
    view = viewer($('.wd-view'), () => S.avatar, () => { tap(); bubble('你好！'); }, () => close()); $('.wd-ok').onclick = () => { tap('get'); close(); }; $('.wd-rnd').onclick = () => { tap('get'); set(dice(), 'surprise'); bubble('变！'); refresh(); }; $('.wd-undo').onclick = back; $$('.wd-tabs button').forEach((b, i) => b.onclick = () => { tap(); page(i); });
    addEventListener('keydown', keys, true); view.start('wave'); page(t); $$('.wd-tabs button')[t].focus({ preventScroll: true });
  }
  function close() { if (!host) return; removeEventListener('keydown', keys, true); clearTimeout(bubT); clearTimeout(blurT); const next = after && after(); if (!next) view.stop(); else { view.pause(); next(); view.stop(); } host.remove(); host = null; ctx.pause?.(false); if (same(S.avatar) !== start) ctx.onChange?.(S.avatar); }
  // bind: the start card runs before the game has loaded; the game then hands over its own save data and hooks
  function bind(c) { const keep = { avatar: S.avatar, outfits: S.outfits }; ctx = { ...ctx, ...c }; if (c.S && c.S !== S) { Object.assign(c.S, keep); S = c.S; save = c.save; mend(); save?.(); } if (host) ctx.pause?.(true); }
  return { open, close, check, bind, dice, set after(f) { after = f; }, get isOpen() { return !!host; }, get avatar() { return S.avatar; }, set avatar(a) { S.avatar = legal(fixAvatar(a)); save?.(); if (!host) ctx.onChange?.(S.avatar); } };
}

/* ---------- the start card: a live figure, arrows for a whole new look, 随机 and 换装 ---------- */
// Works on its own from the saved data. When the game is ready call attach({ S, save, ... }), which returns the wardrobe.
export function mountPreview(el, ctx = {}) {
  const KEY = ctx.key || 'topicatlas3d.v2', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  let own = ctx.S; if (!own) { const o = read(KEY); own = isObj(o) ? { look: Number.isInteger(o.look) ? o.look : 0, avatar: o.avatar, outfits: o.outfits, unlocked: o.unlocked } : { look: 0 }; }
  const early = () => { const o = read(KEY), sp = read('topicatlas3d.moling.v1'); return { done: isObj(o?.done) ? Object.keys(o.done).length : 0, scrolls: Array.isArray(o?.scrolls) ? o.scrolls.length : 0, spirits: Array.isArray(sp) ? sp.length : 0 }; };
  const wardrobe = initWardrobe({ progress: early, ...ctx, S: own, save: ctx.save || (() => { try { const o = read(KEY); localStorage.setItem(KEY, JSON.stringify({ ...(isObj(o) ? o : {}), avatar: own.avatar, outfits: own.outfits, unlocked: own.unlocked })); } catch { } }) });
  el.classList.add('pv'); el.innerHTML = '<div class="pv-view"></div><button type="button" class="pv-arrow l" aria-label="上一个样子"></button><button type="button" class="pv-arrow r" aria-label="下一个样子"></button><div class="pv-row"><button type="button" class="pv-rnd">随机</button><button type="button" class="pv-open">换装</button></div>';
  let gone = false, at = LOOKS.findIndex((_, i) => same(lookToAvatar(i)) === same(wardrobe.avatar)), mine = at < 0 ? clone(wardrobe.avatar) : null; // a look made by hand stays in the circle
  const view = viewer(el.querySelector('.pv-view'), () => wardrobe.avatar, null, () => dispose()), tap = k => { try { sounds?.[k || 'tap']?.(); } catch { } }; let sounds = ctx.sfx, n = 0;
  const wear = (a, how) => { tap(); wardrobe.avatar = a; view.build(how || ['wave', 'happy'][n++ % 2]); }, move = d => { const len = LOOKS.length + (mine ? 1 : 0); at = ((at < 0 ? LOOKS.length : at) + d + len) % len; wear(at === LOOKS.length ? mine : lookToAvatar(at)); };
  el.querySelector('.l').onclick = () => move(-1); el.querySelector('.r').onclick = () => move(1); el.querySelector('.pv-rnd').onclick = () => { mine = wardrobe.dice(); at = LOOKS.length; wear(mine, 'surprise'); }; el.querySelector('.pv-open').onclick = () => { tap(); wardrobe.open(); };
  wardrobe.after = () => gone ? null : () => { at = LOOKS.findIndex((_, i) => same(lookToAvatar(i)) === same(wardrobe.avatar)); if (at < 0) mine = clone(wardrobe.avatar); view.start('happy'); };
  function dispose() { if (gone) return; gone = true; wardrobe.after = null; view.stop(); el.innerHTML = ''; }
  view.start('wave');
  return { wardrobe, dispose, refresh: () => { if (!gone && cur === view) view.build(); }, attach(c) { sounds = c.sfx || sounds; wardrobe.bind(c); return wardrobe; } };
}
