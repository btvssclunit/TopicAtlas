// 共融: assistive devices people wear or use, walking that suits them, and the ways to play that every student can set.
// Devices are part of a person's own look: always free, never bought, never a prize, never explained by the game.
// Every device is fitted to the figure it is put on: the head and limbs are measured, so a new figure or hairstyle needs no change here.
// Sides are the wearer's own. Figures face +z, so the wearer's LEFT is +x (bones aR, fR, lR, sR) and RIGHT is -x (aL, fL, lL, sL).
import { T, G, Paint, soft, lerp, clamp, smooth, rnd, reseed } from './core.js?v=12261038';
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), FLAT = { grad: [.95, 1.05], j: 0 }, SELF = { grad: [1, 1], j: 0 };
const RM = 2147483647n, seedNow = () => { const n = Number(BigInt(Math.round(rnd() * 2147483647)) * 1407677000n % RM); reseed(n); return n; }; // leave the shared random numbers as they were
let mat; const skinMat = () => mat ||= soft({ plain: 1 });

/* ---------- what can be chosen: for the wardrobe tab 随身辅具 ---------- */
export const AID_COLOURS = [['米色', '#d9b48f'], ['棕色', '#6b4a38'], ['银灰', '#b9c0c6'], ['深灰', '#4a4d57'], ['蓝色', '#3f86c9'], ['红色', '#d9574a'], ['绿色', '#4fa06a'], ['紫色', '#8f77c4'], ['粉红', '#ec93ab'], ['白色', '#f4f1ea']];
export const AID_OPT = {
  aidEar: [['none', '没有', 'None'], ['hearL', '助听器（左耳）', 'Hearing aid, left'], ['hearR', '助听器（右耳）', 'Hearing aid, right'], ['hear2', '助听器（双耳）', 'Hearing aids, both'], ['ciL', '人工耳蜗（左耳）', 'Cochlear implant, left'], ['ciR', '人工耳蜗（右耳）', 'Cochlear implant, right'], ['ci2', '人工耳蜗（双耳）', 'Cochlear implants, both'], ['ciLhearR', '左耳人工耳蜗，右耳助听器', 'Cochlear implant left, hearing aid right'], ['hearLciR', '左耳助听器，右耳人工耳蜗', 'Hearing aid left, cochlear implant right']],
  aidRM: [['none', '没有', 'None'], ['on', '遥控麦克风接收器', 'Remote microphone receiver']],
  aidEye: [['none', '没有', 'None'], ['thick', '厚镜片眼镜', 'Glasses with thick lenses'], ['dark', '深色眼镜', 'Dark glasses'], ['patchL', '眼罩（左眼）', 'Eye patch, left'], ['patchR', '眼罩（右眼）', 'Eye patch, right']],
  aidWalk: [['none', '没有', 'None'], ['cane', '白手杖', 'White cane'], ['crutches', '前臂拐杖（一对）', 'Forearm crutches, pair'], ['crutchL', '前臂拐杖（左手）', 'Forearm crutch, left'], ['crutchR', '前臂拐杖（右手）', 'Forearm crutch, right'], ['frame', '助行架', 'Walking frame']],
  aidLeg: [['none', '没有', 'None'], ['afoL', '踝足矫形器（左脚）', 'Ankle-foot brace, left'], ['afoR', '踝足矫形器（右脚）', 'Ankle-foot brace, right'], ['afo2', '踝足矫形器（双脚）', 'Ankle-foot braces, both'], ['legL', '义肢（左腿）', 'Prosthetic leg, left'], ['legR', '义肢（右腿）', 'Prosthetic leg, right']],
  aidArm: [['none', '没有', 'None'], ['wristL', '手腕护具（左手）', 'Wrist splint, left'], ['wristR', '手腕护具（右手）', 'Wrist splint, right'], ['armL', '义肢（左手）', 'Prosthetic arm, left'], ['armR', '义肢（右手）', 'Prosthetic arm, right']]
};
export const AID_KEYS = [...Object.keys(AID_OPT), 'aidC'], NO_AIDS = { aidEar: 'none', aidRM: 'none', aidEye: 'none', aidWalk: 'none', aidLeg: 'none', aidArm: 'none', aidC: 4 };
export function fixAids(a = {}) { const o = {}; for (const k in AID_OPT) o[k] = AID_OPT[k].some(v => v[0] === a[k]) ? a[k] : 'none'; o.aidC = Number.isInteger(a.aidC) && AID_COLOURS[a.aidC] ? a.aidC : NO_AIDS.aidC; return o; }

