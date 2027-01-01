// A vest cut out of the shirt it is worn over (1 Jan 2027, owner: the safety vest must close at the sides). Same cloth, a little further out, so it fits every body.
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function cutVest(sh, arms, out = .015) { return sh.map(m => m && cut(m, arms, out)); }
function cut(m, arms, out) {
  const KEYS = ['P', 'N', 'C'].concat(m.O ? ['O'] : []), Q = { P: [], N: [], C: [], O: [], J: [], W: [] }, share = [];
  const push = i => { for (const k of KEYS) for (let q = 0; q < 3; q++) Q[k].push(m[k][i * 3 + q]); let s = 0; for (let q = 0; q < 4; q++) { const w = m.W[i * 4 + q]; Q.J.push(m.J[i * 4 + q]); Q.W.push(w); if (w && arms.has(m.J[i * 4 + q])) s += w; } share.push(s); };
  for (let i = 0; i < m.n; i++) push(i);
  let I = Array.from(m.I);
  const clip = f => { const F = share.map((_, i) => f(Q.P[i * 3], Q.P[i * 3 + 1], Q.P[i * 3 + 2], share[i])), seen = new Map(), I2 = [];
    const mid = (a, b) => { const key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) return seen.get(key); const t = F[a] / (F[a] - F[b]), n = share.length; for (const k of KEYS) for (let q = 0; q < 3; q++) Q[k].push(Q[k][a * 3 + q] + (Q[k][b * 3 + q] - Q[k][a * 3 + q]) * t); const c = t < .5 ? a : b; for (let q = 0; q < 4; q++) { Q.J.push(Q.J[c * 4 + q]); Q.W.push(Q.W[c * 4 + q]); } share.push(share[c]); F.push(0); seen.set(key, n); return n; };
    for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], p = []; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (F[a] >= 0) p.push(a); if ((F[a] >= 0) !== (F[b] >= 0)) p.push(mid(a, b)); } for (let k = 2; k < p.length; k++) I2.push(p[0], p[k - 1], p[k]); } I = I2; };
  clip((x, y, z, s) => Math.min(.152 + .05 * S(.86, .80, y) - Math.abs(x), (.55 - s) * .2)); // armholes; below them the cloth goes all the way round
  clip((x, y, z) => z < .0 ? 1 : Math.abs(x) - .009 - .5 * Math.max(0, y - .895)); // open in front, with a V at the neck
  const use = new Map(), R = { n: 0, I: [], P: [], N: [], C: [], J: [], W: [] }; if (m.O) R.O = [];
  for (const i of I) { if (!use.has(i)) { use.set(i, R.n++); for (const k of KEYS) for (let q = 0; q < 3; q++) R[k].push(Q[k][i * 3 + q] + (k === 'P' ? Q.N[i * 3 + q] * out : 0)); for (let q = 0; q < 4; q++) { R.J.push(Q.J[i * 4 + q]); R.W.push(Q.W[i * 4 + q]); } } R.I.push(use.get(i)); }
  const o = { ...m, n: R.n, I: new Uint32Array(R.I) }; for (const k of KEYS) o[k] = new Float32Array(R[k]); o.J = new (m.J.constructor)(R.J); o.W = new (m.W.constructor)(R.W); return o;
}
