// Living air: sun shafts, dust, gusts, wind streaks, carried leaves, cloud shadows, water glitter, dawn mist, golden hour and lamp halos.
// Everything is anchored in the world or wraps around the player, moves on the GPU, and costs at most five small draw calls.
import { T, U, GLSL, MAT, WORLD, clamp, smooth, lerp } from './core.js?v=12290648';
import * as P from './props.js?v=12290648';

const DIR = [.93, .37], SUN = new T.Vector3(22, 42, 24).normalize(); // the same direction as the shadow light in main.js
let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // own seed, so the rest of the world stays as it was
const wrap = (v, s) => ((v % s) + s) % s;

export function initAtmosphere({ scene, cam, renderer, W, U: u0 = U, tier = 'high', calm = false }) {
  const hi = tier === 'high', low = tier === 'low', root = new T.Group(); root.name = 'atmosphere'; scene.add(root);
  const uni = { uTime: U.time, uBend: U.bend, uFocus: U.focus, uEye: U.eye, uWind: U.wind, uAir: U.air, uNight: U.night, uField: U.field, uTint: U.tint };
  const field = `uniform sampler2D uField; float landY(vec2 p){ return texture2D(uField, (p - vec2(${WORLD.x0}., ${WORLD.z0}.)) / vec2(${WORLD.w}., ${WORLD.d}.)).r; }`;
  const add = (geo, extra, vert, frag, blend = {}) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, ...blend, uniforms: { ...uni, ...extra }, vertexShader: GLSL.uni + vert, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = 5; root.add(m); return m; };
  const quads = (n, attrs) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); for (const k in attrs) g.setAttribute(k, new T.InstancedBufferAttribute(attrs[k], attrs[k].length / n)); g.instanceCount = n; return g; };
  const sunTint = { value: new T.Color(1, .9, .66) }, shaft = { value: 0 }, mote = { value: 0 }, mistK = { value: 0 }, px = { value: 800 }, drift = { value: new T.Vector2() };

  /* ---------- extend the grass and water shaders without touching world.js (each step is skipped if its text is not there) ---------- */
  scene.traverse(o => { const m = o.material; if (!m?.isShaderMaterial || !m.uniforms || o.parent === root) return;
    if (m.vertexShader.includes('uAir') || m.fragmentShader.includes('uAir')) m.uniforms.uAir = U.air;
    if (m.vertexShader.includes('vec2 bendv =') && !m.vertexShader.includes('gustAt(p)')) { // grass and flowers lie over as the front arrives
      m.vertexShader = m.vertexShader.replace(/(vec2 bendv = [^;]*;)/, '$1 float gs_ = gustAt(p); bendv += gs_ * vec2(.93, .37) * (.95 + .2 * sin(uTime * 7. + p.x * 1.3)) * (1. - near);').replace('vC = mix(gc', 'vC = (1. + .16 * gs_ * position.y) * mix(gc'); m.needsUpdate = true; }
    if (m.fragmentShader.includes('float foam') && !m.fragmentShader.includes('ring_') && !low) { // sun glitter towards the light, and slow rings
      m.fragmentShader = m.fragmentShader.replace('c *= uTint;', `
        { vec2 e_ = normalize(uEye.xz - p + .001); float dist_ = length(uEye.xz - p), side_ = max(dot(-e_, normalize(vec2(${SUN.x.toFixed(3)}, ${SUN.z.toFixed(3)}))), 0.);
          vec2 g_ = p * vec2(2.2, 2.2) + vec2(uTime * .25, sin(uTime * .4) * .3), i_ = floor(g_), f_ = fract(g_) - .5; float r_ = h(i_), tw_ = pow(.5 + .5 * sin(uTime * (1.6 + r_ * 2.) + r_ * 40.), 6.);
          f_ += (vec2(r_, h(i_ + 7.)) - .5) * .5; float star_ = smoothstep(.16, .0, abs(f_.x) + abs(f_.y) * 2.4);
          c += vec3(1., .93, .72) * star_ * tw_ * step(.45, r_) * (.28 + .9 * side_ * side_) * smoothstep(.15, .9, dep) * smoothstep(75., 20., dist_) * (1. - uNight * .55);
          vec2 q_ = p / 6., j_ = floor(q_); float s_ = h(j_ + 3.), a_ = fract(uTime * (.09 + .05 * s_) + s_ * 9.), d_ = length((fract(q_) - .3 - .4 * vec2(s_, h(j_ + 11.))) * 6.), ring_ = d_ - a_ * 1.7;
          c += vec3(.22, .24, .22) * (smoothstep(.07, .0, abs(ring_)) + .6 * smoothstep(.06, .0, abs(ring_ + .32))) * (1. - a_) * smoothstep(0., .15, a_) * step(.62, s_) * smoothstep(.25, .6, dep) * smoothstep(45., 15., dist_); }
        c *= uTint;`); m.needsUpdate = true; } });

  /* ---------- sun shafts: a pool of slanted cards hung on real trees and building edges near the player ---------- */
  const anchors = [], m4 = new T.Matrix4(), v = new T.Vector3(), sc = new T.Vector3(), q4 = new T.Quaternion();
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.isInstancedMesh || o.material !== MAT.leaf) return; o.geometry.computeBoundingBox(); const h = o.geometry.boundingBox.max.y; if (h < 2.2) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.decompose(v, q4, sc); anchors.push([v.x, v.y, v.z, h * sc.y * .8, rnd()]); } });
  for (const b of P.boxes || []) for (const [x, z] of [[b[0] - .8, b[3] + .8], [b[1] + .8, b[3] + .8]]) if (W.groundAt(x, z) > .5) anchors.push([x, W.groundAt(x, z), z, 5, rnd()]);
  const NS = calm || low ? 0 : hi ? 30 : 12, RANGE = 30, near = []; let shafts = null, pick = 0, pickX = 1e9, pickZ = 1e9;
  if (NS) {
    const g = quads(NS, { a: new Float32Array(NS * 4), b: new Float32Array(NS * 4) }); g.attributes.a.setUsage(T.DynamicDrawUsage); g.attributes.b.setUsage(T.DynamicDrawUsage);
    shafts = add(g, { k: shaft, col: sunTint, L: { value: SUN } }, `attribute vec4 a, b; uniform vec3 L; uniform float k; varying vec2 vU; varying float vK, vS; varying float vG;
      void main(){ float len = a.w * 1.45 / L.y; vec3 wp = a.xyz + L * (position.y * len - .25); vec3 mid = a.xyz + L * len * .5, view = normalize(mid - uEye);
        vec3 s = cross(L, view); float edge = length(s); s /= max(edge, .05); wp += s * position.x * b.x * (.8 + .35 * (1. - position.y));
        vU = position.xy; vS = b.y; float away = length(a.xz - uFocus.xz), dCam = dot(mid - uEye, view);
        vec3 toC = mid - uEye; float t = clamp(dot(uFocus - uEye, toC) / dot(uFocus - uEye, uFocus - uEye), 0., 1.);
        float face = .42 + .75 * pow(max(dot(view, L) * .5 + .62, 0.), 2.); // stronger when looking into the light
        vK = k * b.z * face * smoothstep(${RANGE}., ${RANGE * .62}, away) * smoothstep(.25, .6, edge) * smoothstep(2.5, 6.5, dCam) * (.72 + .28 * sin(uTime * .35 + b.y * 30.));
        ${GLSL.bend.replaceAll('wp.xyz', 'wp')} gl_Position = vK < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(wp, 1.); }`,
      `uniform vec3 col; uniform float uTime; varying vec2 vU; varying float vK, vS; void main(){ float x = vU.x, e = 1. - x * x; float str = .62 + .38 * sin(x * 7. + vS * 40. + uTime * .13) * sin(x * 3.1 - vS * 17. - uTime * .09);
        float a = e * e * str * smoothstep(0., .22, vU.y) * smoothstep(1., .5, vU.y) * vK; gl_FragColor = vec4(col * a, 1.); }`);
  }
  const repick = (x, z) => { near.length = 0; for (const a of anchors) { const d = Math.hypot(a[0] - x, a[2] - z); if (d < RANGE && a[4] < .8) near.push([d * (.6 + a[4] * .8), a]); } near.sort((p, q) => p[0] - q[0]);
    const A = shafts.geometry.attributes.a, B = shafts.geometry.attributes.b, n = Math.min(NS, near.length); for (let i = 0; i < n; i++) { const t = near[i][1], r = t[4]; A.setXYZW(i, t[0] + (r - .4) * 2.4 - .6, t[1], t[2] + ((r * 7) % 1 - .5) * 2 - .6, t[3]); B.setXYZW(i, .55 + ((r * 13) % 1) * .75, r, .55 + ((r * 29) % 1) * .45, 0); } A.needsUpdate = B.needsUpdate = true; shafts.geometry.instanceCount = n; pickX = x; pickZ = z; };

  /* ---------- dust and leaves: one cloud of points; kind 0 dust (adds light), 1 leaf or petal (covers) ---------- */
  const NM = calm ? 24 : hi ? 190 : low ? 30 : 90, NL = calm ? 0 : hi ? 46 : low ? 8 : 22, NP = NM + NL, off = new Float32Array(NP * 4), kind = new Float32Array(NP); for (let i = 0; i < NP; i++) { off.set([rnd() * 100, rnd() * 100, rnd(), rnd()], i * 4); kind[i] = i < NM ? 0 : 1; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('off', new T.BufferAttribute(off, 4)); pg.setAttribute('kind', new T.BufferAttribute(kind, 1));
  const dust = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...uni, k: mote, col: sunTint, px, drift, uWetG: U.wetGround },
    vertexShader: `${GLSL.uni} ${field} attribute vec4 off; attribute float kind; uniform float k, px, uNight, uWetG; uniform vec2 drift; uniform vec3 uTint, col; varying vec4 vC; varying vec2 vR; varying float vL;
      void main(){ float S = kind < .5 ? 22. : 40.; vec2 c = uFocus.xz, w = off.xy + drift * (kind < .5 ? .16 + off.z * .1 : .75 + off.z * .5) + vec2(sin(uTime * .5 + off.w * 40.), cos(uTime * .42 + off.z * 40.)) * (kind < .5 ? .5 : .9);
        vec2 p = c + mod(w - c, S) - S * .5; float g = gustAt(p), y = max(landY(p), 0.), cyc = fract(uTime * (.035 + off.w * .03) + off.z * 7.);
        float hgt = kind < .5 ? .3 + 3.6 * fract(off.z * 5. + uTime * .012) : .12 + (1. - cyc) * (1.6 + 3.2 * off.w) + .8 * g * abs(sin(uTime * 1.3 + off.w * 30.));
        vec4 wp = vec4(p.x, y + hgt, p.y, 1.); float away = length(p - c), fade = smoothstep(S * .5, S * .36, away); ${GLSL.bend} vec4 mv = viewMatrix * wp; gl_Position = projectionMatrix * mv; float d = -mv.z;
        vL = kind; float a = uTime * (1.5 + 3. * off.z) + off.w * 20.; vR = vec2(cos(a), sin(a)) ; 
        if (kind < .5) { float tw = .5 + .5 * sin(uTime * (.8 + off.z * 1.4) + off.w * 50.); vC = vec4(col * k * fade * tw * tw * smoothstep(1., 3., d), 0.); gl_PointSize = min(px * (.05 + .05 * off.w) / d, 26.); }
        else { float show = smoothstep(.15, .6, uWetG) * fade * smoothstep(0., .08, cyc) * smoothstep(1., .93, cyc) * smoothstep(1.2, 2.5, d); vec3 lf = off.w < .34 ? vec3(.97,.66,.36) : off.w < .62 ? vec3(.98,.74,.78) : off.w < .84 ? vec3(.62,.78,.38) : vec3(.98,.84,.46); vC = vec4(lf * mix(uTint, vec3(.52,.55,.74), uNight), show); gl_PointSize = min(px * (.2 + .1 * off.z) / d, 40.); }
      }`,
    fragmentShader: `varying vec4 vC; varying vec2 vR; varying float vL; void main(){ vec2 q = gl_PointCoord - .5; if (vL < .5) { float r = smoothstep(.5, .0, length(q)); gl_FragColor = vec4(vC.rgb * r * r, 0.); return; }
      q = vec2(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x); q.y /= .3 + .7 * abs(vR.y * .8 + .2); float w = .19 * (1. - 4.6 * q.x * q.x), a = smoothstep(.04, -.01, abs(q.y) - w) * vC.a; if (a < .02) discard; gl_FragColor = vec4(vC.rgb * (.88 + .22 * step(0., q.y)) * a, a); }` }));
  dust.frustumCulled = false; dust.renderOrder = 6; root.add(dust);

  /* ---------- wind streaks: ribbons that run with the gust and curl once ---------- */
  const NW = calm || low ? 0 : hi ? 7 : 4, SEG = 48; let streaks = null; const born = [];
  if (NW) {
    const g = new T.InstancedBufferGeometry(), p = [], ix = []; for (let i = 0; i <= SEG; i++) { p.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(NW * 4).fill(-99), 4)); g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(NW * 2), 2)); g.instanceCount = NW; for (let i = 0; i < NW; i++) born.push(-99);
    streaks = add(g, {}, `attribute vec4 a; attribute vec2 b; varying float vA, vY; uniform float uNight;
      vec3 path(float s){ float l = smoothstep(.52, .74, s), th = l * 6.2832, run = s * 15. - l * 2.2; vec2 d = vec2(.93, .37), n = vec2(-.37, .93); float w = sin(s * 5. + b.x * 20.) * .55 * (1. - s * .4); float r = .34 + b.x * .26;
        vec3 o = a.xyz + vec3(d.x, 0., d.y) * (run + sin(th) * r) + vec3(n.x, 0., n.y) * w; o.y += (1. - cos(th)) * r + sin(s * 4. + b.x * 9.) * .3; return o; }
      void main(){ float age = (uTime - a.w) / b.y, head = age * 1.3, s = clamp(head - .3 + position.x * .3, 0., 1.); vec3 c = path(s), t = path(s + .01) - path(s - .01); vec3 sd = normalize(cross(t, c - uEye) + .0001); float tail = position.x * smoothstep(1., .88, position.x);
        vec4 wp = vec4(c + sd * position.y * .028 * tail, 1.); vY = position.y; vA = tail * step(0., age) * step(age, 1.) * smoothstep(0., .12, age) * smoothstep(1., .72, age) * smoothstep(2., 5., length(c - uEye)) * mix(.5, .2, uNight); ${GLSL.bend} gl_Position = projectionMatrix * viewMatrix * wp; }`,
      `varying float vA, vY; void main(){ gl_FragColor = vec4(vec3(1., .99, .94), vA * (1. - vY * vY * .8)); }`, { blending: T.NormalBlending });
  }
  const blow = (i, x, z, t) => { const A = streaks.geometry.attributes.a, B = streaks.geometry.attributes.b, s = (Math.random() - .5) * 20, b = 5 + Math.random() * 6, X = x - DIR[0] * b - DIR[1] * s, Z = z - DIR[1] * b + DIR[0] * s, l = 2 + Math.random() * .9; A.setXYZW(i, X, Math.max(W.groundAt(X, Z), W.groundAt(X + 7, Z + 3), 0) + .9 + Math.random() * 2.2, Z, t); B.setXY(i, Math.random(), l); A.needsUpdate = B.needsUpdate = true; born[i] = t + l; };

  /* ---------- dawn mist: a few wide soft cards low over water and shore ---------- */
  const NF = low ? 0 : calm ? 5 : hi ? 12 : 6; let mist = null;
  if (NF) { const a = new Float32Array(NF * 4); for (let i = 0; i < NF; i++) a.set([rnd() * 70, rnd() * 70, rnd(), rnd()], i * 4);
    mist = add(quads(NF, { a }), { k: mistK }, `${field} attribute vec4 a; uniform float k; varying vec2 vU; varying float vK, vS; void main(){ vec2 c = uFocus.xz, p = c + mod(a.xy + vec2(uTime * .25, uTime * .1) - c, 70.) - 35.; float y = landY(p), d = length(p - uEye.xz); vec2 e = normalize(p - uEye.xz);
        vec4 wp = vec4(p.x - e.y * position.x * (7. + 4. * a.z), max(y, 0.) - .25 + position.y * (2.2 + 1.4 * a.w), p.y + e.x * position.x * (7. + 4. * a.z), 1.); vU = position.xy; vS = a.z * 20.;
        vK = k * smoothstep(2.6, .4, y) * smoothstep(9., 17., d) * smoothstep(35., 25., length(p - c)); ${GLSL.bend} gl_Position = vK < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * wp; }`,
      `uniform vec3 uTint; uniform float uTime; varying vec2 vU; varying float vK, vS; void main(){ float x = 1. - vU.x * vU.x, w = .7 + .3 * sin(vU.x * 5. + vS + uTime * .2) * sin(vU.y * 4. + vS); gl_FragColor = vec4(vec3(1., .965, .92) * uTint, x * x * smoothstep(0., .3, vU.y) * smoothstep(1., .35, vU.y) * w * vK); }`, { blending: T.NormalBlending }); }

  /* ---------- lamp halos after dark ---------- */
  let halo = null; const lamps = P.lamps || []; if (lamps.length) { const a = new Float32Array(lamps.length * 3); lamps.forEach((l, i) => { const tall = l[1] > -34; a.set([l[0] + (tall ? .85 : .6), W.groundAt(l[0], l[1]) + (tall ? 3.34 : 1.75), l[1]], i * 3); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
    halo = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...uni, px }, vertexShader: `${GLSL.uni} uniform float px, uNight; varying float vK; void main(){ vec4 wp = vec4(position, 1.); float d0 = length(position.xz - uFocus.xz); ${GLSL.bend} vec4 mv = viewMatrix * wp; mv.z += .5; gl_Position = projectionMatrix * mv; vK = smoothstep(.2, .9, uNight) * smoothstep(75., 45., d0) * (.92 + .08 * sin(uTime * 3. + position.x)); gl_PointSize = vK < .01 ? 0. : min(px * 3.4 / -mv.z, 340.); }`,
      fragmentShader: 'varying float vK; void main(){ float r = max(1. - length(gl_PointCoord - .5) * 2., 0.); gl_FragColor = vec4(vec3(1., .66, .30) * (r * r * .34 + pow(r, 6.) * .3) * vK, 1.); }' })); halo.frustumCulled = false; halo.renderOrder = 5; root.add(halo); }

  /* ---------- the clock of the air ---------- */
  let sun = null, hemi = null; scene.traverse(o => { if (o.isDirectionalLight && !sun) sun = o; if (o.isHemisphereLight && !hemi) hemi = o; });
  const air = U.air.value, gold = new T.Color('#ffb066'), noonC = new T.Color(1, .88, .62), goldC = new T.Color(1, .62, .30), moonC = new T.Color(.34, .46, .8), warmG = new T.Color('#c9b07a'), groundC = hemi && hemi.groundColor.clone();
  let gust = 0, want = 0, next = 3, end = 0, travel = 0, prevN = U.night.value, rising = false, wait = 0; if (calm) air.set(0, 0, 0, 0);
  function update(dt, time, pos) {
    const n = U.night.value, d = U.day.value; if (n > prevN + 1e-5) rising = true; else if (n < prevN - 1e-5) rising = false; prevN = n;
    const dawn = d >= 0 ? smooth(.93, .985, d) + smooth(.075, .0, d) * (d < .5 ? 1 : 0) : rising ? 0 : smooth(.0, .06, n) * smooth(.7, .25, n); // without U.day only the last of the night counts as dawn
    const dusk = smooth(.02, .22, n) * smooth(.8, .4, n), golden = clamp(Math.max(dusk, dawn * .55 * smooth(.7, .2, n)));
    // light: longer, warmer sun at the ends of the day (main.js sets both lights afresh every step, so this never adds up)
    if (sun) { sun.color.lerp(gold, golden * .5); sun.intensity *= 1 + golden * .16; } if (hemi) hemi.groundColor.copy(groundC).lerp(warmG, golden * .7);
    // gusts: a lull, then four to seven seconds of wind that rolls across the land
    if (!calm) { if (time > next) { want = .55 + Math.random() * .6; end = time + 4 + Math.random() * 3; next = end + 4 + Math.random() * 6; } if (time > end) want = .08; gust += (want - gust) * (1 - Math.exp(-dt * .9)); }
    travel += dt * (1.15 + gust * .8); air.set(calm ? 0 : gust * (low ? .7 : 1), travel % (Math.PI * 200), (calm ? .5 : 1) * .85 * (1 - n * .8), calm ? .4 : (time * .035) % 1e4); U.wind.value += calm ? 0 : gust * .25;
    drift.value.x += DIR[0] * dt * (.6 + gust * 5); drift.value.y += DIR[1] * dt * (.6 + gust * 5);
    // colour and strength by time of day
    sunTint.value.copy(noonC).lerp(goldC, golden).lerp(moonC, smooth(.45, .9, n)); shaft.value = (document.body.classList.contains('has-ff') ? 0 : 1) * lerp(.12, .30, golden) * (1 - smooth(.35, .85, n) * .78); mote.value = lerp(.62, .95, golden) * (1 - smooth(.4, .9, n) * .8); mistK.value = (calm ? .5 : 1) * clamp(dawn) * .8;
    px.value = renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
    if (mist) mist.visible = mistK.value > .01; if (halo) halo.visible = n > .2;
    if (shafts && ((wait -= dt) < 0 && Math.hypot(pos.x - pickX, pos.z - pickZ) > 2.5)) { wait = .4; repick(pos.x, pos.z); }
    if (streaks) { let live = false; for (let i = 0; i < NW; i++) { if (time > born[i] && gust > .35 && Math.random() < dt * 1.1) blow(i, pos.x, pos.z, time); live ||= time < born[i]; } streaks.visible = live; }
  }
  return { update, root, get gust() { return gust; }, burst() { want = 1.15; end = (next = U.time.value + 5) ; next += 6; } };
}
