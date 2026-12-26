// Characters: one soft skinned mesh, one painted face and one contact shadow each (3 draws). Movement is done in code.
// makePerson({ name, g }) picks a look from the name; makePerson({ avatar: {...} }) sets any part of it by hand (see OPT and PAL).
import { T, G, Paint, MAT, soft, lerp, clamp, smooth, rnd, reseed } from './core.js?v=12260953';
const RM = 2147483647n, seedNow = () => { const n = Number(BigInt(Math.round(rnd() * 2147483647)) * 1407677000n % RM); reseed(n); return n; }; // the shared random numbers also lay out the world, so put them back after use
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };

/* ---------- everything that can be chosen; nothing is tied to gender ---------- */
export const PAL = {
  skin: ['#ffe6d3', '#ffdcc0', '#f7c9a3', '#e8b186', '#d39a6c', '#b67a50', '#925a3b', '#6e422d'],
  hair: ['#2b2a30', '#3a2d2b', '#5b4034', '#8a5a3a', '#c08a4e', '#a8452f', '#4a5a86', '#b9b5b2'],
  cloth: ['#fffaf0', '#e2604d', '#ef8f5b', '#f4bf4b', '#7dbb63', '#3f8f6d', '#4fb0b0', '#5a9fd0', '#3f5f8a', '#b59be0', '#f6a6b4', '#a8574b', '#8a6f5a', '#4b4a55']
};
export const OPT = {
  hair: ['short', 'swept', 'crop', 'spiky', 'curly', 'bob', 'long', 'wavy', 'pony', 'twin', 'bun', 'braid'], eyes: [0, 1, 2, 3, 4, 5], brow: [0, 1, 2, 3], mark: [0, 1], glasses: ['none', 'round', 'square'],
  outfit: ['uniform', 'tee', 'polo', 'hoodie', 'sports', 'dress', 'baju', 'cheong', 'kurta'], bottom: ['shorts', 'trousers', 'skirt', 'long'], shoes: ['sneaker', 'school', 'sandal', 'boot'],
  bag: ['none', 'pack', 'sling', 'basket', 'drum'], hat: ['none', 'cap', 'scarf', 'straw', 'crown', 'ink']
};
const col = (v, p) => typeof v === 'string' ? v : PAL[p][v] ?? PAL[p][0];

/* ---------- face atlas: rows 0 to 5 eye styles, row 6 mouths, row 7 brows and cheeks ---------- */
let faceMat, discMat, discGeo, rigMat;
const MOUTH = { smile: 0, talk: 1, laugh: 2, oh: 3, hmm: 4, small: 5 };
function faces() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; const INK = '#33282b';
  const cell = (x, y, f, w = 1) => { g.save(); g.translate(x * 128 + 64 * w, y * 128 + 64); f(); g.restore(); }, oval = (x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }, line = (w, s, ...p) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
  const EYE = [ // [half width, half height, iris colour or none, lid, lashes]
    [36, 48], [46, 37, '#7a4a2c', 1], [25, 28], [43, 50, '#2f7f86', 0, 1], [35, 47, '#5b3a2c', 0, 2], [42, 36, '#4d6b4a', 2]];
  EYE.forEach(([a, b, iris, lid, lash], r) => { for (const s of [-1, 1]) { const i = s > 0 ? 1 : 0;
    const eye = (k, small) => { if (iris) { g.save(); g.beginPath(); g.ellipse(0, 0, a * k, b * k, 0, 0, 7); g.fillStyle = '#fffdf8'; g.fill(); g.clip(); const w = small ? .5 : .78; const q = g.createLinearGradient(0, -b, 0, b); q.addColorStop(0, INK); q.addColorStop(.45, iris); q.addColorStop(1, iris); oval(0, 2, Math.min(a, b) * w, b * (w + .1), q); oval(0, 0, a * w * .5, b * w * .55, INK); g.restore(); if (lid !== 2) { g.save(); g.scale(s, 1); g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.ellipse(0, 0, a * k, b * k, 0, Math.PI * 1.04, Math.PI * 1.98); g.stroke(); g.restore(); } }
      else if (small) { oval(0, 0, a * 1.12, b * 1.05, '#fffdf8'); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, a * 1.12, b * 1.05, 0, 0, 7); g.stroke(); oval(0, 0, a * .55, b * .55, INK); } else oval(0, 0, a, b, INK);
      const m = Math.min(a, b); oval(-m * .3, -b * .42, m * .3, m * .36, '#fff'); oval(m * .3, b * .32, m * .13, m * .13, 'rgba(255,255,255,.9)'); };
    const lashes = y => { if (!lash) return; g.save(); g.scale(s, 1); for (let k = 0; k <= lash; k++) line(6, INK, a * (.72 + k * .1), -b * .62 + k * 15 + y, a * .95 + 3, -b * .7 + k * 15 + y - 2, a + 13, -b * .78 + k * 15 + y - 6); g.restore(); };
    cell(i, r, () => { eye(1); lashes(0); if (lid === 2) { g.globalCompositeOperation = 'destination-out'; g.fillRect(-60, -60, 120, 44); g.globalCompositeOperation = 'source-over'; line(10, INK, -a - 2, -14, 0, -19, a + 2, -14); } });
    cell(2 + i, r, () => { line(9, INK, -a * .85, 2, 0, 16, a * .85, 2); lashes(b * .75); });
    cell(4 + i, r, () => { line(10, INK, -a * .9, 14, 0, -30, a * .9, 14); lashes(b * .3); });
    cell(6 + i, r, () => { g.scale(Math.min(1.1, 50 / b), Math.min(1.1, 50 / b)); eye(1, 1); lashes(0); }); } });
  const lip = '#8c4038', open = (w, h, y) => { g.fillStyle = '#8f3a38'; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + 7, w, y); g.quadraticCurveTo(w * .95, y + h, 0, y + h); g.quadraticCurveTo(-w * .95, y + h, -w, y); g.fill(); g.save(); g.clip(); oval(0, y + h, w * .62, h * .42, '#f0938a'); g.fillStyle = '#fffaf2'; g.fillRect(-w * .7, y - 2, w * 1.4, h * .2 + 4); g.restore(); };
  cell(0, 6, () => line(9, lip, -26, -6, 0, 20, 26, -6)); cell(1, 6, () => open(24, 36, -14)); cell(2, 6, () => open(38, 48, -18)); cell(3, 6, () => { oval(0, 2, 17, 22, '#8f3a38'); oval(0, 12, 9, 7, '#f0938a'); }); cell(4, 6, () => line(9, lip, -20, 6, 4, -8, 22, 0)); cell(5, 6, () => open(17, 20, -8));
  cell(0, 7, () => line(15, '#fff', -36, 8, 0, -16, 36, 8)); cell(1, 7, () => line(24, '#fff', -36, 2, 0, -6, 36, 4)); cell(2, 7, () => line(8, '#fff', -40, 12, 0, -24, 40, 10)); cell(3, 7, () => line(22, '#fff', -14, 2, 0, -4, 14, 2));
  for (const f of [0, 1]) cell(4 + f * 2, 7, () => { for (const s of [-1, 1]) { g.save(); g.translate(s * 82, 6); g.scale(1, 1.25); const r = g.createRadialGradient(0, 0, 2, 0, 0, 34); r.addColorStop(0, 'rgba(242,110,100,.5)'); r.addColorStop(1, 'rgba(242,110,100,0)'); g.fillStyle = r; g.fillRect(-36, -36, 72, 72); g.restore(); if (f) for (const [x, y] of [[58, -12], [74, -20], [90, -8], [66, 8], [82, 12]]) oval(s * x, y, 4.2, 5.4, 'rgba(120,66,40,.6)'); } }, 2);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(52,58,34,.42)'); r.addColorStop(1, 'rgba(52,58,34,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64);
  discMat = soft({ disc: 1 }, { vertexColors: false, map: new T.CanvasTexture(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); discGeo = new T.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2);
  faceMat = soft({ face: 1, plain: 1 }, { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); rigMat = soft({ plain: 1, rig: 1 });
}
const HR = [.452, .43, .43]; // head radii
// curved patches in one mesh: cheeks, mouth, eyes, brows. Only the picture coordinates change, so one texture serves every face.
class Face {
  constructor(a, hair) {
    this.a = a; const P = [], C = [], I = [], hc = new T.Color(hair).lerp(new T.Color('#2b2022'), .35); this.uv = []; this.q = [];
    const patch = (x, y, w, h, nx, ny, c = [1, 1, 1]) => { const at = P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / ny * 2 - 1, X = x + u * w, Y = y + v * h; P.push(X, Y, HR[2] * 1.014 * Math.sqrt(Math.max(.02, 1 - (X / HR[0] / 1.014) ** 2 - (Y / HR[1] / 1.014) ** 2))); C.push(...c); this.q.push(u, v); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = at + j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } return [at, P.length / 3]; };
    this.cheek = patch(0, -.075, .33, .1, 14, 5); this.mouth = patch(0, -.155, .085, .075, 6, 5); this.eL = patch(-.166, .02, .083, .1, 7, 8); this.eR = patch(.166, .02, .083, .1, 7, 8); this.bL = patch(-.172, .17, .078, .05, 6, 3, hc.toArray()); this.bR = patch(.172, .17, .078, .05, 6, 3, hc.toArray());
    const g = this.g = new T.BufferGeometry(), f = (k, v, n) => g.setAttribute(k, new T.Float32BufferAttribute(v, n)); this.uv = new Float32Array(P.length / 3 * 2); f('position', P, 3); f('normal', P.map((v, i) => i % 3 === 2 ? v * 1.2 : v), 3); f('color', C, 3); g.setAttribute('uv', new T.BufferAttribute(this.uv, 2).setUsage(T.DynamicDrawUsage)); g.setIndex(I); g.computeBoundingSphere();
    this.mesh = new T.Mesh(g, faceMat); this.mesh.receiveShadow = true; this.set(this.cheek, 4 + (a.mark ? 2 : 0), 7, 0, 0, 1, 0, 2); this.key = '';
  }
  set([i, n], cx, cy, dx, dy, open, tilt = 0, w = 1) { const co = Math.cos(tilt), si = Math.sin(tilt); for (; i < n; i++) { const u = this.q[i * 2] - dx, v = (this.q[i * 2 + 1] - dy) / open; this.uv[i * 2] = (cx + w / 2 + clamp(u * co + v * si, -.96, .96) * w / 2) / 8; this.uv[i * 2 + 1] = 1 - (cy + .5 - clamp(v * co - u * si, -.96, .96) / 2) / 8; } }
  // gx, gy gaze from -1 to 1; open 0 to 1; up brow lift; tilt brow angle (worried is positive)
  draw(gx, gy, open, eye, mouth, up, tilt, skew) {
    const r = v => Math.round(v * 40) / 40, k = [r(gx), r(gy), r(open), eye, mouth, r(up), r(tilt), r(skew)].join(); if (k === this.key) return; this.key = k;
    const shut = open < .24 && eye !== 4, c = shut ? 2 : eye, row = this.a.eyes, o = shut || eye === 4 ? 1 : Math.max(.24, open);
    this.set(this.eL, c, row, gx * .2, gy * .16 - (1 - o) * .1, o); this.set(this.eR, c + 1, row, gx * .2, gy * .16 - (1 - o) * .1, o); this.set(this.mouth, mouth, 6, gx * .06, 0, 1);
    this.set(this.bL, this.a.brow, 7, gx * .06, up * .5 - (1 - open) * .12, 1, tilt); this.set(this.bR, this.a.brow, 7, gx * .06, (up + skew) * .5 - (1 - open) * .12, 1, -tilt); this.g.attributes.uv.needsUpdate = true;
  }
}

