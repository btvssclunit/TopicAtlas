// What this device worked out about the land last time: heights, the painted ground, what is solid, where one can walk.
// It is only a shortcut. Another version of the game, another picture quality, a private window or a full device: everything is simply worked out again.
const BOX = 'ta3d-ready', TYPES = [Float32Array, Uint16Array, Uint8Array, Uint32Array, Int32Array, Float64Array];
export const version = new URL(import.meta.url).searchParams.get('v') || '';
const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
// mostly empty lists are kept as runs: how many empty, how many full, then the full ones
export function thin(a) { const runs = [], n = a.length; let full = 0; for (let i = 0; i < n;) { let s = i; while (i < n && !a[i]) i++; runs.push(i - s); s = i; while (i < n && a[i]) i++; runs.push(i - s); full += i - s; } const v = new a.constructor(full); for (let i = 0, k = 0, r = 0; r < runs.length; r += 2) { i += runs[r]; v.set(a.subarray(i, i + runs[r + 1]), k); i += runs[r + 1]; k += runs[r + 1]; } return { runs: Uint32Array.from(runs), v }; }
export function fatten(runs, v, into) { for (let i = 0, k = 0, r = 0; r < runs.length; r += 2) { i += runs[r]; const l = runs[r + 1]; if (l) into.set(v.subarray(k, k + l), i); i += l; k += l; } return into; }
export async function recall(key) {
  if (!version || !self.caches) return null;
  try { return await wait((async () => { const r = await (await caches.open(BOX)).match('./ready-' + key); if (!r) return null; const b = await r.arrayBuffer(), n = new Uint32Array(b, 0, 2); if (n[0] !== 0x54413344) return null; const H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n[1]))), out = { ...H.info }; for (const [k, t, at, len] of H.parts) out[k] = new TYPES[t](b, at, len); return out; })(), 4000); } catch { return null; }
}
export async function keep(key, data) {
  if (!version || !self.caches) return false;
  try { const parts = [], info = {}, L = []; for (const k in data) if (ArrayBuffer.isView(data[k])) L.push([k, data[k]]); else info[k] = data[k];
    let H, head = 0; for (let round = 0; round < 3; round++) { let at = 8 + head + 7 & ~7; parts.length = 0; for (const [k, a] of L) { parts.push([k, TYPES.indexOf(a.constructor), at, a.length]); at = at + a.byteLength + 7 & ~7; } H = new TextEncoder().encode(JSON.stringify({ info, parts })); if (H.length <= head) break; head = H.length + 24; }
    const text = new Uint8Array(head).fill(32); text.set(H); const bits = [new Uint32Array([0x54413344, head]), text]; let at = 8 + head; for (let i = 0; i < L.length; i++) { const gap = parts[i][2] - at; if (gap) bits.push(new Uint8Array(gap)); bits.push(L[i][1]); at = parts[i][2] + L[i][1].byteLength; }
    const box = await caches.open(BOX); for (const q of await box.keys()) await box.delete(q); await box.put('./ready-' + key, new Response(new Blob(bits))); return true; } catch { return false; }
}
export const forget = async () => { try { await caches.delete(BOX); } catch { } };
// the ground pictures, painted by a helper beside the game (world_paint.js); null when this device cannot do that
export function paintAside(tables) { /* tables: the lists in world.js that other files add to while they load */ return new Promise(ok => { let w, t; const end = v => { clearTimeout(t); try { w?.terminate(); } catch { } ok(v); }; try { const here = new URL(import.meta.url); w = new Worker(new URL('./world_paint.js' + here.search, here), { type: 'module' }); } catch { return end(null); } t = setTimeout(end, 45000, null); w.onerror = () => end(null); w.onmessage = e => end(e.data); w.postMessage(tables); }); }