/* ---------- measuring a figure ---------- */
// the triangles that belong to some bones, in the space of the first one
function skinOf(me, bones) {
  const m = me.mesh, g = m.geometry, sk = m.skeleton, P = g.attributes.position, C = g.attributes.color, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, base = bones[0], id = bones.map(b => sk.bones.indexOf(b)), M = bones.map(b => { const q = sk.boneInverses[sk.bones.indexOf(b)].clone(); return b === base ? q : new T.Matrix4().makeTranslation(...b.position.toArray()).multiply(q); });
  const pos = [], col = [], at = [], v = V(0, 0, 0), ix = g.index, n = ix ? ix.count : P.count; const own = i => { let k = 0; for (let j = 1; j < 4; j++) if (SW.getComponent(i, j) > SW.getComponent(i, k)) k = j; return id.indexOf(SI.getComponent(i, k)); };
  for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k), o = q.map(own); if (o.some(k => k < 0)) continue; q.forEach((i, k) => { v.fromBufferAttribute(P, i).applyMatrix4(M[o[k]]); pos.push(v.x, v.y, v.z); col.push(C.getX(i), C.getY(i), C.getZ(i)); at.push(i); }); }
  return { pos, col, at, n: pos.length / 9 };
}
const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), ray = new T.Ray(), hitP = V(0, 0, 0);
// first surface met from o along d: { p, n, i }
function hit(s, o, d) { ray.origin.copy(o); ray.direction.copy(d).normalize(); let best = 1e9, r = null; for (let t = 0; t < s.n; t++) { const i = t * 9; A.fromArray(s.pos, i); B.fromArray(s.pos, i + 3); C.fromArray(s.pos, i + 6); if (!ray.intersectTriangle(A, B, C, false, hitP)) continue; const q = hitP.distanceToSquared(o); if (q < best) { best = q; r = r || { p: V(0, 0, 0), n: V(0, 0, 0) }; r.p.copy(hitP); r.n.copy(B).sub(A).cross(C.clone().sub(A)).normalize(); if (r.n.dot(d) > 0) r.n.negate(); r.i = t * 3; } } return r; }
const chroma = (r, g, b) => { const s = r + g + b + 1e-5; return [r / s, g / s]; };
const heads = new Map();
// where the ears are, and the outside of the hair, for any head
export function measureHead(me) {
  const a = me.avatar || {}, key = [a.hair, a.face, a.hat, a.clip, a.skin, a.hairC, me.mesh.geometry.attributes.position.count].join(); if (heads.has(key)) return heads.get(key);
  const s = skinOf(me, [me.head, ...(me.mesh.skeleton.bones.filter(b => b.parent === me.head))]), nose = hit(s, V(.02, -.13, 3), V(0, 0, -1)), sc = nose ? chroma(s.col[nose.i * 3], s.col[nose.i * 3 + 1], s.col[nose.i * 3 + 2]) : [.4, .33], sl = nose ? s.col[nose.i * 3] : 1;
  const isSkin = i => { const c = chroma(s.col[i], s.col[i + 1], s.col[i + 2]); return Math.hypot(c[0] - sc[0], c[1] - sc[1]) < .012 && Math.abs(s.col[i] / sl - 1) < .16; };
  let xm = 0; const q = []; for (let i = 0; i < s.pos.length; i += 3) if (isSkin(i) && Math.abs(s.pos[i + 1]) < .3 && s.pos[i] > 0) { q.push(i); xm = Math.max(xm, s.pos[i]); }
  const tip = q.filter(i => s.pos[i] > xm - .012), mean = (l, k) => l.reduce((n, i) => n + s.pos[i + k], 0) / Math.max(1, l.length), cy = mean(tip, 1), cz = mean(tip, 2), half = (d, k, c) => Math.max(0, ...q.filter(i => s.pos[i] > xm - d && Math.hypot(s.pos[i + 1] - cy, s.pos[i + 2] - cz) < .16).map(i => Math.abs(s.pos[i + k] - c))), big = half(.04, 1, cy), wide = big > .1, ry = clamp(wide ? half(.02, 1, cy) : big, .066, .1), rz = clamp((wide ? half(.02, 2, cz) : half(.04, 2, cz)) * .9, .04, .07); // a cheek as wide as the ear is not part of it
  const ear = tip.length && xm > .15 ? { x: xm, y: cy, z: cz, ry, rz } : me.rig ? { x: .33, y: -.1, z: 0, ry: .07, rz: .045 } : { x: .5, y: -.02, z: 0, ry: .092, rz: .06 };
  const r = { s, ear, scarf: a.hat === 'scarf', eye: me.anchor?.eye || (me.rig ? [.115, -.112, .082] : [.166, .02, .09]) }; heads.set(key, r); if (heads.size > 60) heads.delete(heads.keys().next().value); return r;
}

