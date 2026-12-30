// 人物关系: who is who. Data: data/kin.json (待审), built by tools/build_kin.py. One person in the middle, the people they know around.
// People the player has not met yet stand there in grey without a name, so nothing in a quest is given away.
import { YUNFAN } from './wardrobe.js?v=12310035';
const KEY = 'topicatlas3d.kin.v1', esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// the family's faces and clothes, the same everywhere: at home, in the photo and here
export const LOOK = {
  ma: { fem: true, adult: 1, avatar: { ...YUNFAN, hair: 'layer', hairC: 1, outfit: 'tee', topC: '#d98a6a', bottom: 'trousers', lowC: '#5b6b7c', unshod: 1, shoes: 'sandal', height: 1, bag: 'none' } },
  ba: { adult: 1, avatar: { ...YUNFAN, skin: 2, hair: 'swept', hairC: 0, glasses: 'square', outfit: 'polo', topC: '#4f8f95', bottom: 'shorts', lowC: '#8a7a60', unshod: 1, shoes: 'sandal', height: 3, bag: 'none' } },
  po: { fem: true, avatar: { ...YUNFAN, hair: 'swept', hairC: 7, outfit: 'tee', topC: '#8fae8a', bottom: 'trousers', lowC: '#6d6257', unshod: 1, shoes: 'sandal', height: 1, bag: 'none' } },
  di: { avatar: { ...YUNFAN, hair: 'crop', hairC: 0, outfit: 'tee', topC: '#e9b44c', bottom: 'shorts', lowC: '#54708a', unshod: 1, shoes: 'sandal', bag: 'none' } },
  bo: { adult: 1, avatar: { ...YUNFAN, skin: 3, eyeStyle: 1, browStyle: 2, hair: 'short', hairC: 0, outfit: 'oxford', topC: '#d9a441', bottom: 'trousers', lowC: '#4f5f78', shoes: 'sneaker', height: 3, bag: 'none' } }, // 大伯 works at the port
  bm: { fem: true, adult: 1, avatar: { ...YUNFAN, skin: 2, eyeStyle: 3, browStyle: 1, hair: 'bob', hairC: 1, outfit: 'tee', topC: '#7f6aa8', bottom: 'trousers', lowC: '#5b5348', shoes: 'sneaker', height: 1, bag: 'none' } }
};
const HOME = { 妈妈: 'ma', 爸爸: 'ba', 外婆: 'po', 行远: 'di', 大伯: 'bo', 伯母: 'bm' };
export const lookOf = n => HOME[n] && LOOK[HOME[n]];
let D = null, seen = []; try { const o = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(o)) seen = o.filter(n => typeof n === 'string').slice(0, 300); } catch { /* this visit only */ }
export const loadKin = () => D ? Promise.resolve(D) : fetch('data/kin.json?v=12310035').then(r => r.json()).then(d => D = d).catch(() => null);
// somebody spoke to the player, in a chat or in a quest
export function meet(n) { if (!n || seen.includes(n)) return; seen.push(n); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* this visit only */ } }
export const genderOf = n => D?.people[n]?.g, isKin = n => !!D?.people[n];
const YF = '云帆';
export function kinPage(who, { met, groups }) {
  if (!D) return ''; const know = n => n === YF || !!D.people[n]?.home || met(n) || seen.includes(n) || (!!D.people[n]?.with && know(D.people[n].with)), P = D.people, back = p => p.home || /^(奶奶|堂弟|堂姐)$/.test(p.as) ? '家人' : /同学|好朋友/.test(p.as) ? p.as : /^刚认识/.test(p.as) ? '刚认识的学生' : '认识的学生';
  const head = n => `<span class="gm-head"><i aria-hidden="true">${esc([...n].pop())}</i><canvas class="gm-face" data-face="${esc(n)}" aria-hidden="true"></canvas></span>`, one = ([n, as]) => know(n) ? `<button type="button" data-who="${esc(n)}">${head(n)}${as === n ? '' : `<em>${esc(as)}</em>`}<b>${esc(n)}</b></button>` : `<div class="gm-no"><span class="gm-head"><i aria-hidden="true">？</i></span><em>还没认识</em></div>`;
  const tidy = L => L.sort((a, b) => know(b[0]) - know(a[0])), ring = (L, t = '') => `${t ? `<h3>${esc(t)}</h3>` : ''}<div class="gm-ring">${L.map(one).join('')}</div>`;
  if (who && who !== YF && P[who] && know(who)) { const p = P[who], L = tidy(D.links.filter(l => l[0] === who || l[1] === who).map(l => l[0] === who ? [l[1], l[2]] : [l[0], l[3]]));
    return `<div class="gm-kin"><svg aria-hidden="true"></svg><div class="gm-mid" data-mid>${head(who)}<div><b>${esc(who)}</b><p class="gm-as"><span>跟云帆的关系</span><strong>${esc(p.as)}</strong></p>${p.full ? `<p class="gm-full">全名：<b>${esc(p.full)}</b>${p.called ? `　邻居叫她“${esc(p.called)}”。` : ''}</p>` : ''}${p.job ? `<p class="gm-id">${p.age} 岁 · ${esc(p.sex)} · ${esc(p.job)}</p>` : ''}<p>${esc(p.how)}</p></div></div>${ring([[YF, back(p)], ...L])}</div>`; }
  const all = Object.keys(P).filter(know).map(n => [n, P[n].as]), G = groups(all.map(a => a[0]));
  return `<div class="gm-kin"><div class="gm-mid" data-mid>${head(YF)}<div><b>云帆</b><p class="gm-full">全名：<b>林云帆</b></p><p class="gm-id">14 岁 · 中二学生</p><p>点一个人，看看这个人是谁、认识哪些人。</p><p>跟更多人聊天，这里的人也会越来越多。</p></div></div>${G.map(([t, N]) => N.length ? ring(N.map(n => [n, P[n].as]), t) : '').join('')}</div>`;
}
// lines from the person in the middle to everyone around
export function kinLines(box) { const svg = box?.querySelector('svg'), m = box?.querySelector('[data-mid] .gm-head'); if (!svg || !m) return; const B = box.getBoundingClientRect(), z = B.width / box.offsetWidth || 1, c = e => { const r = e.getBoundingClientRect(); return [(r.x + r.width / 2 - B.x) / z, (r.y + r.height / 2 - B.y) / z]; }, a = c(m); svg.setAttribute('viewBox', `0 0 ${box.offsetWidth} ${box.offsetHeight}`);
  svg.innerHTML = [...box.querySelectorAll('.gm-ring .gm-head')].map(e => { const b = c(e), y = (a[1] + b[1]) / 2; return `<path class="${e.parentNode.dataset.who === YF ? 'me' : e.parentNode.dataset.who ? '' : 'no'}" d="M${a} C${a[0]} ${y} ${b[0]} ${y} ${b}"/>`; }).join(''); }
