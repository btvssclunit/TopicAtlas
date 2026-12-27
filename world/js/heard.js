// Words are learnt from people, not picked up from the air: a word of a place counts once the student has seen it in a talk, a sign or a notice there.
// want(w, valid, take, done): w = { w, py, zh }; valid() is false after leaving; take() saves it; done() true = the place's task is finished, so the words nobody happened to say are shown too.
let L = [], fresh = [], tell = null, mode = null, wait = 0;
const OUT = '#toast,#hud,.sheet,#menu,#fbflag,.fb,script,style,.tvstamp,.tvchips,#pname,#pstate';
export function want(w, valid, take, done) { if (!L.some(o => o.w === w && o.valid())) L.push({ w, valid, take, done }); }
export function wanted() { return L.length; }
const got = o => { L.splice(L.indexOf(o), 1); o.take(); fresh.push(o.w); wait = .5; };
const read = n => { const e = n.nodeType === 3 ? n.parentElement : n; if (!e?.isConnected || e.closest(OUT)) return; const t = e.closest('p,li,h2,h3,button,[data-t]') || e, s = (t.dataset?.t || '') + t.textContent; if (s.length < 2 || s.length > 900) return; for (const o of [...L]) if (s.includes(o.w.w)) got(o); };
export function initHeard({ toast, getMode }) {
  tell = toast; mode = getMode;
  new MutationObserver(M => { if (!L.length) return; L = L.filter(o => o.valid()); if (!L.length) return; for (const m of M) { if (m.type === 'characterData') read(m.target); else m.addedNodes.forEach(read); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
  setInterval(() => { if (L.length) { L = L.filter(o => o.valid()); for (const o of [...L]) if (o.done?.()) got(o); } if (!fresh.length || mode() !== 'play' || (wait -= .3) > 0) return; const F = fresh.splice(0, 3); tell('学到新词：' + F.map(w => w.w).join('、'), F.length === 1 ? [F[0].py, F[0].zh].filter(Boolean).join('　') : F.map(w => w.zh ? `${w.w}：${w.zh}` : '').filter(Boolean).join('　'), 5600); wait = 4; }, 300);
}
