// Places far from the neighbourhood are fetched after the student is in, in quiet moments, or at once when somebody asks for one.
// Until then a stand-in answers for each of them: "not active, nothing near". It stays the same object afterwards, so whoever holds it keeps working.
import { brushReady } from './core.js?v=12290001';
export function initLater({ loading, say }) {
  const L = [], pause = ms => new Promise(r => setTimeout(r, ms)); let hurry = false, run = null, done = false, last = null, passing = false;
  const idle = { active: false, near: () => null, update() { }, list: () => [], blocked: () => false, crossClear: () => true };
  // file: the path of a module; load: () => import('./x.js?v=12290001'); init: module => the real place; first: the place it is built upon
  function place(file, load, init, first) {
    const q = { file, load, init, first, real: null, mod: null, set: new Map(), tries: 0 }; L.push(q);
    const go = k => (...a) => need(() => q.real?.[k]?.(...a)), ways = { enter: go('enter'), travelBy: go('travelBy'), depart: go('depart') };
    return q.me = new Proxy({}, { get: (_, k) => { if (!q.real) return q.set.has(k) ? q.set.get(k) : k in ways ? ways[k] : idle[k]; return Reflect.get(q.real, k); },
      set: (_, k, v) => { if (q.real) return Reflect.set(q.real, k, v); q.set.set(k, v); return true; }, has: (_, k) => q.real ? k in q.real : k in idle || k in ways });
  }
  const fetchIt = q => q.mod ||= (async () => q.tries++ ? import(again(q)) : q.load())().catch(e => { q.mod = null; throw e; });
  const again = q => { const u = new URL(q.file, import.meta.url); u.search = new URL(import.meta.url).search; u.searchParams.set('r', q.tries); return u.href; }; // a file that did not arrive is asked for under a new address
  const rest = async () => { for (let t = 0; !hurry && t < 160; t += 40) await pause(40); }; // a few pictures between two places, none when somebody is waiting
  async function one(q) {
    if (q.real) return; if (q.first && !q.first().real) { q.broken = q.first().broken; throw Error('waits for ' + q.first().file); }
    for (let n = 0; ; n++) try { const m = await fetchIt(q); await brushReady; const z = q.init(m); for (const [k, v] of q.set) z[k] = v; q.real = z; try { await Promise.race([z.loaded || z.test?.ready, pause(6000)]); } catch { } return; }
      catch (e) { if (q.mod) { q.broken = e; throw e; } if (n > 1) throw e; await pause(500 + n * 1000); }
  }
  const start = () => run ||= (async () => { let ok = true;
    for (const q of L) { if (q.broken) continue; await rest(); if (hurry) for (const p of L) if (!p.real && !p.broken) fetchIt(p).catch(() => { }); try { await one(q); } catch (e) { ok = false; console.warn('later', q.file, e); if (q.broken && !q.first) setTimeout(() => { throw e; }); /* noted like any other error */ } }
    done = L.every(q => q.real || q.broken); run = null; return ok; })();
  // f runs at once when everything is here; otherwise the loading sign is shown until it is. The newest press counts
  function need(f) {
    if (done || passing) return f(); const first = !last; last = f; if (!first) return; hurry = true; loading(true, 'part'); if (run) for (const p of L) if (!p.real && !p.broken) fetchIt(p).catch(() => { });
    Promise.race([start(), pause(25000).then(() => false)]).then(ok => { const g = last; last = null; hurry = false; loading(false, 'part'); if (!ok && !done) say('warn', '有些地方还没有加载好', '连上网络后再试一次。'); passing = true; try { g(); } catch (e) { setTimeout(() => { throw e; }); } passing = false; });
  }
  const wait = f => { if (done || passing) return false; need(f); return true; }; // for a function that starts itself again: true when it has to wait
  return { place, need, wait, start: () => { if (!done) start(); }, get done() { return done; }, get waiting() { return !!last; }, part: q => L.find(p => p.file === q), list: L };
}