/* ---------- shapes ---------- */
// a smooth rod along points; r: a radius for each point; out: the direction that is squashed by k
function rod(pts, rad, { n = 8, m = 14, k = 1, out = V(1, 0, 0), cap = true } = {}) {
  const c = new T.CatmullRomCurve3(pts), P = [], I = [], o = V(0, 0, 0), t = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), R = u => { const x = u * (rad.length - 1), i = Math.min(rad.length - 2, Math.floor(x)); return rad.length < 2 ? rad[0] : lerp(rad[i], rad[i + 1], smooth(0, 1, x - i)); };
  for (let j = -2; j <= m + 2; j++) { const u = clamp(j / m), e = j < 0 ? -j : j > m ? j - m : 0, q = R(u) * (e === 2 ? 0 : e === 1 ? .72 : 1); c.getPoint(u, o); c.getTangent(u, t); if (e) o.addScaledVector(t, (j < 0 ? -1 : 1) * R(u) * (cap ? (e === 2 ? .62 : .42) : 0)); a.copy(out).addScaledVector(t, -out.dot(t)).normalize(); b.crossVectors(t, a); for (let i = 0; i < n; i++) { const w = i / n * 2 * PI; P.push(o.x + a.x * Math.cos(w) * q * k + b.x * Math.sin(w) * q, o.y + a.y * Math.cos(w) * q * k + b.y * Math.sin(w) * q, o.z + a.z * Math.cos(w) * q * k + b.z * Math.sin(w) * q); } }
  for (let j = 0; j < m + 4; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; I.push(p, q, p + n, q, q + n, p + n); }
  return shape(P, I);
}
function shape(P, I) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed(); }
const bar = (p, c, a, b, r, n = 8, o = FLAT) => p.add(rod([V(...a), V(...b)], [r, r], { n, m: 1 }), c, [0, 0, 0], o);
const disc = (p, c, at, nrm, r, h, o = FLAT) => { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), nrm)); return p.add(puck(), c, at.toArray(), { s: [r, h, r], r: [e.x, e.y, e.z], ...o }); };
let puckG; const puck = () => puckG ||= (() => { const l = new T.LatheGeometry([[0, 0], [.9, 0], [1, .25], [1, .6], [.86, .92], [.6, 1], [0, 1.02]].map(q => new T.Vector2(...q)), 20); return l.toNonIndexed(); })();
const shade = (c, k, w = '#000000') => '#' + new T.Color(c).lerp(new T.Color(w), k).getHexString();
// a sleeve that follows a limb: a0 to a1 is the angle covered (0 is the front, + towards +x)
function wrap(s, y0, y1, pad, { a0 = -PI, a1 = PI, n = 18, m = 5 } = {}) {
  const P = [], I = [], full = a1 - a0 > 6.2, at = (a, y, k) => { const d = V(Math.sin(a), 0, Math.cos(a)), h = hit(s, V(d.x * .6, y, d.z * .6), d.clone().negate()), r = (h ? Math.hypot(h.p.x, h.p.z) : .05) + k; return [d.x * r, y, d.z * r]; };
  const rows = [[y0, -.004], [y0, pad * .8], [lerp(y0, y1, .06), pad], ...Array.from({ length: m }, (_, i) => [lerp(y0, y1, .1 + .8 * i / (m - 1)), pad]), [lerp(y0, y1, .94), pad], [y1, pad * .8], [y1, -.004]];
  rows.forEach(([y, k]) => { for (let i = 0; i <= n; i++) P.push(...at(lerp(a0, a1, i / n), y, k * (full || (i && i < n) ? 1 : -.2))); }); const w = n + 1; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = b + w; y1 < y0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } return shape(P, I);
}