/* ---------- shapes ---------- */
const memo = {}, keep = (k, f) => memo[k] ||= f(), flat = g => g.index ? g.toNonIndexed() : g;
const orb = (a = 24, b = 16) => keep('o' + a + b, () => flat(new T.SphereGeometry(1, a, b))), pill = (r, h, n = 7) => keep(`p${r},${h},${n}`, () => flat(new T.CapsuleGeometry(r, h, 2, n))), ring = (r, t, m = 5, n = 18, arc = 6.2832) => keep(`r${r},${t},${m},${n},${arc}`, () => flat(new T.TorusGeometry(r, t, m, n, arc)));
const turn = (pts, m = 12, n = 20) => keep('t' + pts + m + ',' + n, () => { // smooth profile, always facing outwards
  const l = new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(Math.ceil(m * .8)).map(p => new T.Vector2(Math.max(0, p.x), p.y)); if (l.reduce((v, p, i) => { const q = l[(i + 1) % l.length]; return v + p.x * q.y - q.x * p.y; }, 0) < 0) l.reverse(); return flat(new T.LatheGeometry(l, Math.ceil(n * .8))); });
const lock = (r, l, n = 10) => turn([[0, .02], [r * .62, 0], [r, -l * .3], [r * .82, -l * .65], [r * .3, -l * .93], [0, -l]], 9, n); // a tapered lock of hair
// spectacles: one frame drawn along the face itself, so rims, bridge and arms always meet: rims round the eyes, bridge resting on the nose, arms back over the ears
const spectacles = (kind, tuck) => keep('g' + kind + !!tuck, () => { // tuck: the arms slip under long hair or a scarf; otherwise they lie over short hair and end on the ear
  const sq = kind === 'square', on = (x, y, out) => { const k = 1 + out / .43; return new T.Vector3(x, y, HR[2] * k * Math.sqrt(Math.max(0, 1 - (x / HR[0] / k) ** 2 - (y / HR[1] / k) ** 2))); }, EX = .166, EY = .02, rx = sq ? .122 : .117, ry = sq ? .088 : .112, e = sq ? .42 : 1, pw = v => Math.sign(v) * Math.abs(v) ** e, P = [];
  const tube = (pts, n, r, closed = false) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), n, r, 6, closed).toNonIndexed(); P.push(g); if (!closed) for (const q of [pts[0], pts[pts.length - 1]]) P.push(new T.SphereGeometry(r, 6, 4).translate(q.x, q.y, q.z).toNonIndexed()); };
  for (const s of [-1, 1]) { tube(Array.from({ length: 20 }, (_, i) => { const t = i / 20 * 6.2832; return on(s * EX + rx * pw(Math.cos(t)), EY + ry * pw(Math.sin(t)), .024); }), 28, .0105, true);
    const y0 = EY + .03, arm = [on(s * (EX + rx * (sq ? .99 : .96)), y0, .024)], a0 = Math.asin(arm[0].x * s / (HR[0] + .03)); for (let i = 1; i <= 7; i++) { const q = i / 7, an = lerp(a0, tuck ? 1.3 : 1.6, q), y = y0 + .02 * q, k = Math.sqrt(1 - (y / HR[1]) ** 2), out = lerp(.022, tuck ? .004 : .064, smooth(0, .6, q)); arm.push(new T.Vector3(s * Math.sin(an) * (HR[0] + out) * k, y, Math.cos(an) * (HR[2] + out) * k)); } tube(arm, 14, .0095); }
  const bx = EX - rx * (sq ? .99 : .955); tube([on(-bx, EY + .034, .024), on(-bx * .5, EY + .046, .016), on(0, EY + .05, .011), on(bx * .5, EY + .046, .016), on(bx, EY + .034, .024)], 8, .0105);
  const g = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const n = P.reduce((v, q) => v + q.attributes[k].array.length, 0), arr = new Float32Array(n); let o = 0; for (const q of P) { arr.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(arr, 3)); } return g; });
