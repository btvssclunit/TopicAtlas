// The tudong of the town's Malay ladies, shaped on 云帆's head: smooth over the head, close round the face, falling over neck, shoulders and chest.
import { lerp, clamp, smooth } from './core.js?v=12310108';
const { PI, sin, cos, hypot, atan2, acos, min, max } = Math;
// The sculpted one (28 Dec 2026, after Google pictures, Codex's drawing and one Tripo run) comes with models/yunfan_hair.glb: folds across the chest, one end over the shoulder. Until that file is here, the simple one below is shown.
export const sculpted = Y => !!(Y.parts.tudung0 && Y.parts.tudung1 && Y.parts.tudung2);
// Two styles (owner's choice, 28 Dec 2026): '' a wrapped shawl, 'b' bawal. Shoulders free, one panel down the back, as in street photos in CNA and The Straits Times; Codex drew them, one Tripo run, fitted by blender/tud2_fit.py.
export const STYLES = ['b', ''], styleOf = a => STYLES.includes(a.tud) ? a.tud : STYLES[((a.hatC || 0) + (a.build || 0) + (a.topC || 0)) % 2];
function fromFile(Y, names, st = '') {
  const SK = Y.X.skull, H = Y.X.rig.head, iH = names.indexOf('head'), iC = names.indexOf('chest'), rad = (a, t) => { const u = clamp(a / Math.PI) * (SK.na - 1.001), v = clamp(t / SK.t1) * (SK.nt - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, g = (m, n) => SK.n[n * SK.na + m] / 10000; return lerp(lerp(g(i, j), g(i + 1, j), p), lerp(g(i, j + 1), g(i + 1, j + 1), p), q); };
  return [0, 1, 2].map(k => { const S = Y.parts['tudung' + st + k][0], P = [...S.P], N = [...S.N], C = [], J = [], W = [], I = [...S.I], m0 = S.P.length / 3, cs = S.C.length / m0, top = Math.max(...S.C.filter((_, i) => i % cs === 1)) || 1;
    for (const inner of [0]) for (let i = 0; i < m0; i++) { const h = clamp(S.C[i * cs + 1] / top); if (inner) for (let c = 0; c < 3; c++) { P.push(S.P[i * 3 + c] - S.N[i * 3 + c] * .005); N.push(-S.N[i * 3 + c]); } C.push(clamp(S.C[i * cs] * (inner ? .9 : 1.2), 0, 1), 0, 0); J.push(iH, iC, 0, 0); W.push(h, 1 - h, 0, 0); }
    const n0 = P.length / 3;
    const n = [40, 22, 14][k], m = [9, 5, 4][k], w = n + 1; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const az = -Math.PI + 2 * Math.PI * i / n, th = lerp(.02, .44, j / m), r = rad(Math.abs(az), th) + .002, q = [Math.sin(th) * Math.sin(az), Math.cos(th), Math.sin(th) * Math.cos(az)]; P.push(r * q[0], H + r * q[1], r * q[2]); N.push(...q); C.push(.80, 0, 0); J.push(iH, iC, 0, 0); W.push(1, 0, 0, 0); } // the inner cap: never a gap at the forehead
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = n0 + j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, c, b, b, c, d); }
    return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), J: new Uint16Array(J), W: new Float32Array(W), I: new Uint16Array(I), n: P.length / 3 }; });
}
export function tudong(Y, names, st = '') {
  if (sculpted(Y)) return Object.assign(fromFile(Y, names, Y.parts['tudung' + st + 0] ? st : ''), { fit: 1 });
  const X = Y.X, H = X.rig.head, SK = X.skull, NA = SK.na, NT = SK.nt, iH = names.indexOf('head'), iC = names.indexOf('chest');
  const rad = (a, t) => { const u = clamp(a / PI) * (NA - 1.001), v = clamp(t / SK.t1) * (NT - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, g = (m, n) => SK.n[n * NA + m] / 10000; return lerp(lerp(g(i, j), g(i + 1, j), p), lerp(g(i, j + 1), g(i + 1, j + 1), p), q); };
  const TR = X.trunk, girth = y => { let k = 1; while (k < TR.length - 1 && TR[k][1] < y) k++; const a = TR[k - 1], b = TR[k], t = clamp((y - a[1]) / (b[1] - a[1])); return [5, 6, 7].map(c => lerp(a[c], b[c], t)); };
  const T0 = 2.12, HEM = [.845, .90, .83], open = th => { const q = (th - 1.44) / .66; return q * q >= 1 ? 0 : .98 * Math.pow(1 - q * q, .5); }; // half width of the opening for the face
  const onHead = (az, th) => { const a = Math.abs(az), ear = .034 * Math.exp(-(((a - 1.6) / .5) ** 2 + ((th - 1.65) / .42) ** 2)), r = rad(a, th) + .034 + ear + .012 * smooth(1.4, 2.6, a) * sin(clamp(th / 2.1) * PI); return [r * sin(th) * sin(az), H + r * cos(th), r * sin(th) * cos(az)]; };
  const make = (n, m1, m2, more = 0) => { const P = [], N = [], C = [], J = [], W = [], I = [], rows = m1 + m2, w = n + 1;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { let p, k = 1; const u = i / n; // round the back from one edge of the opening to the other
      if (j <= m1) { const th = .02 + (T0 - .02) * j / m1, e = open(th), az = lerp(e, 2 * PI - e, u), a = az > PI ? az - 2 * PI : az; p = onHead(a, th); const edge = smooth(.05, .5, e) * smooth(.10, 0, Math.min(u, 1 - u)); if (edge) { const s = 1 - .115 * edge; p[0] *= s; p[1] = H + (p[1] - H) * s; p[2] *= s; } }
      else { const t = (j - m1) / m2, a0 = u * 2 * PI, a = a0 > PI ? a0 - 2 * PI : a0, s = onHead(a, T0), c = cos(a), hem = lerp(HEM[1], c > 0 ? HEM[0] : HEM[2], Math.abs(c) ** 1.5), y = lerp(s[1], hem, t), g = girth(y), out = .022 + .026 * t + more * t + .007 * sin(a * 7 + 1) * t * t, shoulder = smooth(1.13, 1.0, y) * .062, gx = (g[0] + out + shoulder) * Math.sign(sin(a)) * Math.abs(sin(a)) ** .86, gz = c > 0 ? c * (g[1] + out + .012) : c * (g[2] + out + .008), q = smooth(0, .62, t); p = [lerp(s[0], gx, q), y, lerp(s[2], gz, q)]; if (y > 1.03) { const nk = .148; const r = hypot(p[0], p[2]) || 1; if (r < nk) { p[0] *= nk / r; p[2] *= nk / r; } } k = 1 - smooth(0, .55, t); }
      P.push(...p); C.push(lerp(.9, 1, smooth(.86, 1.05, p[1])), 0, 0); J.push(iH, iC, 0, 0); W.push(k, 1 - k, 0, 0); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, c, b, b, c, d); }
    const M = new Float32Array(P.length); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const e of [a, b, c]) for (let k = 0; k < 3; k++) M[e + k] += q[k]; }
    { const e = (m1 >> 1) * w + (n >> 1), s = M[e * 3] * P[e * 3] + M[e * 3 + 2] * P[e * 3 + 2]; if (s < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; for (let i = 0; i < M.length; i++) M[i] = -M[i]; } }
    for (let j = 0; j <= rows; j++) if (j > m1 || !open(.02 + (T0 - .02) * j / m1)) { const a = j * w * 3, b = (j * w + n) * 3; for (let k = 0; k < 3; k++) M[a + k] = M[b + k] = M[a + k] + M[b + k]; } // no seam under the chin
    for (let i = 0; i < M.length; i += 3) { const l = hypot(M[i], M[i + 1], M[i + 2]) || 1; N.push(M[i] / l, M[i + 1] / l, M[i + 2] / l); } for (let i = 0; i <= n; i++) { N[i * 3] = 0; N[i * 3 + 1] = 1; N[i * 3 + 2] = 0; }
    // the inner cap: a band over the forehead and one under the chin, so that there is never a gap between the cloth and the face
    const band = (t0, t1, m, off) => { const at = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const az = -PI + 2 * PI * i / n, th = lerp(t0, t1, j / m), r = rad(Math.abs(az), th) + off, q = [sin(th) * sin(az), cos(th), sin(th) * cos(az)]; P.push(r * q[0], H + r * q[1], r * q[2]); N.push(...q); C.push(.84, 0, 0); J.push(iH, iC, 0, 0); W.push(1, 0, 0, 0); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at + j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, c, b, b, c, d); } };
    band(.02, .98, more ? 6 : 10, .012 + more * .4);
    return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), J: new Uint16Array(J), W: new Float32Array(W), I: new Uint16Array(I), n: P.length / 3 }; };
  return [make(48, 22, 14), make(24, 14, 7, .014), make(14, 8, 4, .03)];
}
