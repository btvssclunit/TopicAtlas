// Things to find and watch: 24 ink spirits, butterflies, birds, fish, falling petals, a floating ribbon of light to the next topic, and six viewpoints.
// Eight instanced meshes at most, nothing casts a shadow, and update() makes no new objects. See docs/explore_integration.md.
import { T, U, GLSL, G, Paint, soft, clamp, smooth, lerp } from './core.js?v=12271117';

const KEY = 'topicatlas3d.moling.v1';
// [x, z, region]: checked against the walkable ground, then nudged at start if scenery has moved
const HOMES = []; // the ink drops were taken out on 26 Dec 2026: they looked like rubbish bags
// [x, z, look x, look z, distance back, height]
const VIEWS = [
  [-66, 66, -84, 46, 17, 10], [-92, 7, -89, -14, 17, 10], [-26, 23, -21, 0, 17, 10], [30, 53, 22, 30, 17, 10], [72, 26, 83, 8, 17, 10], [91, -43, 82, -62, 17, 10]
];
const TINT = { geren: ['#f8b3c0', '#fff0ee'], jiating: ['#f2a65a', '#f7cf6b'], xiaoyuan: ['#a9cf6e', '#f5d76b'], shequ: ['#e87aa4', '#c78be0'], guojia: ['#b58ae0', '#f7d4ea'], shijie: ['#e2604d', '#f0a04b'] };

// add a small vertex step to one of the game's own soft materials, so light, fog, bend and ink all still match
function shape(mat, key, decl, code, colour = '') {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    before(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + decl).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code).replace('#include <color_vertex>', '#include <color_vertex>\n' + colour);
  };
  mat.customProgramCacheKey = () => 'explore-' + key; return mat;
}
// several paints joined into one geometry, each with its own part number
function parts(list) {
  const all = new Paint(), n = [];
  for (const [part, draw] of list) { const a = all.p.length; draw(all); for (let i = a; i < all.p.length; i += 3) n.push(part); }
  const g = all.geometry(); g.setAttribute('part', new T.Float32BufferAttribute(n, 1)); return g;
}