// hair and scarves: a head-shaped shell that dips under the skin where the face shows, so the hairline is one clean curve
const shell = (key, fn, a = 32, b = 20) => keep('s' + key, () => {
  const g = new T.SphereGeometry(1, a, b), p = g.attributes.position; for (let j = 0, i = 0; j <= b; j++) for (let k = 0; k <= a; k++, i++) { const an = k / a * 6.28318 - Math.PI, th = j / b * Math.PI, y = Math.cos(th), s = Math.sin(th), r = fn(an, y); p.setXYZ(i, Math.sin(an) * s * r * HR[0], y * r * HR[1], Math.cos(an) * s * r * HR[2] - .012); }
  g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= b; j++) { const u = j * (a + 1), v = u + a, m = new T.Vector3(n.getX(u) + n.getX(v), n.getY(u) + n.getY(v), n.getZ(u) + n.getZ(v)).normalize(); n.setXYZ(u, m.x, m.y, m.z); n.setXYZ(v, m.x, m.y, m.z); } return flat(g); });
const keysAt = (K, a) => { const A = [0, .62, 1.02, 1.5, 3.1416]; let i = 0; while (i < 3 && a > A[i + 1]) i++; return lerp(K[i], K[i + 1], smooth(A[i], A[i + 1], a)); };
// line: height of the hairline at front, brow end, temple, ear, back; vol thickness; tuft fringe points; sweep parting; flare wider at the ends; wob waves
const HAIR = {
  short: { line: [.6, .5, .02, .16, -.62], vol: .1, tuft: .13, n: 3.2, sweep: .1 }, swept: { line: [.68, .52, .02, .16, -.62], vol: .12, tuft: .06, n: 2, sweep: -.26 }, crop: { line: [.7, .64, .12, .24, -.45], vol: .035 }, spiky: { line: [.66, .52, .04, .18, -.6], vol: .09, tuft: .16, n: 4.2 }, curly: { line: [.6, .5, .05, .1, -.6], vol: .13, wob: .035 },
  bob: { line: [.47, .4, -.72, -.86, -.86], vol: .14, tuft: .05, n: 5, flare: .1 }, long: { line: [.6, .42, -.55, -.85, -.95], vol: .11, sweep: .16, flare: .05 }, wavy: { line: [.66, .48, -.5, -.85, -.95], vol: .13, wob: .02, sweep: -.18, flare: .1 }, pony: { line: [.56, .44, -.02, .12, -.66], vol: .085, tuft: .1, n: 3.4, sweep: -.1 },
  twin: { line: [.5, .42, -.12, .08, -.66], vol: .085, tuft: .09, n: 4.6 }, bun: { line: [.62, .5, .04, .16, -.62], vol: .08, tuft: .04, n: 2, sweep: .18 }, braid: { line: [.66, .46, -.1, .05, -.7], vol: .09, sweep: .05 }
};
const hairShell = (k, flatTop) => shell(k + !!flatTop, (a, y) => { const h = HAIR[k], b = Math.abs(a), f = 1 - smooth(.8, 1.15, b), line = q => keysAt(h.line, clamp(q, 0, 3.14)), L = line(b) - (h.tuft || 0) * Math.abs(Math.cos(a * (h.n || 3) + .6)) * f + (h.sweep || 0) * Math.sin(a * 1.5) * f;
  let v = h.vol * (.75 + .25 * smooth(-.2, .8, y)) + (h.flare || 0) * smooth(.3, -.7, y) + (h.wob || 0) * Math.sin(a * 9 + Math.sin(y * 7) * 1.6) * smooth(1, .8, Math.abs(y)) + .012 * Math.cos(a * 11) * (1 - Math.abs(y)); if (flatTop) v = lerp(v, Math.min(v, .05), smooth(-.05, .3, y)); const sl = (line(b + .03) - line(b - .03)) / .06; return lerp(.9, 1.035 + v, smooth(-.15, .12, (y - L) / Math.hypot(1, sl))); });
const scarfShell = () => shell('scarf', (a, y) => { const b = Math.abs(a), d = Math.hypot(b / 1.02, (y + .06) / .74) - 1, f = b < 2 ? d : 1; return lerp(.93, 1.13 + .02 * Math.sin(y * 9 + a * 2) * smooth(1, .7, Math.abs(y)), smooth(-.16, .12, f)); }, 34, 24);

/* ---------- choosing a look from a name (townspeople) ---------- */
function legacy(o, h) {
  const n = o.name || '', old = o.g === 'om' || o.g === 'of', fem = o.g === 'f' || o.g === 'of' || !!o.fem, pick = (l, s) => l[(h >>> s) % l.length];
  const local = /阿|莎|蒂|普丽|拉|努|哈|苏丽|维|古|卡|穆|法|西|拉吉|娜迪/.test(n), tudung = fem && /西蒂|阿米娜|努/.test(n) && !o.top, low = o.low || pick(['#3f5f8a', '#6b5a4c', '#4b6b63', '#7a4c55', '#55607a'], 7);
  const styles = fem ? ['bun', 'twin', 'pony', 'long', 'bob', 'braid', 'wavy'] : ['short', 'swept', 'spiky', 'crop', 'curly'], outfit = o.uniform ? 'uniform' : old ? (local ? pick(['baju', 'kurta'], 9) : pick(['polo', 'cheong', 'tee'], 9)) : tudung ? pick(['baju', 'hoodie'], 9) : pick(fem ? ['tee', 'dress', 'polo', 'hoodie', 'cheong'] : ['tee', 'polo', 'hoodie', 'sports', 'kurta'], 9);
  return { skin: o.skin || PAL.skin[local ? 3 + h % 3 : 1 + h % 2], hair: o.style != null ? styles[o.style % styles.length] : old ? (fem ? 'bun' : pick(['crop', 'short'], 11)) : pick(styles, 11), hairC: o.hair || (old ? pick(['#d9d6d2', '#b9b5b2'], 1) : pick(['#3a2d2b', '#4a3630', '#2b2a30', '#5b4034'], 3)), eyes: old ? pick([0, 2], 4) : pick([0, 0, 1, 2, 3, 4, 5], 4), brow: pick(OPT.brow, 6), mark: h % 9 === 0 ? 1 : 0, glasses: old || h % 5 === 0 ? (h >> 4) % 3 ? 'round' : 'square' : 'none',
    outfit, topC: o.top || pick(['#e2604d', '#4fb0b0', '#f4bf4b', '#5a9fd0', '#7dbb63', '#b59be0', '#ef8468', '#f6a6b4'], 5), bottom: tudung ? 'long' : o.uniform ? (fem ? 'skirt' : 'trousers') : fem ? pick(['skirt', 'long', 'trousers'], 13) : pick(['trousers', 'trousers', 'shorts'], 13), lowC: low, shoes: o.uniform ? 'school' : pick(['sneaker', 'sneaker', 'sandal', 'boot'], 15), shoeC: o.uniform ? '#fffaf0' : pick(['#8a6f5a', '#a8574b', '#3f5f8a', '#4b4a55'], 17),
    bag: o.bag ? 'pack' : 'none', bagC: o.bag || '#e2604d', hat: tudung ? 'scarf' : o.hat ? 'cap' : 'none', hatC: o.hat || low, stache: o.g === 'om' && h % 2 };
}

