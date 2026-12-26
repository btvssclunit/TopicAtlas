// 正在加载: shown whenever the picture has to wait, so that nobody thinks the game is broken.
// It also looks after a phone that takes the drawing memory away: wait, then draw again, or reopen the page where the student was.
export function initLoading({ canvas, save }) {
  const el = document.createElement('div'); el.id = 'loading'; el.setAttribute('role', 'status'); el.hidden = true; el.innerHTML = '<div class="ld-road"><i></i></div><b>正在加载<span>.</span><span>.</span><span>.</span></b><small>请等一等</small>'; document.body.append(el);
  let since = 0, calm = 0, lost = false, timer, asleep = 0; const why = new Set();
  const paint = () => { const on = why.size > 0; if (on === !el.hidden) return; el.hidden = !on; if (on) since = performance.now(); };
  function loading(on, key = 'x') { if (on) why.add(key); else why.delete(key); paint(); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; loading(true, 'gl'); try { save(); } catch { } clearTimeout(timer);
    timer = setTimeout(() => { if (!lost) return; let n = []; try { n = JSON.parse(sessionStorage.getItem('ta.again') || '[]').filter(t => Date.now() - t < 180000); } catch { } if (n.length < 2) { try { sessionStorage.setItem('ta.again', JSON.stringify([...n, Date.now()])); } catch { } location.reload(); } else { el.querySelector('b').textContent = '画面停下来了'; el.querySelector('small').textContent = '关掉别的分页，再重新打开。进度已经存好了。'; } }, 7000); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; clearTimeout(timer); calm = 0; why.add('slow'); why.delete('gl'); paint(); });
  document.addEventListener('visibilitychange', () => { asleep = performance.now(); });
  // called once a frame with the time since the last one (ms)
  loading.frame = raw => { if (performance.now() - asleep < 1500 || lost) return; if (raw > 450) { calm = 0; loading(true, 'slow'); } else if (why.has('slow')) { calm = raw < 170 ? calm + 1 : 0; if (calm > 3 && performance.now() - since > 700) loading(false, 'slow'); } };
  Object.defineProperty(loading, 'lost', { get: () => lost }); return loading;
}