/* ---------- on the head: hearing aid, cochlear implant, receiver, glasses, patch ---------- */
// side: +1 the wearer's left ear, -1 the right ear. p: a Paint in head space
function earAid(p, H, side, kind, colour, rm) {
  if (H.scarf) return; // worn under the headscarf: not seen, as in life
  const { s, ear: e } = H, ci = kind === 'ci', dark = shade(colour, .38), lite = shade(colour, .5, '#ffffff'), k = e.ry; // sizes follow the ear, a little larger than life so that they can be seen
  const surf = (z, y) => hit(s, V(side * 2, y, z), V(-side, 0, 0)), on = (z, y, up) => { const h = surf(z, y); return V((h ? h.p.x : side * e.x * .85) + side * up, y, z); };
  const rim = (deg, q = 1) => { const a = deg * PI / 180; return [e.z + Math.cos(a) * (e.rz * q), e.y + Math.sin(a) * (e.ry * q)]; };
  // the case sits BEHIND the ear, from the top of the ear down its back edge
  const R = (ci ? .27 : .215) * k, back = ci ? 1.34 : 1.24, D = ci ? [104, 128, 152, 178, 204] : [104, 126, 150, 172, 192], body = D.map(d => on(...rim(d, back), R * .5)); for (const q of body) for (const [dz, dy] of [[-R, 0], [R * .6, R * .6], [0, -R]]) { const h = surf(q.z + dz, q.y + dy); if (h) q.x = side * Math.max(Math.abs(q.x), Math.min(Math.abs(q.x) + k * .6, Math.abs(h.p.x) + R * .35)); } // rest on top of curls and locks
  for (let r = 0; r < 2; r++) for (let i = 1; i < body.length - 1; i++) body[i].x = side * Math.max(Math.abs(body[i].x), (Math.abs(body[i - 1].x) + Math.abs(body[i + 1].x)) / 2);
  const out = V(side, 0, 0); p.add(rod(body, ci ? [R * .62, R * .92, R, R * 1.06, R * 1.02] : [R * .6, R * .9, R, R * 1.02, R * .86], { n: 10, m: 16, k: .78, out }), colour, [0, 0, 0], { grad: [.9, 1.1], j: 0 });
  const c = new T.CatmullRomCurve3(body), part = (u0, u1, q, col) => p.add(rod([c.getPoint(u0), c.getPoint((u0 + u1) / 2), c.getPoint(u1)], [R * q, R * q], { n: 10, m: 3, k: .8, out }), col, [0, 0, 0], FLAT);
  if (ci) part(.66, 1, 1.09, dark); else part(.8, .83, 1.05, dark); // battery part of the implant processor; battery door line of the hearing aid
  for (const u of [.2, .38]) { const q = c.getPoint(u); p.add(G.ball(0), dark, [q.x + side * R * .74, q.y, q.z], { s: R * .16, ...SELF }); } // two microphone openings
  if (rm) { const a = c.getPoint(1), t = c.getTangent(1); p.add(rod([a, a.clone().addScaledVector(t, R * 1.5)], [R * .98, R * .9], { n: 10, m: 2, k: .8, out }), '#e9ecee', [0, 0, 0], FLAT).add(G.ball(0), '#4fa06a', [a.x + side * R * .74 + t.x * R, a.y + t.y * R, a.z + t.z * R], { s: R * .2, ...SELF }); }
  // the hook goes over the top of the ear, the clear tube comes down in front, the mould sits in the ear. An implant processor has the hook only.
  const top = body[0], over = on(...rim(74, 1.12), k * .07), fore = on(...rim(42, 1.0), k * .08); p.add(rod([c.getPoint(.04), over, fore], [R * .5, R * .36, R * .3], { n: 7, m: 8, out }), ci ? colour : lite, [0, 0, 0], FLAT);
  if (!ci) { const mid = on(e.z + e.rz * .72, e.y + k * .12, k * .08), canal = on(e.z + e.rz * .22, e.y - k * .12, k * .04); p.add(rod([fore, mid, canal], [k * .062, k * .062, k * .062], { n: 6, m: 8, out }), '#eef3f3', [0, 0, 0], SELF).add(G.ball(2), lite, canal.toArray(), { s: [k * .13, k * .22, k * .2], ...FLAT }); return; }
  // the round coil rests on the head above and behind the ear, held by a magnet; one thin cable joins it to the processor
  const hold = V(0, e.y, 0), aim = on(e.z - k * 1.95, e.y + k * 1.25, 0).sub(hold).normalize(), probe = d => hit(s, hold.clone().addScaledVector(d, 2), d.clone().negate()), h0 = probe(aim) || { p: hold.clone().addScaledVector(aim, e.x), n: aim.clone() }, sd = V(0, 1, 0).cross(aim).normalize(), nr = aim.clone().multiplyScalar(1.2), rc = k * .62; let lift = 0;
  const ringP = Array.from({ length: 16 }, (_, i) => { const w = rc * (i % 2 ? 1 : .55) / h0.p.distanceTo(hold); return probe(aim.clone().addScaledVector(sd, Math.cos(i * .785) * w).addScaledVector(V(0, 1, 0), Math.sin(i * .785) * w).normalize()); }).filter(Boolean); for (const q of ringP) nr.add(q.n.clone().multiplyScalar(.12)); nr.normalize(); for (const q of ringP) lift = Math.max(lift, Math.min(k * .8, q.p.clone().sub(h0.p).dot(nr))); // rest on the highest lock of hair under it
  const cp = h0.p.clone().addScaledVector(nr, lift - k * .03); disc(p, colour, cp, nr, rc, k * .2); disc(p, lite, cp.clone().addScaledVector(nr, k * .17), nr, rc * .46, k * .07); 
  const from = c.getPoint(.3), to = cp.clone().addScaledVector(nr, k * .08), dir = to.clone().sub(from), leave = to.clone().addScaledVector(dir.clone().addScaledVector(nr, -dir.dot(nr)).normalize(), -rc * .96), wire = [from.clone().add(V(side * R * .2, 0, 0))]; for (let i = 1; i < 6; i++) { const q = from.clone().lerp(leave, i / 6).add(V(0, -k * .34 * Math.sin(i / 6 * PI), 0)), d = q.clone().sub(hold).normalize(), far = [0, 1, 2, 3, 4].map(j => probe(d.clone().add(V(0, j === 1 ? .06 : j === 2 ? -.06 : 0, j === 3 ? .06 : j === 4 ? -.06 : 0)).normalize())).reduce((n, h) => Math.max(n, h ? h.p.distanceTo(hold) : 0), 0); if (far) q.copy(hold).addScaledVector(d, far + k * .07); wire.push(q); } // a cable lies over the hair, never through it wire.push(leave); p.add(rod(wire, [k * .058, k * .058], { n: 6, m: 22 }), dark, [0, 0, 0], SELF);
}
function eyeAid(p, H, kind) {
  const { s, eye: [ex, ey, er], ear: e } = H, on = (x, y, up) => { const h = hit(s, V(x, y, 2), V(0, 0, -1)); return V(x, y, (h ? h.p.z : .3) + up); }, oval = (cx, cy, rx, ry, up, q = 1, m = 28) => Array.from({ length: m }, (_, i) => { const a = i / m * 2 * PI, pw = v => Math.sign(v) * Math.abs(v) ** q; return on(cx + rx * pw(Math.cos(a)), cy + ry * pw(Math.sin(a)), up); });
  const loop = (l, r, c) => p.add(new T.TubeGeometry(new T.CatmullRomCurve3(l, true), 32, r, 6, true).toNonIndexed(), c, [0, 0, 0], FLAT), face = (l, z, c, o) => { const P = [], I = [], m = V(0, 0, 0); l.forEach(q => m.addScaledVector(q, 1 / l.length)); m.z += z; const k = l.length, r1 = l.map(q => q.clone().lerp(m, .45).add(V(0, 0, z * .75))); for (const q of [...l, ...r1, m]) P.push(q.x, q.y, q.z); for (let i = 0; i < k; i++) { const j = (i + 1) % k; I.push(i, j, k + i, j, k + j, k + i, k + i, k + j, 2 * k); } p.add(shape(P, I), c, [0, 0, 0], o); };
  if (kind === 'patchL' || kind === 'patchR') { const x = (kind === 'patchL' ? 1 : -1) * ex, l = oval(x, ey + er * .05, er * 1.12, er * 1.25, .03); face(l, .012, '#e8c3a0', SELF); loop(l, .006, '#cf9f78'); return; } // a stick-on patch, worn on the skin
  const dark = kind === 'dark', c = dark ? '#26262e' : '#34405e', r = dark ? .0085 : .011; for (const q of [-1, 1]) { const l = oval(q * (ex + .002), ey - .004, er * 1.12, er * (dark ? .92 : 1.0), .024, dark ? .72 : .85); loop(l, r, c); if (dark) face(l, .012, '#2d2d38', { grad: [.9, 1.5], j: 0 }); else { loop(oval(q * (ex + .002), ey - .004, er * .97, er * .85, .034, .85), .0034, '#b9d2e2'); } // the edge of a thick lens shows inside the rim
    const a = on(q * (ex + er * 1.13), ey + er * .2, .024), arm = [a]; for (let i = 1; i <= 6; i++) { const t = i / 6, z = lerp(a.z, e.z - e.rz * .2, t), y = lerp(a.y, e.y + e.ry * .95, t), h = hit(s, V(q * 2, y, z), V(-q, 0, 0)); arm.push(V(q * Math.max(h ? Math.abs(h.p.x) + .008 : 0, t < .4 ? Math.abs(a.x) : 0), y, z)); } p.add(rod(arm, [r * .85, r * .8], { n: 6, m: 14 }), c, [0, 0, 0], FLAT); }
  p.add(rod([on(-ex + er * 1.0, ey + er * .2, .026), on(0, ey + er * .36, .02), on(ex - er * 1.0, ey + er * .2, .026)], [r, r], { n: 6, m: 8 }), c, [0, 0, 0], FLAT);
}