export function initExplore(ctx) {
  const { scene, cam, pos, vel, W, reach, rk, blocked, npcs, goal, mode, toast, sfx, puff, burst, tier, calm } = ctx, placeOf = id => ctx.aim?.(id) || W.SPOT[id];
  const low = tier === 'low', hi = tier === 'high', root = new T.Group(); scene.add(root);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), p3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color();
  const water = (x, z) => W.groundAt(x, z) < -.75 && W.deckAt(x, z) < -50;
  const swarm = (geo, mat, n) => { // instanced mesh with a colour and a free number for each copy
    const m = new T.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false;
    m.iCol = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.iVal = new T.InstancedBufferAttribute(new Float32Array(n), 1); m.iVal.setUsage(T.DynamicDrawUsage); m.iCol.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('iCol', m.iCol); geo.setAttribute('iVal', m.iVal); root.add(m); return m;
  };
  const stamp = (m, i, x, y, z, rx, ry, rz, sx, sy, sz) => { m4.compose(p3.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s3.set(sx, sy, sz)); m.setMatrixAt(i, m4); };
  const done = (m, n) => { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = m.iVal.needsUpdate = m.iCol.needsUpdate = true; } };
  const DECL = 'attribute float part, iVal; attribute vec3 iCol;', DYE = 'if (part > .5) vColor.rgb *= iCol;';

  /* ---------- marks on the ground and water: ink puddles, ripples, small shadows ---------- */
  const DN = 40, dA = new T.InstancedBufferAttribute(new Float32Array(DN * 4), 4), dB = new T.InstancedBufferAttribute(new Float32Array(DN * 3), 3); dA.setUsage(T.DynamicDrawUsage); dB.setUsage(T.DynamicDrawUsage);
  const dg = new T.InstancedBufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); dg.setAttribute('a', dA); dg.setAttribute('b', dB); dg.instanceCount = 0;
  const marks = new T.Mesh(dg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTime: U.time, uBend: U.bend, uWind: U.wind, uFocus: U.focus, uEye: U.eye, uNight: U.night },
    vertexShader: `${GLSL.uni} attribute vec4 a; attribute vec3 b; varying vec3 vB; varying vec2 vP; void main(){ vB = b; vP = position.xz; vec4 wp = vec4(a.xyz + position * a.w, 1.); ${GLSL.bend} gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform float uNight; varying vec3 vB; varying vec2 vP; void main(){ float r = length(vP), an = atan(vP.y, vP.x), k; vec3 c;
      if (vB.x < .5) { float w = .74 + .09 * sin(an * 5. + vB.z) + .06 * sin(an * 9. - vB.z * 2.); k = smoothstep(w, w - .1, r); c = mix(vec3(.17,.21,.27), vec3(.36,.43,.5), smoothstep(w - .32, w, r)); vec2 d = vP - .86 * vec2(cos(vB.z * 3.), sin(vB.z * 3.)); k = max(k, smoothstep(.12, .07, length(d))); }
      else if (vB.x < 1.5) { float g = .45 + .5 * vB.z; k = smoothstep(.11, .0, abs(r - g)) + .6 * smoothstep(.09, .0, abs(r - g * .55)); c = vec3(1.); }
      else { k = smoothstep(1., .1, r); c = vec3(.18,.22,.14); }
      gl_FragColor = vec4(c * mix(1., .6, uNight), k * vB.y); }`
  })); marks.frustumCulled = false; marks.renderOrder = 1; root.add(marks); let dn = 0;
  const mark = (x, y, z, r, kind, alpha, v) => { if (dn >= DN) return; let i = dn * 4; dA.array[i++] = x; dA.array[i++] = y; dA.array[i++] = z; dA.array[i] = r; i = dn * 3; dB.array[i++] = kind; dB.array[i++] = alpha; dB.array[i] = v; dn++; };

  /* ---------- ink spirits ---------- */
  const spirits = swarm(parts([
    [0, p => { p.add(G.lathe([[0, 0], [.3, .01], [.42, .12], [.45, .28], [.38, .48], [.24, .66], [.11, .8], [.05, .92], [0, .96]], 14), '#46536a', [0, 0, 0], { grad: [.62, 1.35] });
      for (const s of [-1, 1]) p.ball('#fffaf0', s * .15, .4, .335, [.092, .125, .07], { grad: [1, 1.05] }, 1).ball('#1d232c', s * .143, .4, .392, [.046, .07, .03], {}, 0).ball('#ffffff', s * .143 + .02, .437, .418, .017, {}, 0).ball('#f08a7c', s * .275, .275, .315, [.062, .036, .03], {}, 0).ball('#46536a', s * .43, .22, .06, [.1, .075, .08], { grad: [.8, 1.2] }, 0); }],
    [1, p => { p.add(G.ball(1), '#ffffff', [.12, .98, 0], { s: [.15, .035, .08], r: [0, 0, .5] }).add(G.ball(1), '#ffffff', [-.11, .97, 0], { s: [.13, .035, .07], r: [0, 0, 2.6] }); }]
  ]), shape(soft({ plain: 1 }), 'spirit', DECL, 'transformed.x += .1 * transformed.y * transformed.y * sin(uTime * 2.6 + iVal);', DYE), 1);
  let saved = []; try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) saved = v.filter(i => Number.isInteger(i) && i >= 0 && i < HOMES.length); } catch { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(list.filter(s => s.got).map(s => s.i))); } catch { } };
  const settle = (x, z) => { for (let r = 0; r < 9; r += .5) for (let k = 0; k < (r ? 16 : 1); k++) { const X = Math.round((x + Math.cos(k * .3927) * r) * 2) / 2, Z = Math.round((z + Math.sin(k * .3927) * r) * 2) / 2; if (reach.has(rk(X, Z)) && !blocked(X, Z, .5) && W.floorAt(X, Z) > .5 && npcs.every(n => Math.hypot(n.x - X, n.z - Z) > 1.8)) return [X, Z]; } return null; };
  const list = HOMES.map(([x, z, r], i) => { const a = settle(x, z) || [x, z]; return { i, r, x: a[0], z: a[1], y: W.floorAt(a[0], a[1]), rise: .2, yaw: 0, hop: 0, near: false, t: -1, got: saved.includes(i), c: new T.Color(TINT[r][i % 2]) }; });
  let found = list.filter(s => s.got).length;

  const hud = document.querySelector('#hud'), chip = document.createElement('button'), look = document.createElement('button'), num = document.createElement('b');
  chip.id = 'moling'; chip.type = look.type = 'button'; look.id = 'scenic'; look.textContent = '看风景'; look.hidden = true; chip.innerHTML = '<i aria-hidden="true"></i>墨灵 '; chip.append(num); hud.append(look);
  const count = () => { num.textContent = `${found} / ${list.length}`; chip.setAttribute('aria-label', `墨灵，已找到 ${found} 个，共 ${list.length} 个`); }; count();
  const regionAt = () => { let b = 'geren', d = 1e9; for (const k in W.REGION) { const g = W.REGION[k], v = Math.hypot(g[0] - pos.x, g[1] - pos.z) / g[2]; if (v < d) { d = v; b = k; } } return b; };
  chip.onclick = () => { chip.blur(); sfx.tap(); const r = regionAt(), n = list.filter(s => s.r === r && !s.got).length; toast(found === list.length ? '墨灵都找齐了！' : n ? `这一带还有 ${n} 个墨灵` : '这一带的墨灵都找到了', found === list.length || !n ? '' : '看看树后、桥上和水边。'); };

  function updateSpirits(dt, t, play) {
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i]; if (s.got && s.t < 0) continue;
      const dx = pos.x - s.x, dz = pos.z - s.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 46) { s.near = false; continue; }
      let y = 0, sy = 1, sw = 1, k = 1;
      if (s.t >= 0) { // found: one happy spinning jump, then it bursts into colour
        s.t += dt; const u = Math.min(1, s.t / .75); y = Math.sin(u * 2.1) * 1.5; s.yaw += dt * 15 * (calm ? .2 : 1); k = u < .7 ? 1 + u * .25 : Math.max(.01, 1.17 * (1 - u) / .3); s.rise = 1;
        if (u >= 1) { s.t = -1; burst(s.x, s.y + 1.7, s.z, calm ? 8 : 26); for (let j = 0; j < 8; j++) puff(s.x, s.y + 1.5, s.z, { vx: Math.cos(j * .785) * 2.2, vz: Math.sin(j * .785) * 2.2, vy: 1.4, g: 3, l: 1.1, s: .26, c: s.dye ||= srgb(s.c) }); continue; }
      } else {
        const near = d < 7.5 && Math.abs(pos.y - s.y) < 5;
        if (near && !s.near) { s.near = true; s.hop = 0; if (play) sfx.blip(560); } else if (d > 11) s.near = false;
        const want = s.near ? 1 : calm ? .8 : Math.sin(t * .7 + i * 2.1) > -.35 ? .82 : .3; s.rise = lerp(s.rise, want, 1 - Math.exp(-dt * 6));
        const face = d < 16 ? Math.atan2(dx, dz) : Math.sin(t * .4 + i) * .9; s.yaw += Math.atan2(Math.sin(face - s.yaw), Math.cos(face - s.yaw)) * (1 - Math.exp(-dt * 6));
        if (s.near && !calm) { s.hop += dt / .72; const u = s.hop % 1; if (u < .62) { const a = u / .62; y = a * (1 - a) * 2.3; sy = 1 + .16 * Math.sin(a * Math.PI); } else { const a = (u - .62) / .38; sy = 1 - .24 * Math.sin(a * Math.PI); } sw = 1 / Math.sqrt(sy); }
        sy *= lerp(.12, 1, s.rise) * (1 + (calm ? 0 : .025 * Math.sin(t * 3 + i))); sw *= lerp(1.12, 1, s.rise);
        if (play && d < 1.45 && Math.abs(pos.y - s.y) < 1.7) { s.got = true; s.t = 0; found++; count(); keep(); sfx.get(); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); ctx.onFind?.(s.i, found); if (found === list.length) toast('墨灵都找齐了！', '谢谢你，世界更热闹了。', 5000); else if (found === 1) toast('找到墨灵了！', `一共有 ${list.length} 个，慢慢找。`, 4200); }
      }
      stamp(spirits, n, s.x, s.y + y + .02, s.z, 0, s.yaw, 0, .95 * sw * k, .95 * sy * k, .95 * sw * k); spirits.iVal.array[n] = i * 1.7; spirits.iCol.setXYZ(n, s.c.r, s.c.g, s.c.b); n++;
      mark(s.x, s.y + .05, s.z, (.78 + .06 * Math.sin(t * 1.3 + i)) * (s.t >= 0 ? k : 1), 0, .82, i * 1.3);
    }
    done(spirits, n);
  }
  const srgb = c => { col.copy(c).convertLinearToSRGB(); return [col.r, col.g, col.b]; };

  /* ---------- butterflies and birds: small groups that settle, then scatter ---------- */
  const wing = (() => { // rounded upper and lower wings, darker at the rim
    const g = new T.BufferGeometry(), P = [], C = [], N = [], K = [], lobe = (s, cx, cz, rx, rz) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, b = (i + 1) / 9 * 6.2832; P.push(s * cx, 0, cz, s * (cx + Math.cos(a) * rx), 0, cz + Math.sin(a) * rz, s * (cx + Math.cos(b) * rx), 0, cz + Math.sin(b) * rz); C.push(1.1, 1.1, 1.1, .72, .72, .72, .72, .72, .72); } };
    for (const s of [-1, 1]) { lobe(s, .17, .09, .16, .13); lobe(s, .13, -.11, .11, .1); } const w = P.length / 3; const b = new Paint(); b.ball('#4a3a33', 0, .01, 0, [.022, .022, .17], {}, 0); P.push(...b.p); C.push(...b.c);
    for (let i = 0; i < P.length / 3; i++) { K.push(i < w ? 1 : 0); N.push(0, 1, 0); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('part', new T.Float32BufferAttribute(K, 1)); return g;
  })();
  const BN = low ? 8 : hi ? 18 : 12, SN = low ? 4 : hi ? 12 : 8;
  const flies = swarm(wing, shape(soft({ glow: 1 }, { side: T.DoubleSide }), 'fly', DECL, 'if (part > .5) { float a_ = .35 + .95 * sin(uTime * 13. + iVal); transformed.y += abs(position.x) * sin(a_); transformed.x *= cos(a_); }', DYE), BN);
  const bird = swarm(parts([
    [1, p => p.ball('#ffffff', 0, .2, 0, [.135, .135, .19], { grad: [1.25, .85] }, 1).ball('#ffffff', 0, .37, .13, [.105, .1, .105], { grad: [1.1, .95] }, 1).add(G.rbox(.09, .03, .24, .012), '#c9c2ba', [0, .22, -.26], { r: [.25, 0, 0] })],
    [2, p => { for (const s of [-1, 1]) p.ball('#d6cfc6', s * .25, .24, -.03, [.17, .025, .11], {}, 0); }],
    [0, p => { p.add(G.cyl(0, 1, 4), '#f0a04b', [0, .36, .265], { s: [.03, .09, .03], r: [1.571, 0, 0] }); for (const s of [-1, 1]) p.ball('#2a2527', s * .075, .395, .195, .019, {}, 0).box('#d98a4a', s * .05, 0, .01, .02, .09, .02, .005); }]
  ]), shape(soft({}), 'bird', DECL, 'if (part > 1.5) { float a_ = mix(-1.35, sin(uTime * 24. + iVal * 7.) * 1., step(.5, fract(iVal))), d_ = abs(position.x) - .09; transformed.x = sign(position.x) * (.09 + max(d_, 0.) * cos(a_)); transformed.y += max(d_, 0.) * sin(a_); }', DYE), SN);
  const FC = ['#ffd36b', '#f6a6b4', '#b59be0', '#fffaf0', '#7ec8d8', '#ef8468'].map(c => new T.Color(c)), BC = ['#a97c5c', '#8d9bb0', '#d9a55c', '#f3ece2'].map(c => new T.Color(c));
  const group = (n, size) => ({ x: 0, z: 0, on: false, wait: 0, from: n, to: n + size, scared: 0 });
  const fg = [], bg = []; for (let i = 0; i < BN; i += 6) fg.push(group(i, Math.min(6, BN - i))); for (let i = 0; i < SN; i += 4) bg.push(group(i, Math.min(4, SN - i)));
  const F = new Float32Array(BN * 7), B = new Float32Array(SN * 10); // flies: x y z vx vy vz yaw; birds: x z y from(x y z) to(x z) progress yaw
  const spot = (g, a, b) => { for (let k = 0; k < 4; k++) { const an = Math.random() * 6.283, r = a + Math.random() * (b - a), x = pos.x + Math.sin(an) * r, z = pos.z + Math.cos(an) * r; if (W.groundAt(x, z) > .9 && Math.abs(x) < 134 && Math.abs(z) < 100 && reach.has(rk(x, z)) && !blocked(x, z, 1.2)) { g.x = x; g.z = z; return true; } } return false; };
  function updateFlies(dt, t) {
    if (U.night.value > .6) { done(flies, 0); return; }
    for (let k = 0; k < fg.length; k++) { const g = fg[k], d = Math.hypot(pos.x - g.x, pos.z - g.z); g.scared -= dt;
      if (!g.on || d > 34) { if (spot(g, g.on ? 16 : 6, 26)) { g.on = true; const y = W.groundAt(g.x, g.z); for (let i = g.from; i < g.to; i++) { const o = i * 7; F[o] = g.x + Math.sin(i * 2.4) * 2; F[o + 1] = y + 1.2; F[o + 2] = g.z + Math.cos(i * 2.4) * 2; F[o + 3] = F[o + 4] = F[o + 5] = 0; } } }
      else if (d < 3 && g.scared < 0) { for (let i = g.from; i < g.to; i++) { const o = i * 7, a = Math.atan2(F[o] - pos.x, F[o + 2] - pos.z) + Math.sin(i * 5) * .5; F[o + 3] = Math.sin(a) * 4.5; F[o + 4] = 2.6 + i % 3; F[o + 5] = Math.cos(a) * 4.5; } g.scared = 3.5; spot(g, 9, 17); }
      if (!g.on) continue; const top = W.groundAt(g.x, g.z), fast = g.scared > 0 ? 4.2 : calm ? .9 : 1.7;
      for (let i = g.from; i < g.to; i++) { const o = i * 7, tx = g.x + Math.sin(t * .55 + i * 2.1) * 2.1 - F[o], tz = g.z + Math.cos(t * .43 + i * 1.3) * 2.1 - F[o + 2], ty = Math.max(top, W.groundAt(F[o], F[o + 2]), 0) + .95 + Math.sin(t * 1.6 + i) * .35 + (g.scared > 0 ? g.scared * .7 : 0) - F[o + 1], l = Math.hypot(tx, tz) + .01, a = 1 - Math.exp(-dt * 1.5), v = Math.min(fast, l * 1.6);
        F[o + 3] = lerp(F[o + 3], tx / l * v, a); F[o + 5] = lerp(F[o + 5], tz / l * v, a); F[o + 4] = lerp(F[o + 4], clamp(ty * 1.5, -1.6, 2) + Math.sin(t * 7 + i * 2) * .5, a * 2);
        F[o] += F[o + 3] * dt; F[o + 1] += F[o + 4] * dt; F[o + 2] += F[o + 5] * dt; F[o + 6] = Math.atan2(F[o + 3], F[o + 5]); } }
    let n = 0; for (let k = 0; k < fg.length; k++) if (fg[k].on) for (let i = fg[k].from; i < fg[k].to; i++) { const o = i * 7, c = FC[(i + k * 2) % FC.length], z = .95 + (i % 3) * .2; stamp(flies, n, F[o], F[o + 1], F[o + 2], -.3, F[o + 6], 0, z, z, z); flies.iCol.setXYZ(n, c.r, c.g, c.b); flies.iVal.array[n] = i * 1.9; n++; } done(flies, n);
  }
  const land = (g, high) => { for (let i = g.from; i < g.to; i++) { const o = i * 10, a = i * 2.4, r = .7 + (i % 3) * .55; if (high) { B[o] = g.x + 14; B[o + 1] = g.z - 12; B[o + 2] = W.groundAt(g.x, g.z) + 11 + i % 3; } B[o + 3] = B[o]; B[o + 4] = B[o + 2]; B[o + 5] = B[o + 1]; B[o + 6] = g.x + Math.sin(a) * r; B[o + 7] = g.z + Math.cos(a) * r; B[o + 8] = -(i % 4) * .05; } };
  function updateBirds(dt, t) {
    let n = 0;
    for (let k = 0; k < bg.length; k++) { const g = bg[k], d = Math.hypot(pos.x - g.x, pos.z - g.z); g.scared -= dt;
      if (!g.on || d > 44) { if (spot(g, g.on ? 20 : 9, 30)) { land(g, true); g.on = true; g.scared = 4; } } else if (d < 4.6 && g.scared < 0) { if (spot(g, 14, 26)) { land(g, false); g.scared = 5; for (let j = 0; j < 4; j++) puff(pos.x + (g.x - pos.x) * .1, pos.y + .8, pos.z + (g.z - pos.z) * .1, { vx: Math.sin(j * 1.6), vz: Math.cos(j * 1.6), vy: 1, l: 1.6, s: .09, sw: 1 }); } }
      if (!g.on) continue;
      for (let i = g.from; i < g.to; i++) { const o = i * 10; let y, rx = 0, fly = 0; const tx = B[o + 6], tz = B[o + 7];
        if (B[o + 8] < 1) { B[o + 8] = Math.min(1, B[o + 8] + dt / 3.4); const u = clamp(B[o + 8]), w = u * u * (3 - 2 * u); fly = u > 0 && u < .985 ? 1 : 0; B[o] = lerp(B[o + 3], tx, w); B[o + 1] = lerp(B[o + 5], tz, w); y = lerp(B[o + 4], W.floorAt(tx, tz), w) + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 5.5 * (u > .87 ? 0 : 1); y = Math.max(y, W.groundAt(B[o], B[o + 1])); B[o + 2] = y; B[o + 9] = Math.atan2(tx - B[o + 3], tz - B[o + 5]); rx = fly ? -.25 + u * .5 : 0; }
        else { const c = (t * .55 + i * 1.37) % 3; y = W.floorAt(B[o], B[o + 1]); if (c < 1) rx = .75 * Math.max(0, Math.sin(c * 12.57)); else if (c < 1.35 && !calm) { const u = (c - 1) / .35; y += u * (1 - u) * .7; B[o + 9] += dt * 1.6 * (i % 2 ? 1 : -1); B[o] += Math.sin(B[o + 9]) * dt * .7; B[o + 1] += Math.cos(B[o + 9]) * dt * .7; } B[o + 2] = y; if (!fly) mark(B[o], y + .05, B[o + 1], .26, 2, .42, 0); }
        const c = BC[(i + k) % BC.length]; stamp(bird, n, B[o], y, B[o + 1], rx, B[o + 9], 0, 1.15, 1.15, 1.15); bird.iCol.setXYZ(n, c.r, c.g, c.b); bird.iVal.array[n] = i + (fly ? .75 : .25); n++; } }
    done(bird, n);
  }

  /* ---------- fish: rings on the water, and now and then a jump ---------- */
  const fish = swarm(parts([[0, p => { p.ball('#fffaf0', 0, 0, 0, [.12, .15, .36], { grad: [.95, 1.05] }, 1).ball('#ef7a4d', 0, .05, .12, [.115, .12, .15], {}, 0).ball('#ef7a4d', 0, .05, -.18, [.095, .1, .11], {}, 0).add(G.cyl(.05, 1, 6), '#f59a6d', [0, .02, -.43], { s: [.03, .26, .17], r: [1.571, 0, 0] }); for (const s of [-1, 1]) p.ball('#2a2527', s * .1, .04, .24, .022, {}, 0).ball('#ffd9c0', s * .15, -.05, .1, [.09, .015, .05], {}, 0); }]]), shape(soft({}), 'fish', DECL, 'transformed.x += .09 * sin(uTime * 16. + position.z * 7.) * smoothstep(.1, -.45, position.z);'), 1);
  const RN = low ? 6 : 10, R = new Float32Array(RN * 4).fill(9); let ri = 0, fishIn = 1.5, ft = 9, fx = 0, fz = 0, fa = 0;
  const ring = (x, z, r) => { const o = ri++ % RN * 4; R[o] = 0; R[o + 1] = x; R[o + 2] = z; R[o + 3] = r; };
  function updateFish(dt) {
    if ((fishIn -= dt) < 0) { for (let k = 0; k < 4; k++) { const a = Math.random() * 6.283, r = 4 + Math.random() * 15, x = pos.x + Math.sin(a) * r, z = pos.z + Math.cos(a) * r; if (!water(x, z)) continue; fishIn = (calm ? 5 : 2) + Math.random() * 3; ring(x, z, 1.1); const d = Math.random() * 6.283; if (!calm && ft > 1 && Math.random() < .6 && water(x + Math.sin(d) * 1.9, z + Math.cos(d) * 1.9)) { fx = x; fz = z; fa = d; ft = 0; } break; } if (fishIn < 0) fishIn = .4; }
    if (ft < 1) { ft += dt / .85; const u = Math.min(1, ft); stamp(fish, 0, fx + Math.sin(fa) * 1.9 * u, -.25 + u * (1 - u) * 5.2, fz + Math.cos(fa) * 1.9 * u, (u - .5) * 2.4, fa, 0, 1.2, 1.2, 1.2); done(fish, 1); if (ft >= 1) { const x = fx + Math.sin(fa) * 1.9, z = fz + Math.cos(fa) * 1.9; ring(x, z, 1.5); for (let j = 0; j < 6; j++) puff(x, .1, z, { vx: Math.cos(j) * 1.2, vz: Math.sin(j) * 1.2, vy: 2.2, g: 8, l: .6, s: .11 }); } } else if (fish.visible) done(fish, 0);
    for (let i = 0; i < RN; i++) { const o = i * 4; if (R[o] >= 1) continue; R[o] += dt / 2.2; const u = R[o]; if (u < 1) mark(R[o + 1], .13, R[o + 2], R[o + 3] * (.35 + u), 1, .8 * (1 - u), u); }
  }

  /* ---------- petals and leaves: one set drifts around the walker, one set flows along the way to the next topic ---------- */
  const petal = [0, 0, -.5, -.42, .1, -.08, 0, 0, 0, .42, .1, -.08, -.3, .12, .3, .3, .12, .3, 0, .02, .5], pix = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 5, 3, 4, 6, 2, 2, 6, 5];
  const petals = (n, attr, trail) => {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(petal, 3)); g.setIndex(pix); g.setAttribute('off', attr); g.instanceCount = n;
    const m = new T.Mesh(g, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: { uTime: U.time, uBend: U.bend, uWind: U.wind, uFocus: U.focus, uEye: U.eye, uPaint: U.paint, uNight: U.night, uTint: U.tint, cA: { value: new T.Vector3(1, .7, .75) }, cB: { value: new T.Vector3(1, .95, .93) }, slim: { value: 1 } },
      vertexShader: `${GLSL.uni} attribute vec4 off; uniform vec3 cA, cB; uniform float slim; varying vec3 vWp, vC;
        void main(){ float id = ${trail ? 'float(gl_InstanceID) * .37' : 'off.w * 6.283'}, tm = uTime * ${trail ? '1.6' : '1.1'}; vec3 c; float s;
          ${trail ? 'c = off.xyz; s = off.w;' : `const float S = 34., H = 11.; vec2 d = off.xz * S + vec2(uTime * .7, uTime * .25) * (.6 + off.w) + vec2(sin(tm * .8 + id), cos(tm * .6 + id)) * .8; vec2 p = mod(d - uFocus.xz, S) - S * .5; float y = mod(off.y * H - uTime * (.5 + off.w * .45), H);
          c = vec3(uFocus.x + p.x, uFocus.y - 1.5 + y, uFocus.z + p.y); s = (.15 + .1 * off.w) * smoothstep(S * .5, S * .4, length(p)) * smoothstep(0., 1.2, y) * smoothstep(H, H - 1.5, y);`} s *= smoothstep(1.6, 4.5, distance(c, uEye));
          float a = tm * (1. + fract(id)) + id * 3., b = tm * .9 + id * 5.; vec3 q = position * s; q.x *= slim; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.xz;
          vC = mix(cA, cB, step(.55, fract(id * 1.7))) * (.93 + .12 * sin(a)); vec4 wp = vec4(c + q, 1.); vWp = wp.xyz; ${GLSL.bend} gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `${GLSL.uni} ${GLSL.ink} uniform vec3 uTint; varying vec3 vC; void main(){ vec3 c = vC * mix(vec3(1.), uTint, ${trail ? '.3' : '1.'}); gl_FragColor = vec4(${trail ? 'c' : 'mix(c, inkwash(c, vWp.xz), .5)'}, 1.); }`
    })); m.frustumCulled = false; root.add(m); return m;
  };
  const LN = calm ? 0 : low ? 22 : hi ? 84 : 52, lo = new Float32Array(Math.max(1, LN) * 4); for (let i = 0; i < lo.length; i++) lo[i] = Math.random();
  const drift = LN ? petals(LN, new T.InstancedBufferAttribute(lo, 4), false) : null, TN = low ? 18 : 30, tA = new T.InstancedBufferAttribute(new Float32Array(TN * 4), 4); tA.setUsage(T.DynamicDrawUsage);
  const TRN = low ? 56 : 96, RV = 5, rP = new T.BufferAttribute(new Float32Array(TRN * RV * 3), 3), rS = new T.BufferAttribute(new Float32Array(TRN * RV * 4), 4), ph = new Float32Array(400); rP.setUsage(T.DynamicDrawUsage); rS.setUsage(T.DynamicDrawUsage);
  const trail = (() => { const g = new T.BufferGeometry(), ix = []; for (let i = 0; i < TRN - 1; i++) for (let k = 0; k < RV - 1; k++) { const a = i * RV + k; ix.push(a, a + RV, a + 1, a + 1, a + RV, a + RV + 1); } g.setIndex(ix); g.setAttribute('position', rP); g.setAttribute('ps', rS); // ps: metres along, across -1..1, the side direction
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uTime: calm ? { value: 0 } : U.time, uBend: U.bend, uWind: U.wind, uFocus: U.focus, uEye: U.eye, uPaint: U.paint, uNight: U.night, uFrom: { value: 0 }, uTo: { value: 1 }, uOn: { value: 0 } },
      vertexShader: `${GLSL.uni} attribute vec4 ps; varying vec2 vU; void main(){ float d = ps.x, v = ps.y, t = uTime; vec3 side = vec3(ps.z, 0., ps.w); float w = .5 + .13 * sin(d * .55 - t * .9), sway = .26 * sin(d * .5 - t * 1.05) + .1 * sin(d * 1.15 - t * 1.7), roll = sin(d * .7 - t * 1.2) * .55;
        vec3 q = position + side * (v * w * cos(roll) + sway); q.y += .3 + .12 * sin(d * .8 - t * 1.5) + v * w * sin(roll) * .55; vU = vec2(d, v); vec4 wp = vec4(q, 1.); ${GLSL.bend} gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uTime, uFrom, uTo, uOn; varying vec2 vU; void main(){ float d = vU.x, v = vU.y, t = uTime, e = 1. - v * v;
        float run = pow(.5 + .5 * sin(d * .85 - t * 3.2), 5.), silk = .5 + .5 * sin(v * 5. + sin(d * .9 - t * 1.4) * 1.8), core = exp(-9. * pow(v - .35 * sin(d * .6 - t * 1.1), 2.));
        vec3 c = mix(vec3(1., .62, .14), vec3(1., .83, .34), silk); c = mix(c, vec3(1., .98, .86), clamp(core * .75 + run * .6, 0., 1.));
        float a = smoothstep(0., .55, e) * (.6 + .12 * silk + .28 * core + .25 * run) * smoothstep(uFrom + .4, uFrom + 2.4, d) * smoothstep(uTo, uTo - 5., d) * uOn; gl_FragColor = vec4(c, clamp(a, 0., .92)); }` })); m.frustumCulled = false; m.renderOrder = 3; root.add(m); return m; })(); trail.visible = false; let step0 = 0;
  const DYES = Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, v.map(c => new T.Vector3(...srgb(new T.Color(c))))])), SLIM = { geren: 1, jiating: .7, xiaoyuan: .5, shequ: 1.05, guojia: .95, shijie: .62 };

  // the way there follows ground that can be walked, so it never leads into the river; the search is spread over many frames
  const GX = 281, GZ = 211, walk = new Uint8Array(GX * GZ), from = new Int32Array(GX * GZ), queue = new Int32Array(GX * GZ), px = new Float32Array(400), pz = new Float32Array(400), STEP = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, 1, -1, -1, 1, -1, -1];
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) if (reach.has(rk(i - 140, j - 105))) walk[j * GX + i] = 1;
  let find = 0, qh = 0, qt = 0, gx = 0, gz = 0, plen = 0, show = 0, lost = 0, best = 1e9, aim = null, told = false;
  const seek = id => { const s = placeOf(id); gx = s[0]; gz = s[1] + 5; from.fill(-1); qh = qt = 0; const x = Math.round(pos.x) + 140, z = Math.round(pos.z) + 105; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= GX || Z >= GZ) continue; const k = Z * GX + X; if (walk[k]) { from[k] = k; queue[qt++] = k; } } find = 1; };
  const search = () => {
    for (let n = low ? 900 : 1600; n && qh < qt; n--) { const k = queue[qh++], x = k % GX, z = (k / GX) | 0;
      if (Math.abs(x - 140 - gx) < 3 && Math.abs(z - 105 - gz) < 3) { let c = k, l = 1; while (from[c] !== c) { c = from[c]; l++; } let i = l - 1; c = k; for (; i >= 0; i--) { if (i < 400) { px[i] = c % GX - 140; pz[i] = ((c / GX) | 0) - 105; } c = from[c]; } plen = Math.min(l, 34); for (let r = 0; r < 5; r++) for (let j = 1; j < plen - 1; j++) { px[j] = (px[j - 1] + px[j] * 2 + px[j + 1]) / 4; pz[j] = (pz[j - 1] + pz[j] * 2 + pz[j + 1]) / 4; } find = 0; if (plen > 5) { show = 40; step0 = 0; for (let j = 0; j < plen; j++) ph[j] = Math.max(W.floorAt(px[j], pz[j]), 0); lay(); if (!told) { told = true; toast('跟着光带走', '', 3500); } } return; }
      for (let s = 0; s < 16; s += 2) { const a = STEP[s], b = STEP[s + 1], X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= GX || Z >= GZ) continue; const m = Z * GX + X; if (!walk[m] || from[m] >= 0 || (a && b && !(walk[z * GX + X] && walk[Z * GX + x]))) continue; from[m] = k; queue[qt++] = m; } }
    if (qh >= qt) find = 0;
  };
  // the ribbon lies along the route just found
  function lay() { const L = plen - 1; trail.material.uniforms.uFrom.value = 0; for (let i = 0; i < TRN; i++) { const r = i / (TRN - 1) * L, k = Math.min(L - 1, r | 0), f = r - k, x = lerp(px[k], px[k + 1], f), z = lerp(pz[k], pz[k + 1], f), y = lerp(ph[k], ph[k + 1], f), a = Math.max(0, k - 1), b = Math.min(L, k + 2), tx = px[b] - px[a], tz = pz[b] - pz[a], n = Math.hypot(tx, tz) || 1; for (let v = 0; v < RV; v++) { const o = i * RV + v; rP.setXYZ(o, x, y, z); rS.setXYZW(o, r, v / (RV - 1) * 2 - 1, -tz / n, tx / n); } } rP.needsUpdate = rS.needsUpdate = true; }
  function updateTrail(dt, t, play) {
    if (find) search();
    if (play) { const g = goal(); if (g !== aim) { aim = g; best = 1e9; lost = 0; } if (g) { const s = placeOf(g), d = Math.hypot(s[0] - pos.x, s[1] - pos.z); if (d < best - 5) { best = d; lost = Math.min(lost, 0); } if (d < 13) { lost = 0; show = Math.min(show, 1); } else if (view.on < 0 && (lost += dt) > 20 && !find) { lost = -14; best = d; seek(g); } } } else lost = 0;
    if (show <= 0) { trail.visible = false; return; } show -= dt; trail.visible = true; const L = plen - 1, u = trail.material.uniforms;
    for (let k = step0; k < Math.min(L, step0 + 9); k++) if (Math.hypot(px[k] - pos.x, pz[k] - pos.z) < 1.7) step0 = k + 1; // the part already walked fades
    if (step0 > L - 7 && !find && aim) { const s = placeOf(aim); if (Math.hypot(s[0] - pos.x, s[1] - pos.z) > 15) seek(aim); }
    u.uFrom.value += (step0 - u.uFrom.value) * Math.min(1, dt * 4); u.uTo.value = L; u.uOn.value = clamp(Math.min(show, (40 - show) * 1.4));
  }

  /* ---------- viewpoints: stand still and the camera drifts back to show the land ---------- */
  const seats = swarm(parts([[0, p => { p.add(G.lathe([[0, 0], [1.25, 0], [1.3, .08], [1.2, .16], [0, .17]], 22), '#d8d0c0', [0, 0, 0]).add(G.torus(.82, .035), '#b2ab9e', [0, .165, 0], { r: [1.571, 0, 0], s: [1, 1, .6] });
    for (const s of [-1, 1]) p.add(G.lathe([[0, 0], [.2, 0], [.28, .16], [.27, .3], [.2, .42], [0, .43]], 12), '#cfc8ba', [s * 1.65, -.03, -.25], { grad: [.78, 1.1] });
    p.cyl('#c08a57', -1.15, 0, -1, .05, .04, 2.5, {}, 7).ball('#f4bf4b', -1.15, 2.53, -1, .085, {}, 0); }],
    [2, p => { const g = new T.PlaneGeometry(1.05, .62, 6, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 1.05 + .5; a.setY(i, a.getY(i) * (1 - u * .82)); } p.add(g.toNonIndexed(), '#e2604d', [-.6, 2.12, -1], { grad: [.95, 1.1] }); }]]),
    shape(soft({ see: 1 }, { side: T.DoubleSide }), 'seat', DECL, 'if (part > 1.5) { float u_ = position.x + 1.12; transformed.z += u_ * .22 * sin(uTime * 4. - u_ * 4. + iVal); transformed.y += u_ * .05 * sin(uTime * 3. + iVal); }'), VIEWS.length);
  const vs = VIEWS.map((v, i) => { const a = settle(v[0], v[1]) || v; return { x: a[0], z: a[1], y: W.floorAt(a[0], a[1]), v, used: false, i }; }), view = { on: -1, t: 0, w: 0, quick: false, s: null }, eye = new T.Vector3(), aimAt = new T.Vector3(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0); let still = 0, here = null;
  const begin = s => { view.on = 1; view.s = s; view.t = 0; view.quick = false; s.used = true; look.hidden = true; }, stop = () => { if (view.on > 0) { view.on = 0; view.quick = true; } };
  look.onclick = () => { look.blur(); if (here) { sfx.tap(); begin(here); } }; const EV = ['pointerdown', 'keydown', 'wheel']; EV.forEach(n => addEventListener(n, stop, { passive: true, capture: true }));
  function updateView(dt, t, play) {
    let n = 0, h = null; for (let i = 0; i < vs.length; i++) { const s = vs[i], d = Math.hypot(pos.x - s.x, pos.z - s.z); if (d < 58) { stamp(seats, n, s.x, s.y - .03, s.z, 0, 0, 0, 1, 1, 1); seats.iVal.array[n++] = i; } if (d < 2 && Math.abs(pos.y - s.y) < 1) h = s; else if (d > 5) s.used = false; } done(seats, n);
    const v = Math.hypot(vel.x, vel.z); still = h && play && v < .3 ? still + dt : 0; here = h;
    if (view.on < 0) { const b = !(h && play); if (look.hidden !== b) look.hidden = b; if (h && !h.used && !calm && still > 1.1) begin(h); }
    if (view.on < 0) return; if (view.on > 0 && (!play || v > 1.5)) stop(); view.t += dt;
    if (view.on > 0) { view.w = calm ? 1 : Math.min(1, view.w + dt / 3.4); if (view.t > (calm ? 4 : 7.2)) { view.on = 0; view.quick = false; } } else { view.w = calm ? 0 : view.w - dt / (view.quick ? .55 : 2); if (view.w <= 0) { view.w = 0; view.on = -1; still = 0; return; } }
    const s = view.s, c = s.v, a = Math.atan2(s.x - c[2], s.z - c[3]) + (calm ? 0 : (view.t - 3.5) * .035), w = view.w * view.w * view.w * (view.w * (view.w * 6 - 15) + 10);
    eye.set(s.x + Math.sin(a) * c[4], s.y + c[5], s.z + Math.cos(a) * c[4]); eye.y = Math.max(eye.y, W.groundAt(eye.x, eye.z) + 3); aimAt.set(lerp(s.x, c[2], .45), s.y + 1, lerp(s.z, c[3], .45)); m4.lookAt(eye, aimAt, up); turn.setFromRotationMatrix(m4);
    cam.position.lerp(eye, w); cam.quaternion.slerp(turn, w); U.eye.value.copy(cam.position);
  }

  let tick = 0;
  function update(dt, t) {
    const play = mode() === 'play'; dn = 0;
    updateSpirits(dt, t, play); updateFlies(dt, t); updateBirds(dt, t); updateFish(dt); updateTrail(dt, t, play); updateView(dt, t, play);
    dg.instanceCount = dn; marks.visible = dn > 0; if (dn) dA.needsUpdate = dB.needsUpdate = true;
    if (drift) { drift.visible = pos.x > -900 && !trail.visible; if ((tick -= dt) < 0) { tick = .5; drift.r = regionAt(); } const r = drift.r, m = drift.material.uniforms, k = 1 - Math.exp(-dt); m.cA.value.lerp(DYES[r][0], k); m.cB.value.lerp(DYES[r][1], k); m.slim.value = lerp(m.slim.value, SLIM[r], k); }
  }
  function dispose() { EV.forEach(n => removeEventListener(n, stop, { capture: true })); chip.remove(); look.remove(); scene.remove(root); root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); o.dispose?.(); }); }
  return { update, dispose, root, spirits: list, views: vs, hint: () => { const g = goal(); if (g) { show = 0; seek(g); } } };
}