const LEG = [.19, .2], ELB = .185, HIPY = .47, CH = .62; // leg lengths, elbow, hip joint and chest height
export function makePerson(o) {
  if (!faceMat) faces(); const seed0 = seedNow();
  const h = hash(o.name || 'x'), old = o.g === 'om' || o.g === 'of', kid = o.g === 'c', a = { ...legacy(o, h), ...(o.avatar || {}) };
  const skin = col(a.skin, 'skin'), hair = col(a.hairC, 'hair'), top = col(a.topC, 'cloth'), low = col(a.lowC, 'cloth'), shoe = col(a.shoeC, 'cloth'), bagc = col(a.bagC, 'cloth'), hatc = col(a.hatC, 'cloth'), CREAM = '#fff8ea', pale = new T.Color(top).getHSL({}).l > .8, trim = pale ? '#4b7fa8' : CREAM, deep = '#' + new T.Color(top).multiplyScalar(.72).getHexString();
  /* bones */
  const root = new T.Group(), B = [], bone = (p, x, y, z = 0) => { const b = new T.Bone(); b.position.set(x, y, z); p.add(b); B.push(b); return b; };
  const hip = bone(root, 0, 0), chest = bone(hip, 0, CH), head = bone(chest, 0, 1.43 - CH), TP = { twin: [0, .06, -.1], braid: [0, -.1, .02], pony: [0, .22, -.42], long: [0, -.12, -.2], wavy: [0, -.12, -.2] }[a.hair] || [0, 0, 0], tail = bone(head, ...TP), bag = bone(chest, 0, .98 - CH, -.19);
  const aL = bone(chest, -.208, .925 - CH), fL = bone(aL, 0, -ELB), aR = bone(chest, .208, .925 - CH), fR = bone(aR, 0, -ELB), lL = bone(hip, -.115, HIPY), sL = bone(lL, 0, -LEG[0]), lR = bone(hip, .115, HIPY), sR = bone(lR, 0, -LEG[0]);
  head.scale.setScalar(.88);
  /* one mesh: vertices are written in the space of the part they belong to; w(x, y, z) shares them between neighbours for round joints */
  const p = new Paint(), SI = [], SW = [], sec = (off, w, f) => { p.o = off; const at = p.p.length; f(); for (let i = at; i < p.p.length; i += 3) { const q = w(p.p[i], p.p[i + 1], p.p[i + 2]); let s = 0; for (let k = 0; k < 4; k++) { SI.push(q[k * 2] ?? 0); SW.push(q[k * 2 + 1] ?? 0); } } };
  const only = i => () => [i, 1], torso = (x, y) => { const k = smooth(.5, .86, y); return [0, 1 - k, 1, k]; };
  const cloth = (k, y0 = .5, y1 = .14) => (x, y) => { const c = smooth(.5, .86, y), t = smooth(y0, y1, y) * k, s = smooth(-.16, .16, x); return [0, (1 - c) * (1 - t), 1, c, 9, t * (1 - s), 11, t * s]; };
  const W3 = [1.0, 1, .86], fit = a.outfit, scarf = a.hat === 'scarf', longTop = fit === 'baju' || fit === 'kurta', longArm = longTop || fit === 'hoodie';
  const under = fit === 'dress' ? 'none' : a.bottom, bare = under !== 'trousers';
  sec([0, 0, 0], torso, () => {
    p.add(turn([[0, .37], [.17, .37], [.242, .41], [.246, .52], [.234, .7], [.222, .83], [.19, .94], [.12, 1.02], [.07, 1.04], [0, 1.045]], 16, 24), top, [0, 0, 0], { s: W3, grad: [.88, 1.07] }).add(turn([[.075, 0], [.085, .06], [.08, .14], [0, .15]], 5, 12), skin, [0, .985, 0]);
    const collar = (c, k = 1) => { for (const s of [-1, 1]) p.add(orb(10, 6), c, [s * .078, 1.0, .125], { s: [.085 * k, .022, .06 * k], r: [.62, s * .35, s * -.42] }); p.add(ring(.108, .03, 6, 18), c, [0, 1.012, 0], { s: [1.08, .98, 1], r: [Math.PI / 2, 0, 0] }); }, button = (x, y, z, c, r = .017) => p.add(orb(8, 5), c, [x, y, z], { s: [r, r, r * .6] }), stand = c => p.add(turn([[.1, 0], [.108, .02], [.102, .062], [.09, .06], [.09, 0]], 6, 18), c, [0, .995, 0]);
    const front = y => .86 * (y < .72 ? .235 : lerp(.232, .19, (y - .72) / .22)); // front of the shirt at a height
    if (fit === 'uniform') { collar(top); p.add(G.rbox(.105, .1, .02, .01), '#e6eef0', [-.11, .815, front(.815) * .9], { r: [-.2, -.42, 0] }); for (let i = 0; i < 4; i++) button(0, .9 - i * .115, front(.9 - i * .115) + .004, '#dbe4e6', .013); }
    if (fit === 'polo') { collar(trim); p.add(G.rbox(.05, .15, .016, .008), trim, [0, .885, front(.885) + .001], { r: [-.22, 0, 0] }); for (const y of [.92, .86]) button(0, y, front(y) + .012, deep, .012); }
    if (fit === 'tee' || fit === 'sports') p.add(ring(.112, .02, 5, 18), trim, [0, 1.0, .004], { s: [1.12, 1, 1], r: [Math.PI / 2 + .12, 0, 0] });
    if (fit === 'tee') p.add(turn([[.226, -.04], [.239, -.03], [.238, .03], [.224, .04]], 4, 24), trim, [0, .7, 0], { s: W3 });
    if (fit === 'sports') { for (const s of [-1, 1]) p.add(pill(.026, .34, 6), trim, [s * .232, .66, 0], { s: [.6, 1, 1.4], r: [0, 0, s * .06] }); p.add(orb(12, 6), trim, [0, .8, front(.8) - .002], { s: [.06, .06, .022], r: [-.15, 0, 0] }); }
    if (fit === 'hoodie') { p.add(turn([[.1, .02], [.15, .05], [.185, .0], [.15, -.05], [.1, -.02]], 9, 18), top, [0, 1.0, -.03], { s: [1.15, 1.1, 1.05], r: [.1, 0, 0] }).add(orb(14, 8), deep, [0, .93, -.2], { s: [.15, .12, .07] }).add(G.rbox(.24, .12, .04, .03), deep, [0, .6, front(.6) - .006]).add(turn([[.22, 0], [.253, .015], [.25, .05], [.22, .06]], 5, 22), deep, [0, .4, 0], { s: W3 }); for (const s of [-1, 1]) p.add(pill(.0085, .1, 5), CREAM, [s * .05, .89, front(.89) + .012], { r: [-.2, 0, s * .05] }); }
    if (fit === 'cheong') { stand(trim); for (let i = 0; i < 3; i++) p.add(pill(.009, .045, 5), trim, [.02 + i * .062, .955 - i * .05, front(.93 - i * .045) + .016 - i * .01], { r: [0, 0, 1.0] }); for (let i = 0; i < 7; i++) p.add(pill(.008, .045, 5), trim, [.012 + i * .031, .965 - i * .022, front(.955 - i * .022) - i * i * .0012 + .014], { r: [-.3, 0, .98] }); p.add(orb(8, 5), trim, [-.1, .74, front(.74) - .008], { s: [.03, .03, .012] }); for (let i = 0; i < 5; i++) button(-.1 + Math.cos(i * 1.257) * .042, .74 + Math.sin(i * 1.257) * .042, front(.74) - .006, trim, .021); }
    if (longTop) { if (fit === 'kurta') { stand(trim); p.add(G.rbox(.055, .3, .014, .007), trim, [0, .82, front(.82) + .008], { r: [-.12, 0, 0] }); for (let i = 0; i < 4; i++) button(0, .93 - i * .065, front(.93 - i * .065) + .02, deep, .012); } else { p.add(ring(.108, .017, 5, 18), trim, [0, 1.005, 0], { r: [Math.PI / 2, 0, 0], s: [1.1, 1, 1] }); for (let i = 0; i < 3; i++) button(0, .95 - i * .06, front(.95 - i * .06) + .006, trim, .014); } }
    if (fit === 'dress') p.add(turn([[.236, 0], [.253, .012], [.253, .045], [.236, .057]], 5, 24), trim, [0, .6, 0], { s: W3 }).add(ring(.115, .024, 5, 18), trim, [0, 1.0, 0], { s: [1.1, 1, 1], r: [Math.PI / 2, 0, 0] });
    if (scarf) p.add(turn([[.1, .2], [.2, .13], [.262, .02], [.285, -.1], [.262, -.13], [.18, -.02]], 11, 26), hatc, [0, .93, .012], { s: [1.12, 1, 1.02], grad: [.86, 1.06] }).add(orb(12, 7), hatc, [.05, .9, .2], { s: [.13, .05, .05], r: [.4, 0, -.5], grad: [.9, 1.12] });
    if (a.bag === 'pack' || a.bag === 'basket' || a.bag === 'drum') for (const s of [-1, 1]) p.add(ring(.15, .024, 5, 12, Math.PI), a.bag === 'pack' ? bagc : '#8a5f3e', [s * .14, .85, .02], { s: [1.18, 1.1, 1.5], r: [0, -Math.PI / 2, Math.PI * 0] }).add(pill(.024, .2, 6), a.bag === 'pack' ? bagc : '#8a5f3e', [s * .14, .76, .197], { s: [1.2, 1, .6] });
    if (a.bag === 'sling') p.add(ring(.25, .02, 5, 26), bagc, [0, .76, 0], { s: [1.0, 1.1, 1.7], r: [Math.PI / 2 - .08, .82, 0], grad: [.9, 1.05] }).add(G.rbox(.24, .19, .1, .045), bagc, [-.225, .5, .16], { r: [0, -.75, .08], grad: [.88, 1.08] }).add(G.rbox(.2, .09, .03, .014), CREAM, [-.258, .54, .195], { r: [0, -.75, .08] });
  });
  if (longTop || fit === 'dress') sec([0, 0, 0], cloth(.62), () => p.add(turn(fit === 'dress' ? [[0, .56], [.24, .58], [.285, .42], [.345, .24], [.335, .215], [0, .26]] : fit === 'baju' ? [[0, .5], [.243, .58], [.272, .42], [.292, .24], [.28, .215], [0, .25]] : [[0, .5], [.243, .58], [.264, .44], [.276, .3], [.262, .28], [0, .3]], 12, 26), top, [0, 0, 0], { s: W3, grad: [.86, .97] }).add(turn(fit === 'dress' ? [[.335, 0], [.352, .008], [.338, .035]] : fit === 'baju' ? [[.283, 0], [.299, .008], [.291, .04]] : [[.266, .06], [.284, .068], [.278, .095]], 3, 26), trim, [0, .222, 0], { s: W3 }));
  if (under === 'skirt' || under === 'long') sec([0, 0, 0], cloth(.7, .48, under === 'long' ? .1 : .2), () => p.add(turn(under === 'long' ? [[0, .47], [.205, .47], [.222, .41], [.25, .33], [.272, .2], [.282, .1], [.268, .08], [0, .11]] : [[0, .47], [.205, .47], [.224, .41], [.262, .35], [.325, .25], [.315, .225], [0, .27]], 12, 26), low, [0, 0, 0], { s: W3, grad: [.84, 1.04] }));
  else if (fit !== 'dress') sec([0, 0, 0], cloth(.3, .42, .3), () => p.add(turn([[0, .3], [.12, .315], [.2, .35], [.228, .41], [.215, .46]], 8, 22), low, [0, 0, 0], { s: W3, grad: [.88, 1.03] }));
  /* arms */
  for (const s of [-1, 1]) { const A = s < 0 ? 5 : 7; sec([0, 0, 0], (x, y) => { const k = smooth(-.1, -.26, y); return [A, 1 - k, A + 1, k]; }, () => {
    if (longArm) p.add(turn([[0, .07], [.055, .053], [.083, .0], [.084, -.09], [.079, -.19], [.078, -.28], [.082, -.33], [.05, -.336], [0, -.33]], 14, 14), top, [0, 0, 0], { grad: [.92, 1.06] }).add(ring(.069, .017, 4, 12), fit === 'hoodie' ? deep : trim, [0, -.325, 0], { r: [Math.PI / 2, 0, 0] });
    else { p.add(turn([[.05, -.05], [.063, -.1], [.058, -.2], [.052, -.27], [.042, -.345], [0, -.36]], 11, 12), skin, [0, 0, 0], { grad: [.97, 1.03] }).add(turn([[0, .07], [.055, .053], [.083, .0], [.09, -.08], [.097, -.145], [.085, -.152], [.05, -.13]], 11, 14), top, [0, 0, 0], { grad: [.92, 1.06] }); if (fit !== 'uniform') p.add(ring(.09, .011, 4, 12), trim, [0, -.146, 0], { r: [Math.PI / 2, 0, 0] }); }
    p.add(orb(12, 8), skin, [0, -.385, .004], { s: [.046, .06, .056], grad: [.97, 1.02] }); // palm, four curled fingers and a thumb
    for (let i = 0; i < 4; i++) p.add(pill(.0165, .036, 5), skin, [-s * .004, -.437 + Math.abs(i - 1.4) * .006, .036 - i * .0235], { r: [(i - 1.5) * .1, 0, -s * .22], j: 0, grad: [.98, 1.02] }); p.add(pill(.0175, .03, 6), skin, [-s * .012, -.385, .062], { r: [-.7, 0, -s * .2], j: 0, grad: [.98, 1.02] });
  }); }
  /* legs and shoes */
  for (const s of [-1, 1]) { const L = s < 0 ? 9 : 11, up = a.shoes === 'boot'; sec([s * .115, HIPY, 0], (x, y) => { const k = smooth(-.11, -.27, y - HIPY); return [L, 1 - k, L + 1, k]; }, () => {
    if (!bare) p.add(turn([[0, .03], [.09, .0], [.112, -.07], [.104, -.19], [.098, -.3], [.1, -.35], [.06, -.355], [0, -.34]], 13, 14), low, [0, 0, 0], { grad: [.9, 1.03] });
    else { p.add(turn([[0, .03], [.08, .0], [.09, -.08], [.074, -.19], [.072, -.27], [.06, -.36], [0, -.37]], 11, 12), skin, [0, 0, 0], { grad: [.97, 1.03] }); if (under === 'shorts') p.add(turn([[0, .03], [.09, .0], [.114, -.07], [.121, -.17], [.106, -.18], [.07, -.15]], 9, 14), low, [0, 0, 0], { grad: [.9, 1.03] }); if (a.shoes !== 'sandal' && !up) p.add(turn([[.068, 0], [.078, .015], [.076, .07], [.066, .075]], 4, 12), CREAM, [0, -.345, 0]); }
    const f = (c, x, y, z, q, w = 12, g = [.9, 1.05]) => p.add(orb(w, 8), c, [x, y, z], { s: q, grad: g }); // foot
    if (a.shoes === 'sandal') { f(skin, 0, -.388, .045, [.074, .055, .13]); p.add(turn([[0, -.018], [.09, -.018], [.1, 0], [.09, .016], [0, .016]], 5, 14), shoe, [0, -.436, .05], { s: [.98, 1, 1.52] }).add(ring(.077, .016, 5, 12, Math.PI), shoe, [0, -.4, .085], { s: [1.02, .78, 1] }); }
    else { f(shoe, 0, -.385, .048, [.096, .07, .148]); f(a.shoes === 'sneaker' ? CREAM : shoe, 0, -.4, .13, [.081, .05, .074], 10); p.add(turn([[0, -.018], [.09, -.018], [.101, 0], [.092, .018], [0, .018]], 5, 16), up ? '#5b4a40' : a.shoes === 'school' ? '#e9e4d8' : CREAM, [0, -.434, .05], { s: [1.04, 1, 1.58] }); if (up) p.add(turn([[0, 0], [.085, 0], [.09, .09], [.099, .14], [.085, .145], [.06, .12]], 7, 14), shoe, [0, -.385, .005], { grad: [.92, 1.05] }); else for (const z of [.075, .11]) p.add(pill(.007, .05, 5), a.shoes === 'sneaker' ? CREAM : '#cfd6d6', [0, -.318 - (z - .075) * .45, z], { r: [.35, 0, Math.PI / 2] }); }
  }); }
  /* head, hair, glasses, headwear */
  const hat = a.hat, press = hat === 'cap' || hat === 'straw' || hat === 'ink', H = { grad: [.8, 1.16] };
  sec([0, 0, 0], only(2), () => {
    p.add(orb(24, 14), skin, [0, 0, 0], { s: HR, grad: [.96, 1.03] }).add(orb(8, 6), skin, [0, -.045, .432], { s: [.026, .02, .022], j: 0 }); if (!scarf) for (const s of [-1, 1]) p.add(orb(9, 6), skin, [s * .45, -.02, 0], { s: [.06, .092, .07] });
    if (scarf) p.add(scarfShell(), hatc, [0, 0, 0], { grad: [.86, 1.1] });
    else { p.add(hairShell(a.hair, press), hair, [0, 0, 0], H); const k = a.hair;
      if (k === 'spiky' && !press) for (const [x, y, z, rx, rz] of [[0, .44, .16, 2.3, 0], [-.2, .4, .1, 2.6, .7], [.2, .4, .1, 2.6, -.7], [0, .47, -.12, -2.6, .15], [-.3, .3, -.16, -2.6, 1], [.3, .3, -.16, -2.6, -1]]) p.add(lock(.12, .27, 8), hair, [x, y - .07, z], { r: [rx, 0, rz], grad: [1, 1.2] });
      if (k === 'curly') for (let i = 0; i < 17; i++) { const an = i * 2.4, y = 1 - i / 17 * 1.25, s = Math.sqrt(1 - y * y), back = Math.cos(an) * s; if ((press && y > .1) || (back > .45 && y < .6)) continue; p.add(orb(8, 6), hair, [Math.sin(an) * s * .47, y * .44 + .02, back * .45 - .03], { s: .125, grad: [.86, 1.16] }); }
      if (k === 'bun') { if (!press) p.add(orb(16, 12), hair, [0, .47, -.14], { s: [.18, .165, .18], ...H }).add(ring(.12, .034, 6, 16), top, [0, .385, -.115], { r: [Math.PI / 2 + .3, 0, 0] }); else p.add(orb(14, 10), hair, [0, -.1, -.5], { s: .15, ...H }); } }
    if (a.stache) p.add(orb(12, 7), hair, [0, -.105, .418], { s: [.1, .026, .035] });
    if (a.glasses !== 'none') p.add(spectacles(a.glasses, scarf || ['bob', 'long', 'wavy', 'curly'].includes(a.hair)), a.glasses === 'round' ? (old ? '#8a6a4c' : '#35507a') : '#4b3a38', [0, 0, 0], { j: 0, grad: [.95, 1.1] });
    if (hat === 'cap') p.add(turn([[.51, 0], [.525, .12], [.475, .31], [.27, .43], [0, .455]], 9, 26), hatc, [0, .13, -.02], { s: [1, 1, .97], grad: [.92, 1.08] }).add(orb(20, 6), '#' + new T.Color(hatc).multiplyScalar(.8).getHexString(), [0, .17, .44], { s: [.37, .034, .3], r: [.2, 0, 0], grad: [.72, .95] }).add(orb(8, 5), trim, [0, .59, -.02], { s: [.04, .025, .04] }).add(orb(12, 6), CREAM, [0, .34, .468], { s: [.085, .075, .03], r: [-.42, 0, 0] });
    if (hat === 'straw') p.add(turn([[0, .36], [.25, .35], [.4, .26], [.475, .06], [.5, .0], [.74, -.045], [.76, -.065], [.72, -.075], [.48, -.03]], 16, 30), '#efd08a', [0, .21, -.03], { r: [-.1, 0, 0], grad: [.86, 1.08] }).add(turn([[.488, 0], [.5, .03], [.475, .085], [.455, .09]], 4, 28), hatc, [0, .215, -.03], { r: [-.1, 0, 0] });
    if (hat === 'crown') { p.add(ring(.485, .024, 5, 26), '#6d9a4f', [0, .245, 0], { r: [Math.PI / 2 - .2, 0, 0] }); for (let i = 0; i < 11; i++) { const an = i / 11 * 6.2832, x = Math.sin(an) * .492, z = Math.cos(an) * .492, y = .245 + z * .2, big = i % 2 ? .75 : 1, c = [hatc, CREAM, '#f4bf4b'][i % 3]; for (let k = 0; k < 4; k++) { const q = k * 1.571 + i; p.add(orb(6, 4), c, [x + Math.cos(an) * Math.cos(q) * .05 * big, y + Math.sin(q) * .05 * big, z - Math.sin(an) * Math.cos(q) * .05 * big], { s: .042 * big, grad: [.92, 1.08] }); } p.add(orb(6, 4), i % 3 === 2 ? '#e2604d' : '#f4bf4b', [x * 1.09, y, z * 1.09], { s: .026 }); } }
    if (hat === 'ink') { p.add(turn([[.52, 0], [.56, .07], [.52, .24], [.36, .42], [.14, .53], [.05, .64], [0, .68]], 14, 26), '#2c2a33', [0, .13, -.02], { grad: [.8, 1.5] }); for (let i = 0; i < 9; i++) { const an = i * .698; p.add(orb(9, 6), '#2c2a33', [Math.sin(an) * .5, .14, Math.cos(an) * .49 - .02], { s: [.105, .075 + (i % 3) * .018, .085] }); } for (const s of [-1, 1]) { p.add(orb(12, 8), '#fffdf5', [s * .16, .36, .478], { s: [.082, .098, .05], r: [-.4, s * .25, 0], grad: [.96, 1] }).add(orb(8, 6), '#2c2a33', [s * .15, .355, .522], { s: [.036, .048, .025], r: [-.4, 0, 0] }); } p.add(orb(8, 6), '#e2604d', [0, .81, -.02], { s: .05 }); }
  });
  let tailOn = false;
  if (!scarf && TP.some(Boolean)) { tailOn = true; sec([0, 0, 0], only(3), () => { const k = a.hair;
    if (k === 'pony') p.add(orb(10, 7), top, [0, 0, -.02], { s: [.085, .085, .07] }).add(lock(.155, .62, 14), hair, [0, .05, -.07], { r: [.32, 0, 0], ...H });
    if (k === 'twin') for (const s of [-1, 1]) p.add(orb(9, 7), top, [s * .47, .06, 0], { s: .075 }).add(lock(.125, .52, 12), hair, [s * .5, .08, 0], { r: [0, 0, s * .3], ...H });
    if (k === 'braid') for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p.add(orb(10, 7), hair, [s * (.4 + i * .008), -.1 - i * .105, .07 + i * .014], { s: [.082 - i * .008, .076, .08 - i * .008], r: [0, 0, (i % 2 ? .35 : -.35)], grad: [.8, 1.14] }); p.add(orb(8, 6), top, [s * .432, -.5, .125], { s: [.046, .034, .046] }).add(lock(.045, .11, 7), hair, [s * .435, -.51, .128], H); }
    if (k === 'long') p.add(turn([[0, .1], [.3, .06], [.42, -.12], [.4, -.32], [.31, -.47], [.15, -.54], [0, -.55]], 12, 22), hair, [0, 0, .02], { s: [1, 1, .55], grad: [.78, 1.02] });
    if (k === 'wavy') for (let i = 0; i < 5; i++) { const x = (i - 2) * .17; for (let j = 0; j < 3; j++) p.add(orb(9, 6), hair, [x * (1.02 + j * .07), -.05 - j * .16, .03 - Math.abs(i - 2) * -.045 + (j % 2) * .02], { s: [.15, .135, .15 - Math.abs(i - 2) * .012], grad: [.8 + (2 - j) * .06, 1.06] }); }
  }); }
  const packed = a.bag === 'pack' || a.bag === 'basket' || a.bag === 'drum';
  if (packed) sec([0, 0, 0], only(4), () => {
    if (a.bag === 'pack') p.add(G.rbox(.4, .46, .2, .095), bagc, [0, -.22, -.1], { grad: [.88, 1.06] }).add(G.rbox(.29, .18, .08, .04), CREAM, [0, -.32, -.2]).add(ring(.06, .016, 5, 12), bagc, [0, .02, -.08]).add(orb(8, 6), '#f4bf4b', [.1, -.25, -.245], { s: .024 });
    if (a.bag === 'basket') { p.add(turn([[0, -.46], [.15, -.46], [.18, -.4], [.2, -.2], [.225, 0], [.19, .0], [0, -.08]], 12, 18), '#c99a5b', [0, 0, -.14], { grad: [.86, 1.08] }); for (const y of [-.36, -.24, -.12, 0]) p.add(ring(.183 + (y + .36) * .12, .016, 5, 18), '#a87a42', [0, y, -.14], { r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) p.add(lock(.05, .24, 7), i % 2 ? '#7dbb63' : '#5fa257', [(i - 1.5) * .07, -.03, -.14 + (i % 2) * .05], { r: [Math.PI + .2, 0, (i - 1.5) * .3] }); }
    if (a.bag === 'drum') { p.add(turn([[0, -.13], [.2, -.13], [.245, 0], [.2, .13], [0, .13]], 10, 20), '#e2604d', [0, -.22, -.15], { r: [Math.PI / 2, 0, 0] }).add(orb(18, 6), '#fff1d2', [0, -.22, -.28], { s: [.19, .19, .016] }); for (const z of [-.05, -.25]) p.add(ring(.208, .018, 5, 20), '#f4bf4b', [0, -.22, z]); }
  });
  reseed(seed0); const geo = p.geometry(); geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4));
  const I = () => new T.Matrix4(), inv = B.map(I), mv = (i, x, y, z = 0) => inv[i].makeTranslation(-x, -y, -z); mv(1, 0, CH); mv(6, 0, -ELB); mv(8, 0, -ELB); mv(9, -.115, HIPY); mv(10, -.115, HIPY - LEG[0]); mv(11, .115, HIPY); mv(12, .115, HIPY - LEG[0]);
  const skel = new T.Skeleton(B, inv), mesh = new T.SkinnedMesh(geo, rigMat); mesh.bind(skel, I()); mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.5); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  const F = new Face(a, hair); head.add(F.mesh); const disc = new T.Mesh(discGeo, discMat); disc.position.y = .05; root.add(disc);
  root.scale.setScalar((kid ? .82 : old ? .97 : 1.04) * (o.scale || 1));

  /* ---------- movement ---------- */
  const me = { root, disc, hip, chest, head, face: F.mesh, mesh, aL, aR, fL, fR, lL, lR, sL, sR, avatar: a, seed: (h % 100) / 10, run: 0, talk: 0, wave: 0, happy: 0, blink: 1 + h % 3, air: 0, glide: 0, squash: 1, look: 0, lookY: 0, pace: 0, mood: '', moodT: 0, nod: 0, lean: 0, swing: 0, phase: 0 };
  // me.react('happy' | 'think' | 'surprise', seconds)
  me.react = (k, s = 1.8) => { me.mood = k; me.moodT = s; if (k === 'surprise') { me.squash = 1.16; me.blink = Math.max(me.blink, 1); } };
  me.dispose = () => { root.removeFromParent(); geo.dispose(); F.g.dispose(); skel.dispose(); };
  const sprW = (w, z) => { const q = { x: 0, v: 0 }; return (to, dt) => { for (let i = 0; i < 2; i++) { const d = dt / 2; q.v += ((to - q.x) * w * w - 2 * z * w * q.v) * d; q.x += q.v * d; } return q.x; }; }, spr = (hz, z) => sprW(hz * 6.283, z);
  const sBag = spr(3, .4), sBagZ = spr(3, .45), sTail = spr(2.2, .35), sTailZ = spr(2.4, .35), sNod = spr(4, .6), sLean = spr(3, .7), sArm = spr(3.5, .5), eyeX = sprW(16, 1), eyeY = sprW(16, 1), headY = sprW(5.5, .85), headX = sprW(5.5, .9), bodyY = sprW(3.2, 1), mood = { happy: 0, think: 0, surprise: 0 };
  let px = null, pz = 0, py = 0, pyaw = 0, pf = 0, speed = 0, sac = 0, sacY = 0, sacT = 1, bt = -1, hy = 0, by = 0;
  const follow = dt => { const q = root.position, ry = root.rotation.y; if (px === null || dt < .001 || Math.hypot(q.x - px, q.z - pz) > 2) { px = q.x; pz = q.z; py = q.y; pyaw = ry; pf = 0; return; }
    const vx = (q.x - px) / dt, vz = (q.z - pz) / dt, f = vx * Math.sin(ry) + vz * Math.cos(ry), up = clamp((q.y - py) / dt, -12, 14), tr = clamp(Math.atan2(Math.sin(ry - pyaw), Math.cos(ry - pyaw)) / dt, -9, 9), acc = clamp((f - pf) / dt, -40, 40); px = q.x; pz = q.z; py = q.y; pyaw = ry; pf = f; speed = lerp(speed, Math.hypot(vx, vz), 1 - Math.exp(-dt * 24));
    const step = Math.abs(Math.sin(me.phase)) * me.run, run = me.pace || f;
    if (packed) { bag.rotation.x = clamp(sBag(acc * .006 + up * .022 + step * .1, dt), -.12, .42); bag.rotation.z = clamp(sBagZ(tr * .025, dt), -.2, .2); }
    if (tailOn) { const m = a.hair === 'long' || a.hair === 'wavy' ? .5 : a.hair === 'braid' ? .7 : 1; tail.rotation.x = clamp(sTail(run * .055 + up * -.05 + acc * .006 + step * .12, dt) * m, m < 1 ? -.12 : -.5, 1.1 * m); tail.rotation.z = clamp(sTailZ(tr * -.07, dt) * m, -.6 * m, .6 * m); }
    me.nod = clamp(sNod(acc * -.005 + up * -.006, dt), -.14, .14); me.lean = clamp(sLean(tr * -.022 * me.run, dt), -.16, .16); me.swing = clamp(sArm(acc * -.008, dt), -.35, .35); };
  me.update = (dt, t) => {
    follow(dt); if (me.moodT > 0 && (me.moodT -= dt) <= 0) me.mood = '';
    if (me.happy > 0) me.happy = Math.max(0, me.happy - dt * .4); for (const k in mood) mood[k] = lerp(mood[k], me.mood === k || (k === 'happy' && me.happy > 0) ? 1 : 0, 1 - Math.exp(-dt * 11));
    const w = me.run, g = me.glide, calmly = 1 - w, joy = mood.happy, th = mood.think * calmly, su = mood.surprise, br = Math.sin(t * 2 + me.seed);
    // The standing foot travels back exactly as fast as the body goes forward, so it does not slide. duty = share of a step spent on the ground.
    const v = me.pace || Math.max(speed, w * 1.2), k7 = clamp(v / 7.6), A0 = .35 + .68 * k7, amp = A0 * smooth(0, .18, w), sA = Math.sin(amp), duty = .5 - .22 * smooth(.2, 1, k7), LEN = LEG[0] + LEG[1] + .06, ph = me.phase = (me.phase + dt * Math.min(26, v * duty * 3.1416 / (LEN * root.scale.y * Math.sin(A0)))) % 6.2832, air = me.air * (1 - g * .4);
    const leg = u => { u -= Math.floor(u); if (u < duty) return [Math.asin(sA * (2 * u / duty - 1)), 0]; const q = (u - duty) / (1 - duty); return [lerp(amp, -amp, q * q * (3 - 2 * q)), Math.sin(3.1416 * Math.pow(q, 1.05)) * 1.6 * Math.min(1, amp)]; }, u0 = ph / 6.2832, [tl, kl] = leg(u0), [tr, kr] = leg(u0 + .5), sn = (tl - tr) / (2 * A0), cs = Math.sin(ph);
    lL.rotation.x = tl - air * .55; lR.rotation.x = tr + air * .3; sL.rotation.x = kl + air * .75; sR.rotation.x = kr + air * .55;
    const wv = me.wave > 0 ? Math.min(1, me.wave * 3) : 0; me.wave = Math.max(0, me.wave - dt); const up = Math.max(wv, g), hop = Math.abs(Math.sin(t * 8));
    let Lx = -sn * amp * .85 - me.talk * (.45 + .3 * Math.sin(t * 5 + me.seed)) + me.swing, Lz = -.2 - br * .025 - air * .9 * (1 - g), Le = -.2 - w * 1.05 - me.talk * (.7 + .35 * Math.sin(t * 5.6)), Rx = sn * amp * .85 - me.talk * (.3 + .35 * Math.sin(t * 4.1 + 2)) + me.swing, Rz = .2 + br * .025 + air * .9, Re = -.2 - w * 1.05 - me.talk * (.6 + .4 * Math.sin(t * 4.7 + 1)), Rf = 0;
    const joyUp = joy * (1 - up); Lz = lerp(Lz, -2.35 - hop * .25, joy); Lx = lerp(Lx, 0, joy); Le = lerp(Le, -.25, joy); Rz = lerp(Rz, 2.35 + hop * .25, joyUp); Rx = lerp(Rx, 0, joyUp); Re = lerp(Re, -.25, joyUp);
    Lz = lerp(Lz, -.95, su); Le = lerp(Le, -1.3, su); Rz = lerp(Rz, .95, su); Re = lerp(Re, -1.3, su);
    Rx = lerp(Rx, -.95, th); Rz = lerp(Rz, -.42, th); Re = lerp(Re, -1.75, th); Lx = lerp(Lx, -.55, th); Lz = lerp(Lz, .3, th); Le = lerp(Le, -1.15, th);
    Rx = lerp(Rx, 0, up); Rz = lerp(Rz, g > wv ? 2.75 : 2.2, up); Re = lerp(Re, 0, up); Rf = wv * (1 - g) * (.25 + .55 * Math.sin(t * 12));
    aL.rotation.set(Lx, 0, Lz); aR.rotation.set(Rx, 0, Rz); fL.rotation.set(Le, 0, 0); fR.rotation.set(Re, 0, Rf);
    me.squash = lerp(me.squash, 1, 1 - Math.exp(-dt * 11)); const q = me.squash * (1 + br * .01 + me.talk * .014 * Math.sin(t * 9)); hip.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    const half = u0 % .5, fly = half < duty ? 0 : (half - duty) / (.5 - duty), reach = (a, k) => LEG[0] * Math.cos(a) + (LEG[1] + .06) * Math.cos(a + k), drop = Math.max(reach(tl, kl), reach(tr, kr)) - LEN; // hips follow the lower foot, then a small arc in the air
    hip.position.y = (drop + Math.sin(fly * 3.1416) * .075 * w) * (1 - me.air) + joy * hop * .17; hip.position.x = Math.sin(t * .7 + me.seed) * .012 * calmly; hip.rotation.x = w * .1; hip.rotation.z = cs * w * .035 + me.lean;
    // attention: eyes lead, the head follows, then the shoulders
    if ((sacT -= dt) < 0) { sacT = 1.2 + Math.random() * 3; const far = Math.random() < .4; sac = far ? (Math.random() - .5) * 1.3 : 0; sacY = far ? (Math.random() - .4) * .5 : 0; }
    const want = clamp(me.look, -1.5, 1.5) + (Math.abs(me.look) < .02 ? sac * .5 * calmly : 0); by = bodyY(clamp(want * .32, -.4, .4) * calmly, dt); hy = headY(clamp(want - by, -.95, .95) + th * .25, dt); const gx = eyeX(clamp((want - hy - by) * 1.8 + th * .9, -1, 1), dt), gy = eyeY(clamp(me.lookY * 2 + sacY + th * .9, -1, 1), dt);
    chest.rotation.set(w * .06 + joy * -.08 - su * .1, by + sn * w * .16, me.talk * .03 * Math.sin(t * 2.7)); head.rotation.set(headX(-me.lookY * .6 - th * .1 - joy * .1 - su * .06, dt) + me.nod - w * .13 + me.talk * .05 * Math.sin(t * 6.1), hy - sn * w * .13, Math.sin(t * .9 + me.seed) * .035 + me.talk * .05 * Math.sin(t * 3.3) + th * .16 + joy * .07 * Math.sin(t * 8));
    // blink: close .07 s, hold .04 s, open .12 s, now and then twice
    me.blink -= dt; if (me.blink < 0) { bt = 0; me.blink = Math.random() < .15 ? .3 : 2 + Math.random() * 3.2; } let open = 1; if (bt >= 0) { bt += dt; open = bt < .07 ? 1 - bt / .07 : bt < .11 ? 0 : (bt - .11) / .12; if (bt > .23) { bt = -1; open = 1; } }
    const say = me.talk > .1, m = Math.sin(t * 17 + Math.sin(t * 5) * 3), eye = joy > .5 ? 4 : su > .5 ? 6 : 0, mouth = joy > .5 ? MOUTH.laugh : su > .5 ? MOUTH.oh : say ? (m > .35 ? MOUTH.talk : m > -.3 ? MOUTH.small : MOUTH.smile) : th > .5 ? MOUTH.hmm : MOUTH.smile;
    F.draw(gx, gy, open, eye, mouth, joy * .5 + su * .9 + me.talk * .22 * Math.sin(t * 3.1), th * -.12 + su * .12, th * .9);
  };
  me.update(0, 0); return me;
}
export function umbrella() { // 油纸伞
  const g = new T.Group(), p = new Paint(), pts = [[0, .34], [.3, .29], [.7, .14], [1.02, -.06], [.98, -.09], [0, .28]]; p.add(G.lathe(pts, 16), '#e2604d', [0, 1.05, 0], { grad: [.85, 1.12] }).add(G.torus(1, .03), '#fff3d9', [0, 1.13, 0], { s: [.74, .74, .74], r: [Math.PI / 2, 0, 0] }).cyl('#8a5f3e', 0, 0, 0, .025, .025, 1.45, {}, 6).ball('#f4bf4b', 0, 1.46, 0, .05, {}, 1); g.add(p.mesh(MAT.body)); return g;
}