/* ---------- on arms and legs ---------- */
const SIDE = { L: 1, R: -1 }, FORE = s => s > 0 ? 'fR' : 'fL', UPPER = s => s > 0 ? 'aR' : 'aL', SHIN = s => s > 0 ? 'sR' : 'sL', THIGH = s => s > 0 ? 'lR' : 'lL';
const meshOn = (bone, p) => { const m = new T.Mesh(p.geometry(), skinMat()); m.castShadow = true; m.receiveShadow = true; bone.add(m); return m; };
// is a vertex of this limb bare skin? compares with the head
const sockish = (r, g, b) => r > .55 && Math.min(r, g, b) / Math.max(r, g, b) > .8;
const bareOf = me => { const H = measureHead(me), s = H.s, n = hit(s, V(.02, -.13, 3), V(0, 0, -1)); const c = n ? [s.col[n.i * 3], s.col[n.i * 3 + 1], s.col[n.i * 3 + 2]] : [1, .8, .7]; return (r, g, b) => { const a = chroma(...c), d = chroma(r, g, b); return Math.hypot(a[0] - d[0], a[1] - d[1]) < .014 && Math.abs(r / c[0] - 1) < .2; }; };
function limb(me, bone) { return skinOf(me, [me[bone]]); }
function wristSplint(me, s) { const L = limb(me, FORE(s)), low = Math.min(...L.pos.filter((_, i) => i % 3 === 1)), p = new Paint(); p.add(wrap(L, low * .5, low * .845, .009), '#3b4a66', [0, 0, 0], FLAT); for (const y of [.56, .66, .75]) p.add(wrap(L, low * y, low * (y + .045), .013, { m: 2 }), '#7f8da6', [0, 0, 0], SELF); return meshOn(me[FORE(s)], p); }
function ankleBrace(me, s, colour) { const L = limb(me, SHIN(s)), len = me.rig?.shin || .2, p = new Paint(); p.add(wrap(L, -len * .16, -len * .98, .011, { a0: PI * .42, a1: PI * 1.58, n: 16, m: 6 }), shade(colour, .45, '#ffffff'), [0, 0, 0], FLAT).add(wrap(L, -len * .2, -len * .36, .015, { m: 2 }), shade(colour, .1), [0, 0, 0], FLAT); return meshOn(me[SHIN(s)], p); } // a shell behind the calf that goes into the shoe, one strap in front
function newLeg(me, s, colour) { // below the knee: socket, metal post, then the shoe
  const L = limb(me, SHIN(s)), bare = bareOf(me), P = me.mesh.geometry.attributes.position, len = me.rig?.shin || .2, sk = me.mesh.skeleton, id = sk.bones.indexOf(me[SHIN(s)]), inv = sk.boneInverses[id], back = inv.clone().invert(), v = V(0, 0, 0), p = new Paint(); let any = 0; const seen = new Set(); p.add(wrap(L, -len * .1, -len * .52, .009, { m: 5 }), colour, [0, 0, 0], FLAT);
  for (let k = 0; k < L.at.length; k++) { const i = L.at[k]; if (seen.has(i)) continue; const co = [L.col[k * 3], L.col[k * 3 + 1], L.col[k * 3 + 2]], sock = sockish(...co) && L.pos[k * 3 + 1] > -len * .92; if (!sock && !bare(...co)) continue; v.fromBufferAttribute(P, i).applyMatrix4(inv); const q = smooth(-len * .3, -len * .5, v.y); if (!q) continue; seen.add(i); if (!sock) any++; v.x *= 1 - q * .85; v.z *= 1 - q * .85; v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; if (!any) return null; // under long trousers nothing shows
  p.add(rod([V(0, -len * .48, 0), V(0, -len * .62, 0)], [.036, .02], { n: 12, m: 5 }), shade(colour, .35), [0, 0, 0], FLAT); bar(p, '#c3cad0', [0, -len * .6, 0], [0, -len * 1.15, 0], .0145, 10); p.cyl('#7e878f', 0, -len * .7, 0, .02, .02, .014, FLAT, 12); return meshOn(me[SHIN(s)], p);
}
function newArm(me, s, colour) { // below the elbow: a coloured socket and a grey hand; the sleeve stays as it is
  const L = limb(me, FORE(s)), bare = bareOf(me), Q = me.mesh.geometry.attributes.color, low = Math.min(...L.pos.filter((_, i) => i % 3 === 1)), c1 = new T.Color(colour), c2 = new T.Color('#5a606b'), p = new Paint(); let any = 0; for (let k = 0; k < L.at.length; k++) if (bare(L.col[k * 3], L.col[k * 3 + 1], L.col[k * 3 + 2]) && L.pos[k * 3 + 1] < low * .14) { const y = L.pos[k * 3 + 1], c = y < low * .66 ? c2 : c1, q = 1 + (y / low - .5) * -.15; Q.setXYZ(L.at[k], c.r * q, c.g * q, c.b * q); any++; } Q.needsUpdate = true;
  p.add(wrap(L, low * .62, low * .69, .005, { m: 2 }), '#c3cad0', [0, 0, 0], SELF); if (any > 60) p.add(wrap(L, low * .12, low * .19, .006, { m: 2 }), shade(colour, .3), [0, 0, 0], SELF); return meshOn(me[FORE(s)], p);
}

/* ---------- held in the hand: these stand on the ground, so they belong to the figure's root ---------- */
function canePaint(L) { const p = new Paint(); bar(p, '#23242a', [0, 0, 0], [0, -.2, 0], .017, 8); bar(p, '#fbfaf5', [0, -.2, 0], [0, -L * .8, 0], .0125, 8, SELF); bar(p, '#d63c34', [0, -L * .8, 0], [0, -L + .05, 0], .013, 8, SELF); for (const k of [.4, .6]) bar(p, '#c9ced2', [0, -L * k, 0], [0, -L * k - .012, 0], .0145, 8, SELF); p.add(rod([V(0, -L + .055, 0), V(0, -L + .012, 0)], [.013, .021], { n: 8, m: 3 }), '#fbfaf5', [0, 0, 0], SELF); p.add(G.torus(.03, .005), '#23242a', [0, .03, 0], { s: [.7, 1.2, 1], j: 0 }); return p; } // white with a red part near the tip, dark grip with a loop
function crutchPaint(L, colour) { const p = new Paint(); bar(p, '#aab2b9', [0, .015, 0], [0, -L * .55, 0], .0155, 10); bar(p, '#d5dade', [0, -L * .5, 0], [0, -L + .03, 0], .012, 8); p.cyl('#7e878f', 0, -L * .56, 0, .019, .019, .03, FLAT, 10); p.add(rod([V(0, -L + .045, 0), V(0, -L + .008, 0)], [.016, .026], { n: 10, m: 3 }), '#2f3036', [0, 0, 0], FLAT); bar(p, '#2f3036', [0, .004, -.022], [0, .004, .075], .017, 10); p.add(G.ball(1), colour, [0, .004, .083], { s: .017, ...FLAT }); return p; } // the handle points forward
function cuffPaint(me, s, colour, hand) { const L = limb(me, FORE(s)), p = new Paint(), y = -hand * .36, x = -s; let r = .05; for (const a of [0, 1.57, 3.14, 4.71]) { const h = hit(L, V(Math.sin(a), y, Math.cos(a)), V(-Math.sin(a), 0, -Math.cos(a))); if (h) r = Math.max(r, Math.hypot(h.p.x, h.p.z)); } r += .012; const g = new T.TorusGeometry(r, .0125, 6, 22, PI * 1.45); g.rotateZ(PI * .775); g.rotateX(PI / 2); p.add(g.toNonIndexed(), colour, [0, y, 0], { s: [1, 2.3, 1], ...FLAT }); bar(p, '#aab2b9', [0, y, -r], [0, -hand * .96, -.012], .0135, 8); return p; } // open in front, bar behind the arm
function framePaint(h, w, d) { const p = new Paint(), M = '#b9c1c7', K = '#2f3036'; for (const s of [-1, 1]) { const x = s * w, X = s * (w + .035); p.add(rod([V(X, .045, d), V(x, h * .82, d * .86), V(x, h, d * .62), V(x, h, .02), V(x, h * .82, -.05), V(X, .03, -.1)], [.0135, .0135], { n: 8, m: 26 }), M, [0, 0, 0], FLAT); bar(p, K, [x, h, d * .5], [x, h, .05], .02, 10); bar(p, M, [s * (w + .02), h * .36, d * .94], [s * (w + .02), h * .36, -.08], .0105, 8); p.add(G.torus(.034, .015), K, [X + s * .02, .049, d], { r: [0, PI / 2, 0], ...FLAT }).add(G.ball(1), M, [X + s * .02, .049, d], { s: [.012, .02, .02], ...FLAT }); p.add(rod([V(X, .05, -.093), V(X, .01, -.103)], [.017, .024], { n: 8, m: 2 }), K, [0, 0, 0], FLAT); } bar(p, M, [-w, h * .78, d * .87], [w, h * .78, d * .87], .012, 8); bar(p, M, [-w - .015, h * .45, d * .95], [w + .015, h * .45, d * .95], .0105, 8); return p; } // two front wheels, rubber feet behind, open towards the person

/* ---------- moving with them ---------- */
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), DOWN = V(0, -1, 0), tS = V(0, 0, 0), tT = V(0, 0, 0), tE = V(0, 0, 0), tP = V(0, 0, 0), tU = V(0, 0, 0);
// bend shoulder and elbow so that the hand reaches a point given in the figure's own space
function reach(me, s, to, hand, elbowOut = .35) {
  const up = me[UPPER(s)], fo = me[FORE(s)], l1 = Math.abs(fo.position.y), l2 = hand; me.chest.updateWorldMatrix(true, false); tT.copy(to); me.chest.worldToLocal(me.root.localToWorld(tT)); tS.copy(up.position); tU.copy(tT).sub(tS); const d = clamp(tU.length(), Math.abs(l1 - l2) + .01, l1 + l2 - .002); tU.normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sn = Math.sqrt(Math.max(0, 1 - c * c));
  tP.set(s * elbowOut, -.2, -1); tP.addScaledVector(tU, -tP.dot(tU)).normalize(); tE.copy(tU).multiplyScalar(l1 * c).addScaledVector(tP, l1 * sn); q1.setFromUnitVectors(DOWN, tE.clone().normalize()); up.quaternion.copy(q1); tU.multiplyScalar(d).sub(tE).normalize().applyQuaternion(q1.invert()); q2.setFromUnitVectors(DOWN, tU); fo.quaternion.copy(q2);
}
const stand = (m, top, foot) => { m.position.copy(top); m.quaternion.setFromUnitVectors(DOWN, tU.copy(foot).sub(top).normalize()); };

