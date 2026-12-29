// ponytails, pigtails and plait loops that swing: two points per tail hang from the hair tie on springs and are followed by two bones.
// a: the tie, m: the middle, e: the end, all as drawn (blender/hair_pony.py, hair_loops.py); n: away from the head; w: how stiff; cone: the furthest it turns
import { T, clamp, smooth } from './core.js?v=12300216';
const two = (a, m, e, o) => [-1, 1].map(s => ({ a: [a[0] * s, a[1], a[2]], m: [m[0] * s, m[1], m[2]], e: [e[0] * s, e[1], e[2]], n: [s * .92, 0, -.39], side: s, ...o }));
export const SWING = {
  yponyhigh: [{ a: [0, 1.590, -.225], m: [.004, 1.465, -.373], e: [-.012, 1.185, -.355], n: [0, 0, -1], w: 10.5, cone: .75 }],
  yponylow: [{ a: [0, 1.250, -.195], m: [.003, 1.113, -.240], e: [-.010, .963, -.234], n: [0, 0, -1], w: 11, cone: .7, pack: .075 }],
  ypigs: two([.262, 1.456, -.126], [.322, 1.375, -.127], [.342, 1.282, -.112], { w: 12, cone: .8 }),
  yloops: two([.255, 1.475, -.105], [.285, 1.385, -.118], [.275, 1.290, -.115], { w: 15, cone: .4 }),
};
const V = () => new T.Vector3(), Q = () => new T.Quaternion();
// which of a hair part's points follow which bone; t: how far along the tail (0 on the head)
export function weigh(S, m, o, J, W) { const { tails } = S; for (let i = 0; i < m.n; i++) { const t = m.C[i * 3 + 1]; if (t < .003) continue; const q = tails.length > 1 ? tails[m.P[i * 3] < 0 ? 0 : 1] : tails[0], k = smooth(0, .16, t), b = smooth(.32, .74, t), j = (o + i) * 4; J[j + 1] = q.i1; J[j + 2] = q.i2; J[j] = S.head; J[j + 3] = 0; W[j] = 1 - k; W[j + 1] = k * (1 - b); W[j + 2] = k * b; W[j + 3] = 0; } }
export function makeSwing(name, head, headAt, headIndex, bone, count, shape, packed) {
  const L = SWING[name]; if (!L) return null;
  const S = { name, head: headIndex, tails: L.map(q => { const [a, m, e] = [q.a, q.m, q.e].map(p => { const r = [...p]; shape(r, 1); return V().set(r[0], r[1] - headAt, r[2]); }), b1 = bone('sw1', head, a.x, a.y, a.z), i1 = count() - 1, s1 = m.clone().sub(a), b2 = bone('sw2', b1, s1.x, s1.y, s1.z), i2 = count() - 1, s2 = e.clone().sub(m);
    return { ...q, a, m, e, b1, b2, i1, i2, d1: s1.clone().normalize(), d2: s2.clone().normalize(), nv: V().set(...q.n).normalize(), x1: V(), x2: V(), v1: V(), v2: V(), A: V(), R1: V(), R2: V(), A0: V(), P1: V(), P2: V(), out: q.pack && packed ? q.pack : 0, on: false }; }) };
  const Mi = new T.Matrix4(), va = V(), f = V(), A = V(), r1 = V(), r2 = V(), l1 = V(), l2 = V(), qi = Q();
  // keep a point at its length from where it hangs, and inside its cone
  const hold = (x, from, rest, len, cone) => { f.copy(x).sub(from); const l = f.length() || 1e-6; f.multiplyScalar(1 / l); va.copy(rest).sub(from).normalize(); const an = f.angleTo(va); if (an > cone) f.lerp(va, 1 - cone / an).normalize(); x.copy(from).addScaledVector(f, len); };
  S.rest = () => { for (const q of S.tails) { q.on = false; q.b1.quaternion.identity(); q.b2.quaternion.identity(); } };
  S.step = (dt, t) => {
    if (!(dt > 0)) { S.rest(); return; } head.updateWorldMatrix(true, false); const M = head.matrixWorld; Mi.copy(M).invert();
    for (const q of S.tails) {
      q.A.copy(q.a).applyMatrix4(M); q.R1.copy(q.m).applyMatrix4(M); q.R2.copy(q.e).applyMatrix4(M); const n1 = q.R1.distanceTo(q.A), n2 = q.R2.distanceTo(q.R1);
      if (!q.on || dt > .3 || q.A.distanceTo(q.A0) > 1 || !Number.isFinite(q.x1.x + q.x2.x)) { q.x1.copy(q.R1); q.x2.copy(q.R2); q.v1.set(0, 0, 0); q.v2.set(0, 0, 0); q.A0.copy(q.A); q.P1.copy(q.R1); q.P2.copy(q.R2); q.on = true; } // first time, after a jump to another place, after a long pause: start from rest
      const n = clamp(Math.ceil(dt * 60), 1, 4), h = Math.min(dt, .066) / n, w2 = q.w * q.w, c = 2 * .42 * q.w, ax = (q.A.x - q.A0.x) / dt, ay = (q.A.y - q.A0.y) / dt, az = (q.A.z - q.A0.z) / dt;
      for (let k = 1; k <= n; k++) { const u = k / n; A.lerpVectors(q.A0, q.A, u); r1.lerpVectors(q.P1, q.R1, u); r2.lerpVectors(q.P2, q.R2, u); r2.addScaledVector(f.copy(q.x1).sub(r1), 1.15);
        for (const [x, v, r, g] of [[q.x1, q.v1, r1, 1], [q.x2, q.v2, r2, .62]]) { const b = Math.sin(t * 1.7 + (q.side || 0)) * .0035; f.copy(x); // the air slows it a little, so it trails behind somebody who walks
          v.x += (w2 * g * (r.x + b - x.x) - c * (v.x - ax * .84)) * h; v.y += (w2 * g * (r.y - x.y) - c * (v.y - ay * .9)) * h; v.z += (w2 * g * (r.z + b - x.z) - c * (v.z - az * .84)) * h; x.addScaledVector(v, h); }
        l1.copy(q.x1); l2.copy(q.x2); hold(q.x1, A, r1, n1, q.cone); r2.lerpVectors(q.P2, q.R2, u).add(f.copy(q.x1).sub(r1)); hold(q.x2, q.x1, r2, n2, q.cone); q.v1.addScaledVector(l1.sub(q.x1), -.6 / h * .5); q.v2.addScaledVector(l2.sub(q.x2), -.6 / h * .5); }
      q.A0.copy(q.A); q.P1.copy(q.R1); q.P2.copy(q.R2);
      // as seen from the head: never into the head, neck or bag
      l1.copy(q.x1).applyMatrix4(Mi); l2.copy(q.x2).applyMatrix4(Mi); let d = f.copy(l1).sub(q.m).dot(q.nv); if (d < q.out * .5 - .012) l1.addScaledVector(q.nv, q.out * .5 - .012 - d); d = f.copy(l2).sub(q.e).dot(q.nv); if (d < q.out - .02) l2.addScaledVector(q.nv, q.out - .02 - d);
      q.b1.quaternion.setFromUnitVectors(q.d1, f.copy(l1).sub(q.a).normalize()); qi.copy(q.b1.quaternion).invert(); q.b2.quaternion.setFromUnitVectors(q.d2, f.copy(l2).sub(l1).applyQuaternion(qi).normalize());
    } };
  return S;
}
