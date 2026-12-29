// Opening a personal link (…/world/#go=CODE) puts that progress on this device before the game starts. The code after # never leaves the browser.
import { openSave, join } from './menu.js?v=12291517';
const MAIN = 'topicatlas3d.v2', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export function carry(hash = location.hash) {
  const m = /^#go=(.+)$/.exec(hash); if (!m) return ''; let code = m[1]; try { code = decodeURIComponent(code); } catch { } const got = openSave(code); let ok = 'bad';
  if (got) { const was = {}, mine = read(MAIN), fresh = !Object.keys(mine?.heard || {}).length && !Object.keys(mine?.done || {}).length; try { for (const k in got.data) { was[k] = localStorage.getItem(k); const o = read(k), b = got.data[k], j = join(o, b); if (k === MAIN && fresh) for (const q of ['avatar', 'stream', 'look', 'pos']) if (b?.[q] != null) j[q] = b[q]; localStorage.setItem(k, JSON.stringify(j)); } ok = 'ok'; } catch { for (const k in was) { try { was[k] === null ? localStorage.removeItem(k) : localStorage.setItem(k, was[k]); } catch { } } } }
  history.replaceState(null, '', location.pathname + location.search); return ok;
}
window.__carried = carry(); addEventListener('hashchange', () => { if (/^#go=/.test(location.hash) && carry() === 'ok') { Storage.prototype.setItem = () => { }; location.reload(); } });
