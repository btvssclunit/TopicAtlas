// 植物图鉴: stand beside a plant, look closely, answer one question, collect the page. Pictures are drawn from the same shapes as the plants in the world.
import { T } from './core.js?v=01011538';
import { FLORA, SHRUBS, planted } from './flora.js?v=01011538';

const KEY = 'topicatlas3d.plants.v1', PALM = new Set(['royal', 'macarthur', 'coco']);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const web = u => /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';

export function initPlantbook(ctx) {
  const { renderer, pos, open, sfx = {}, say, puff, calm, getMode } = ctx, found = {}, book = new Map(), pics = {}; let spots = null, wait = 1, order = [];
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k in o) if (o[k] === 1 || o[k] === 2) found[k] = o[k]; } catch { /* private mode: finds last for this visit */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(found)); } catch { /* as above */ } };
  const ready = fetch('data/flora.json?v=01011538').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => { for (const p of d.plants) if (FLORA[p.id]) book.set(p.id, p); order = [...book.keys()]; }).catch(e => console.warn('plantbook', e));
  const all = () => { if (!spots && book.size) { spots = []; for (const id of order) for (const [x, z, s] of planted[id] || []) spots.push({ id, x, z, r: SHRUBS.has(id) ? 1.7 : 2 + .45 * s }); } return spots || []; };
  const closest = (reach, ok = () => true) => { let best = null, k = 1; for (const s of all()) { const d = Math.hypot(s.x - pos.x, s.z - pos.z) / (reach || s.r); if (d < k && ok(s)) { k = d; best = s; } } return best; };
  const count = () => order.filter(id => found[id]).length, nearby = r => all().filter(s => Math.hypot(s.x - pos.x, s.z - pos.z) < r);

  /* ---------- a small portrait of the plant, drawn once ---------- */
  function pic(id) {
    if (pics[id] !== undefined) return pics[id]; const n = 256; let url = '';
    try {
      const geo = FLORA[id]().geometry(), mat = new T.MeshLambertMaterial({ vertexColors: true }), sc = new T.Scene(), c = geo.boundingSphere, sun = new T.DirectionalLight('#fff2d8', 2.3), cam = new T.PerspectiveCamera(26, 1, .1, 100), rt = new T.WebGLRenderTarget(n, n, { samples: 4 });
      sun.position.set(3, 6, 5); sc.add(new T.Mesh(geo, mat), sun, new T.HemisphereLight('#ffffff', '#b9cf9a', 1.7)); const d = c.radius / Math.sin(.227) * .92; cam.position.set(c.center.x + d * .22, c.center.y + d * .14, c.center.z + d * .96); cam.lookAt(c.center);
      const was = renderer.getRenderTarget(), col = renderer.getClearColor(new T.Color()), al = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam);
      const px = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.shadowMap.autoUpdate = au;
      const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n), srgb = v => { v /= 255; return 255 * (v < .0031 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (y * n + x) * 4, b = ((n - 1 - y) * n + x) * 4, k = px[b + 3]; for (let i = 0; i < 3; i++) im.data[a + i] = k ? srgb(Math.min(255, px[b + i] * 255 / k)) : 0; im.data[a + 3] = k; }
      g.putImageData(im, 0, 0); url = cv.toDataURL('image/png'); geo.dispose(); mat.dispose(); rt.dispose();
    } catch (e) { console.warn('plant picture', id, e); }
    return pics[id] = url;
  }
  const img = (id, name) => { const u = pic(id); return u ? `<img src="${u}" alt="${esc(name)}">` : ''; };
  const link = p => { const u = web(p.url); return u ? `<a class="pb-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${p.sourceType === '官方' ? '国家公园局网页（英文）' : p.source === '维基数据' ? '维基数据网页' : '维基百科网页'}<span>在新分页打开</span></a>` : ''; };
  const head = (h, sub) => `<div class="top"><div><h2>${h}</h2>${sub}</div><button class="x" aria-label="关闭">×</button></div>`;

  /* ---------- one plant ---------- */
  function card(id, fromList) {
    const p = book.get(id); if (!p) return; const fresh = !found[id]; if (fresh) { found[id] = 1; save(); sfx.get?.(); } else sfx.tap?.();
    const opts = p.question.options.map((t, i) => ({ t, ok: i === p.question.answer })).sort(() => Math.random() - .5);
    const s = open(head(esc(p.name), `<p class="pb-py">${esc(p.pinyin)}</p>`) + `<div class="pb-main"><div class="pb-pic">${img(id, p.name)}${fresh ? '<b>新发现</b>' : ''}</div><div><p class="pb-en" lang="en">${esc(p.en)}<i>${esc(p.scientific)}</i></p>${p.observe.map(t => `<p class="pb-ob">${esc(t)}</p>`).join('')}${p.others?.length ? `<p class="pb-aka">也叫：${esc(p.others.join('、'))}</p>` : ''}</div></div>
      <p class="q pb-q">${esc(p.question.ask)}</p><div class="opts one pb-opts">${opts.map(o => `<button>${esc(o.t)}</button>`).join('')}</div><p class="hint" role="status">${found[id] === 2 ? '这一页已经完成了，也可以再答一次。' : ''}</p>${link(p)}<div class="row"><button class="alt read">朗读</button><button class="alt book">图鉴 ${count()} / ${order.length}</button><button class="ok">${fromList ? '返回图鉴' : '继续走走'}</button></div>`), hint = s.querySelector('.hint');
    s.querySelectorAll('.pb-opts button').forEach((b, i) => b.onclick = () => { if (opts[i].ok) { b.classList.add('good'); s.querySelectorAll('.pb-opts button').forEach(o => o.disabled = true); hint.textContent = '看得真仔细！这一页完成了。'; found[id] = 2; save(); sfx.good ? sfx.good() : sfx.get?.(); s.querySelector('.ok').focus({ preventScroll: true }); } else { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); b.disabled = true; hint.textContent = '再看看图，也再读一读上面的句子。'; sfx.bad?.(); } });
    s.querySelector('.read').onclick = () => say?.(`${p.name}。${p.observe.join('')}`, 'f'); s.querySelector('.book').onclick = () => list(); s.querySelector('.ok').onclick = () => fromList ? list() : ctx.close();
  }

  /* ---------- the whole book ---------- */
  function list() {
    if (!order.length) return ready.then(() => order.length && list()); const n = count(), done = order.filter(id => found[id] === 2).length;
    const s = open(head('植物图鉴', `<p class="sub">找到了 ${n} / ${order.length} 种植物，答对了 ${done} 题。走近一棵树或一丛花，就能看一看。</p>`) + `<i class="bar"><i style="width:${order.length ? n / order.length * 100 : 0}%"></i></i><div class="pb-list">${order.map(id => { const p = book.get(id); return found[id] ? `<div class="pb-item"><button data-plant="${id}">${img(id, p.name)}<span><b>${esc(p.name)}</b><small>${esc(p.pinyin)}</small><small lang="en">${esc(p.en)}</small>${found[id] === 2 ? '<em>完成</em>' : ''}</span></button>${link(p)}</div>` : `<div class="pb-item off"><span class="pb-q0">?</span><span><b>还没找到</b><small lang="en">${esc(p.en)}</small><small>${esc([...new Set((p.specimens || []).map(q => q.region))].slice(0, 2).join('、'))}</small></span></div>`; }).join('')}</div>`, 1);
    s.querySelectorAll('[data-plant]').forEach(b => b.onclick = () => card(b.dataset.plant, true));
  }

  return {
    ready, list, card, get found() { return { ...found }; }, get total() { return order.length; }, get count() { return count(); },
    near(all) { if (all) for (const s of nearby(16)) all.push([s.x, s.z, s.r, { label: book.get(s.id).name, kind: 'leaf', run: () => card(s.id) }]); const s = closest(0); if (!s) return null; const id = s.id, name = book.get(id).name; return { label: found[id] ? `再看看 · ${name}` : SHRUBS.has(id) ? id === 'bougain' || id === 'orchid' ? '看看这丛花' : '看看这株植物' : id === 'traveller' ? '看看这株植物' : '看看这棵树', run: () => card(id) }; },
    // a few drifting glints over the nearest plant not yet in the book
    update(dt) { if (calm || !puff || getMode?.() !== 'play' || (wait -= dt) > 0) return; wait = .7; const s = closest(10, q => !found[q.id]); if (!s) return; const a = Math.random() * 6.283; puff(s.x + Math.cos(a) * .9, ctx.W.groundAt(s.x, s.z) + .7 + Math.random() * 1.2, s.z + Math.sin(a) * .9, { vy: .35, l: 1.8, s: .1, c: new T.Color('#fff2a8'), sw: .4 }); }
  };
}
