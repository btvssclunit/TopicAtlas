// 我的档案: the student's year and course. They only decide which syllabus tag is shown; every place and question stays open to all.
const YEAR = ['中一', '中二', '中三', '中四'], COURSE = ['G1', 'G2', 'G3', 'HCL'];
export function initProfile({ S, save, open, close, esc, sfx = {}, stats = () => [], dress }) {
  const chosen = () => COURSE.includes(S.co), line = () => chosen() ? `${S.yr || ''} ${S.co}`.trim() : S.co === 'all' ? '老师：全部课程' : '';
  // L: [course, year, unit] for every course that teaches it. A student sees one tag, a teacher every course, everybody else nothing.
  function tag(L) { if (!L?.length || !S.co) return ''; if (S.co !== 'all') { const m = L.filter(d => d[0] === S.co), d = m.find(q => q[1] === S.yr) || m[0]; return d ? `${d[1]} ${d[0]} ${d[2]}` : ''; } const m = new Map(); for (const [k, a, b] of L) m.set(a + ' ' + b, [...(m.get(a + ' ' + b) || []), k]); return [...m].map(([u, k]) => `${u}（${k.join('、')}）`).join('；'); }
  const own = L => chosen() && !!L?.some(d => d[0] === S.co && d[1] === S.yr), badge = L => { const t = tag(L); return t ? `<em class="utag${own(L) ? ' mine' : ''}">${esc(t)}</em>` : ''; };
  const chip = () => `<button class="pf-chip" data-pf><i></i>${chosen() ? `我的课程：<b>${esc(line())}</b>` : S.co === 'all' ? `<b>${esc(line())}</b>` : '选我的课程'}</button>`;
  function page(back) { const seg = (k, L, v) => `<div class="pf-seg" role="radiogroup">${L.map(([a, t]) => `<button role="radio" aria-checked="${v === a}" data-k="${k}" data-v="${a}">${t}</button>`).join('')}</div>`;
    const s = open(`<div class="top"><div><h2>我的档案</h2><p class="sub">云帆</p></div><button class="x" aria-label="关闭">×</button></div><div class="pf"><ul class="pf-n">${stats().map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join('')}</ul><h3>我的年级</h3>${seg('yr', YEAR.map(y => [y, y]), S.yr)}<h3>我的课程</h3>${seg('co', [...COURSE.map(c => [c, c]), ['all', '老师'], ['', '不显示']], S.co || '')}<p class="pf-t">选好以后，只会看到自己课程的单元。所有地方和任务，大家都可以去。</p></div><div class="row">${dress ? '<button class="alt" data-dress>换装</button>' : ''}<button data-ok>好了</button></div>`);
    s.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { sfx.tap?.(); S[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'yr' && !S.co) S.co = ''; save(); page(back); }); s.querySelector('[data-ok]').onclick = () => { sfx.tap?.(); close(); back?.(); }; s.querySelector('[data-dress]')?.addEventListener('click', () => { close(); dress(); }); return s; }
  return { tag, own, badge, chip, page, line };
}
