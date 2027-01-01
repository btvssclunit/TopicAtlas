// A small reminder to keep one's progress safe: after 3 answers, then after every 5 more. It never covers the middle of the screen, never blocks walking, and goes away by itself.
export function initKeepSafe({ quests, S, menu, getMode, busy, sfx = {} }) {
  const KEY = 'ta3d.kept', read = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } }, mark = n => { try { localStorage.setItem(KEY, n); } catch { /* this visit only */ } last = n; };
  let last = read(), t = 0, left = 0; const have = () => Object.keys(quests._?.D?.stamps || {}).length + Object.keys(S.done || {}).length, due = n => n >= 3 && (!last || n - last >= 5);
  const el = document.createElement('div'); el.id = 'keepsafe'; el.hidden = true; el.setAttribute('role', 'status'); document.body.append(el); el.addEventListener('pointerdown', e => e.stopPropagation());
  const hide = () => { el.hidden = true; left = 0; };
  function show(n) { mark(n); left = 25; el.innerHTML = `<p>你已经找到 ${n} 个答案了。想把进度存好吗？</p><div><button type="button" class="ks-go">我的专属链接</button><button type="button" class="ks-no">以后再说</button></div>`; el.hidden = false; el.querySelector('.ks-no').onclick = () => { sfx.tap?.(); hide(); }; el.querySelector('.ks-go').onclick = () => { sfx.tap?.(); hide(); menu().open('set'); let i = 0; const go = setInterval(() => { const b = document.querySelector('[data-a="link"]'); if (b || ++i > 20) clearInterval(go); b?.click(); }, 120); }; }
  return { update(dt) { if (left) { left -= dt; if (left <= 0 || getMode() !== 'play') hide(); return; } if ((t += dt) < 3) return; t = 0; const n = have(); if (due(n) && getMode() === 'play' && !busy()) show(n); } };
}