// Put devices on a figure. a: an avatar or any object with the aid keys. Returns { stow(bool), dispose() }; the figure's own update() then does the rest.
export function wearAids(me, a) {
  me.aids?.dispose(); a = fixAids(a); if (Object.keys(AID_OPT).every(k => a[k] === 'none')) return me.aids = null; const seed = seedNow(), colour = AID_COLOURS[a.aidC][1], parts = [], held = []; let post = null;
  const head = new Paint(), H = a.aidEar !== 'none' || a.aidEye !== 'none' ? measureHead(me) : null, rm = a.aidRM === 'on';
  if (a.aidEar !== 'none') { const m = a.aidEar.match(/(hear|ci)([LR2])/g); for (const q of m) { const [, k, s] = q.match(/(hear|ci)(.)/); for (const w of s === '2' ? [1, -1] : [SIDE[s]]) earAid(head, H, w, k, colour, rm); } }
  if (a.aidEye !== 'none') eyeAid(head, H, a.aidEye); if (head.p.length) parts.push(meshOn(me.head, head));
  const sides = k => k.endsWith('2') ? [1, -1] : [SIDE[k.slice(-1)]], leg = a.aidLeg, arm = a.aidArm;
  if (leg !== 'none') for (const s of sides(leg)) parts.push(leg.startsWith('afo') ? ankleBrace(me, s, colour) : newLeg(me, s, colour)); if (arm !== 'none') for (const s of sides(arm)) parts.push(arm.startsWith('wrist') ? wristSplint(me, s) : newArm(me, s, colour));
  const old = !me.rig, shY = me.rig?.shoulderY || .925, shX = me.rig?.shoulderX || .208, up = Math.abs(me.fL.position.y), low = me.rig?.fore ? me.rig.fore - .005 : .215, reachL = up + low, hipX = me.rig?.hipX || .115, legL = me.rig ? me.rig.thigh + me.rig.shin + me.rig.foot : .45, walk = a.aidWalk; let gone = false;
  if (walk === 'cane') { // the right hand holds it; the tip touches the side opposite the foot that lands
    const L = shY * 1.02, m = meshOn(me.root, canePaint(L)), g = V(0, 0, 0), tip = V(0, 0, 0); held.push(m); post = () => { const w = smooth(0, .25, me.run), c = Math.cos(me.phase), y = lerp(shY * .7, shY * .66, w); g.set(lerp(-shX - .05, -.03, w), y, lerp(.2, shX + .16, w)); reach(me, -1, g, low, .5); // still: upright beside the shoulder. walking: in front of the middle of the body
      tip.set(lerp(-shX - .1, c * (shX + .1), w), .012 + w * .025 * Math.abs(Math.sin(me.phase)), 0); const top = lerp(L * .24, .04, w); // the cane passes through the hand
      const dy = g.y - tip.y, dx = tip.x - g.x, l = L - top, z = Math.sqrt(Math.max(.0004, l * l - dy * dy - dx * dx)); tip.z = lerp(g.z + .03, g.z + z, w); stand(m, g, tip); const d = g.distanceTo(tip); m.position.addScaledVector(tU, -(L - d)); }; }
  if (walk.startsWith('crutch')) { const ss = walk === 'crutches' ? [1, -1] : [SIDE[walk.slice(-1)]], hy = shY - reachL * .955, L = Math.hypot(hy, .1), pr = ss.map(s => { const m = meshOn(me.root, crutchPaint(L, colour)), c = meshOn(me[FORE(s)], cuffPaint(me, s, colour, low)); held.push(m, c); return [s, m]; }), h = V(0, 0, 0), tip = V(0, 0, 0);
    post = () => { for (const [s, m] of pr) { const th = me[THIGH(-s)].rotation.x, kn = me[SHIN(-s)].rotation.x, w = smooth(0, .25, me.run), z = -Math.sin(clamp(th, -.75, .75)) * legL * w; tip.set(s * (shX + .13), .006 + w * clamp(kn, 0, 1.4) * .05, .12 + z); h.set(s * (shX + .055), 0, .055 + z * .42); h.y = tip.y + Math.sqrt(Math.max(.01, L * L - (h.x - tip.x) ** 2 - (h.z - tip.z) ** 2)); reach(me, s, h, low, .25); stand(m, h, tip); } }; } // each crutch moves with the opposite foot
  if (walk === 'frame') { const h = shY - reachL * .93, w = shX + .08, d = .34, m = meshOn(me.root, framePaint(h, w, d)), t = V(0, 0, 0); held.push(m); m.position.z = .06; post = () => { for (const s of [1, -1]) { t.set(s * w, h + .012, .06 + d * .28); reach(me, s, t, low, .3); } me.hip.rotation.x += .05; }; }
  const base = me.update; const run = (dt, t) => { base(dt, t); if (!gone && post && me.root.visible) post(dt, t); }; if (post) { me.update = run; post(0, 0); } reseed(seed);
  const api = { a, stow(on) { gone = !!on; for (const m of held) m.visible = !on; }, get stowed() { return gone; }, dispose() { gone = true; for (const m of [...parts, ...held]) if (m) { m.removeFromParent(); m.geometry.dispose(); } if (me.update === run) me.update = base; if (me.aids === api) me.aids = null; } }; return me.aids = api; // changed skin (new arm or leg) comes back when the figure is made again
}
