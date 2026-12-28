// One marker for "go here", the same in every hall: rings that rise in waves, a soft column of light, a bouncing arrow with the
// words of the sign, and chevrons on the floor from the student to the place. Stronger when the student stands still; steady in calm mode.
import { T, G, Paint, lerp } from './core.js?v=12282350';
const { PI, sin, max, min, hypot, atan2 } = Math, N = 16, GOLD = '#ffc93c';
const mat = (o = {}) => new T.MeshBasicMaterial({ color: GOLD, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, ...o });
export function makeMarker() {
  const g = new T.Group(), beamC = document.createElement('canvas'); beamC.width = 4; beamC.height = 64; { const q = beamC.getContext('2d'), a = q.createLinearGradient(0, 64, 0, 0); a.addColorStop(0, 'rgba(255,255,255,.75)'); a.addColorStop(.35, 'rgba(255,255,255,.28)'); a.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = a; q.fillRect(0, 0, 4, 64); }
  const bt = new T.CanvasTexture(beamC), at = new T.Group(); g.add(at);
  const disc = new T.Mesh(new T.CircleGeometry(1.05, 36), mat({ opacity: .4 })); disc.rotation.x = -PI / 2; disc.position.y = .03; const rim = new T.Mesh(new T.RingGeometry(1.0, 1.22, 40), mat({ color: '#fff3c0', opacity: .95 })); rim.rotation.x = -PI / 2; rim.position.y = .045;
  const waves = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1.12, .055, 6, 40), mat()); m.rotation.x = PI / 2; at.add(m); return m; }), beam = new T.Mesh(new T.CylinderGeometry(1.02, 1.12, 4.4, 28, 1, true), mat({ map: bt, opacity: .8 })); beam.position.y = 2.2; at.add(disc, rim, beam);
  const p = new Paint(); p.add(G.cyl(1, .02, 5), GOLD, [0, .32, 0], { s: [.5, .64, .5] }).add(G.cyl(1, 1, 5), GOLD, [0, .86, 0], { s: [.2, .5, .2] }); const arrow = p.mesh(new T.MeshBasicMaterial({ vertexColors: true, fog: false }), false); at.add(arrow);
  const s = new T.Shape(); for (const [i, q] of [[-.36, -.24], [0, .16], [.36, -.24], [.36, .04], [0, .44], [-.36, .04]].entries()) i ? s.lineTo(...q) : s.moveTo(...q); const cg = new T.ShapeGeometry(s); cg.rotateX(-PI / 2); const feet = new T.InstancedMesh(cg, mat({ color: '#ffffff', opacity: .95 }), N); feet.frustumCulled = false; feet.renderOrder = 2; g.add(feet); for (let i = 0; i < N; i++) feet.setColorAt(i, new T.Color(GOLD));
  const M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), V = new T.Vector3(), K = new T.Vector3(), col = new T.Color(), c1 = new T.Color('#f07a12'), c2 = new T.Color('#ffd23d'); let idle = 0, lx = 0, lz = 0;
  /** at (x, z) in the group; way = [[x, z], ...] from the student to it */
  function update(dt, t, x, z, me, way, calm) {
    if (hypot(me[0] - lx, me[1] - lz) > .05) { idle = max(0, idle - dt * 3); lx = me[0]; lz = me[1]; } else idle = min(1, idle + dt / 5); const strong = calm ? .5 : idle; at.position.set(x, 0, z);
    waves.forEach((m, i) => { const k = calm ? [.02, .22, .45][i] : (t * (.45 + strong * .25) + i / 3) % 1; m.position.y = .08 + k * 2.1; const r = 1 + (calm ? 0 : sin(k * PI) * .12 * (1 + strong)) - k * .18; m.scale.set(r, r, 1 + strong); m.material.opacity = calm ? .8 - i * .2 : (1 - k) * .95; });
    const b = calm ? 0 : Math.abs(sin(t * (2.6 + strong * 1.2))); arrow.position.y = 1.55 + b * (.28 + strong * .25); arrow.rotation.y = calm ? 0 : t * 1.4; arrow.scale.setScalar(1 + strong * .25); disc.material.opacity = .32 + (calm ? .1 : .14 * (1 + sin(t * 4))); beam.material.opacity = .55 + strong * .4; rim.scale.setScalar(1 + (calm ? 0 : .06 * sin(t * 4)));
    const L = [me, ...way]; let tot = 0; for (let i = 1; i < L.length; i++) tot += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); const gap = .95, from = .9, to = tot - 1.3, sh = calm ? 0 : t * 1.1 % 1 * gap; let n = 0;
    for (let d = from + sh; d < to && n < N; d += gap) { let q = d, i = 1; while (i < L.length - 1 && q > hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])) { q -= hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); i++; } const a = L[i - 1], c = L[i], h = hypot(c[0] - a[0], c[1] - a[1]) || 1, e = min(1, (d - from) / .6, (to - d) / .6 + .15); V.set(lerp(a[0], c[0], q / h), .055, lerp(a[1], c[1], q / h)); Q.setFromAxisAngle(Y, atan2(-(c[0] - a[0]), -(c[1] - a[1]))); K.setScalar(max(.01, e) * (1.3 + strong * .25)); feet.setMatrixAt(n, M.compose(V, Q, K)); feet.setColorAt(n, col.copy(c1).lerp(c2, .5 + .5 * sin(d * 1.6 - (calm ? 0 : t * 6)))); n++; }
    feet.count = n; feet.instanceMatrix.needsUpdate = true; if (feet.instanceColor) feet.instanceColor.needsUpdate = true; return arrow.position.y; }
  return { g, update, dispose() { bt.dispose(); } };
}
