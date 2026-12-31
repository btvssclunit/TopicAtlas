// The animals of 新加坡动物园: read from models/zoo/zoo.glb (built by tools/build_zoo_animals.py), one skinned mesh each, moved by code.
// An animal looks to +z. a.set(bone, x, y, z) turns a joint; every frame starts from the resting shape.
import { T, soft, lerp, clamp, smooth } from './core.js?v=12312209';
const { PI, sin, cos, abs, max, min, hypot, atan2, exp, random, sqrt } = Math, angle = (a, b) => atan2(sin(a - b), cos(a - b));

/* ---------- the file ---------- */
let file = null; const TYPE = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
export const loadZoo = () => file ||= (async () => { const r = await fetch(new URL('../models/zoo/zoo.glb?v=3', import.meta.url)); if (!r.ok) throw Error('zoo.glb ' + r.status); const b = await r.arrayBuffer(), v = new DataView(b), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), at = 28 + n, kinds = {};
  const get = i => { const a = j.accessors[i], q = j.bufferViews[a.bufferView], o = at + q.byteOffset; return new TYPE[a.componentType](b.slice(o, o + q.byteLength)); };
  for (const nd of j.nodes) { if (nd.mesh == null) continue; const p = j.meshes[nd.mesh].primitives[0], A = p.attributes, c4 = get(A.COLOR_0), k = c4.length / 4, col = new Float32Array(k * 3), coat = new Float32Array(k); for (let i = 0; i < k; i++) { for (let e = 0; e < 3; e++) col[i * 3 + e] = c4[i * 4 + e] / 65535; coat[i] = c4[i * 4 + 3] < 64000 ? 1 : 0; }
    const J = j.skins[nd.skin].joints, bones = J.map(i => ({ n: j.nodes[i].name, t: j.nodes[i].translation, up: J.findIndex(q => j.nodes[q].children?.includes(i)) })); kinds[j.meshes[nd.mesh].name] = { P: get(A.POSITION), N: get(A.NORMAL), C: col, K: coat, J: new Uint16Array(get(A.JOINTS_0)), W: Float32Array.from(get(A.WEIGHTS_0), x => x / 255), I: get(p.indices), bones }; }
  return kinds; })().catch(e => { file = null; throw e; });

/* ---------- the coats: stripes, patches, shell and long hair are worked out on the resting shape, so they never stretch or blur ---------- */
const COAT = { zebra: 1, giraffe: 2, tortoise: 3, orangutan: 4 }; const mats = {};
function coat(kind) { return mats[kind] ||= (() => { const k = COAT[kind] || 0, m = soft({ plain: 1, zoo: k }), go = m.onBeforeCompile; m.onBeforeCompile = s => { go(s); if (!k) return;
  s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp; attribute float coat; varying float vCoat; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCoat = coat; vRest = position;');
  s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', `varying vec3 vWp; varying float vCoat; varying vec3 vRest;
    vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1,311.7,74.7)), dot(p, vec3(269.5,183.3,246.1)), dot(p, vec3(113.5,271.9,124.6))); return fract(sin(p) * 43758.5453); }
    vec2 cells(vec3 p){ vec3 i = floor(p), f = p - i; float a = 9., b = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), o = g + .15 + .7 * h3(i + g) - f; float d = dot(o, o); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(vec2(a, b)); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 p = vRest; float on = smoothstep(.45, .55, vCoat); ${[ '',
    // narrow upright stripes on the body, rings on the legs, bands across the neck and thin ones on the face
    `p.x = abs(p.x); float leg = smoothstep(.86, .62, p.y), nk = smoothstep(.02, .22, dot(p - vec3(0., 1.2, .5), vec3(0., .81, .59))), hd = smoothstep(1.56, 1.66, p.y + (p.z - .9) * .35);
     float zc = p.z > 0. ? .42 : -.46, w0 = p.z * 1.02 + (p.y - 1.) * .10 + smoothstep(-.2, -.62, p.z) * (p.y - .95) * -.55, w = mix(w0, zc * 1.02 - (p.y - .76) * 1.05, leg); w = mix(w, .51 + (dot(p, vec3(0., .85, .53)) - 1.285) * .95, nk); w = mix(w, .975 + (p.z - .78) * 1.05 - (p.y - 1.6) * .5 - p.x * .5, hd * nk); float u = w * 11.5, d = abs(fract(u) - .5) * 2., e = fwidth(u) * 1.3; float s = smoothstep(.52 - e, .52 + e, d); s = mix(s, .48, smoothstep(.55, 1.1, e)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.048, .038, .036), s * on);`,
    `vec3 q = p; q.x = abs(q.x); q.z += .05; vec2 c = cells(q * mix(vec3(4.7), vec3(3.5), smoothstep(.9, 1.5, p.y)) + vec3(3.7, 1.2, 8.1)); float g = c.y - c.x, e = fwidth(g); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.42, .165, .055), vec3(.52, .23, .085), smoothstep(.1, .7, c.x)), smoothstep(.10 - e, .13 + e, g) * on);`,
    `vec2 c = cells(vec3(p.x * 3.1, (p.y - .3) * 2.0, p.z * 3.0) + vec3(5.5, 2.5, 5.5)); float g = c.y - c.x, e = fwidth(g); diffuseColor.rgb *= mix(1., mix(.62, mix(1.32, .98, smoothstep(.05, .5, c.x)), smoothstep(.05 - e, .1 + e, g)), on);`,
    `vec3 q = vec3(p.x * 46. + sin(p.y * 9.) * .9, p.y * 6., p.z * 46. + cos(p.y * 8.) * .9); float n = sin(q.x + q.y * .6) * sin(q.z - q.y); n = mix(n, 0., clamp(fwidth(q.x) * .5, 0., 1.)); diffuseColor.rgb *= mix(1., 1. + .11 * n, on);`][k]} }`); };
  m.customProgramCacheKey = () => 'zoo' + k; return m; })(); }
export function dropCoats() { for (const k in mats) { mats[k].dispose(); delete mats[k]; } for (const k in geos) { geos[k].dispose(); delete geos[k]; } }
const geos = {}; const shape = (kind, K) => geos[kind] ||= (() => { const g = new T.BufferGeometry(), f = (n, a, w) => g.setAttribute(n, new T.BufferAttribute(a, w)); f('position', K.P, 3); f('normal', K.N, 3); f('color', K.C, 3); f('coat', K.K, 1); f('skinIndex', K.J, 4); f('skinWeight', K.W, 4); g.setIndex(new T.BufferAttribute(K.I, 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.7; return g; })();

/* ---------- one animal ---------- */
export const SIZE = { giraffe: [3.8, .95], zebra: [2, .8], rhino: [1.7, 1.15], hippo: [.9, .6], tortoise: [.75, .55], otter: [.65, .42], orangutan: [1.4, .5], proboscis: [.95, .35] }; // height, half the length
export function makeAnimal(kinds, kind, o = {}) {
  const K = kinds[kind], root = new T.Group(), bones = K.bones.map(q => { const b = new T.Bone(); b.name = q.n; b.position.fromArray(q.t); return b; }), B = {}, rest = {}; K.bones.forEach((q, i) => { B[q.n] = bones[i]; rest[q.n] = bones[i].position.clone(); if (q.up >= 0) bones[q.up].add(bones[i]); });
  const mesh = new T.SkinnedMesh(shape(kind, K), coat(kind)); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.castShadow = false; mesh.receiveShadow = true; root.add(mesh); if (BIG[kind]) B.head.scale.setScalar(BIG[kind]); const s = o.s || 1; root.scale.setScalar(s); root.rotation.order = 'YXZ';
  const a = { kind, root, mesh, B, rest, s, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, ph: random() * 6, t: random() * 20, look: 0, lookY: 0, act: 'stand', k: 0, blink: random() * 4, seed: random() * 9, m: {}, female: !!o.female };
  a.set = (b, x = 0, y = 0, z = 0) => { const q = B[b]; if (q) q.rotation.set(x, y, z); return a; }; a.turn = (b, x = 0, y = 0, z = 0) => { const q = B[b].rotation; q.x += x; q.y += y; q.z += z; return a; };
  a.ease = (k, to, dt, r = 5) => a.m[k] = lerp(a.m[k] ?? 0, to, 1 - exp(-dt * r)); // a named amount that glides to where it should be
  a.head = (dx, dy, dz, out = new T.Vector3()) => { root.updateMatrixWorld(true); return out.set(dx, dy, dz).applyMatrix4(B.head.matrixWorld); };
  a.dispose = () => { root.removeFromParent(); mesh.skeleton.dispose(); }; return a;
}

/* ---------- how each kind moves. All of them breathe, blink and look about ---------- */
const GAIT = { giraffe: [.42, .5, 1.5], zebra: [.5, .75, .9], rhino: [.4, .55, .7], hippo: [.5, .6, .36], tortoise: [.42, 0, .24], otter: [.7, .9, .2] }; // swing of the leg, bend of the knee, length of the leg
const clear = a => { for (const n in a.B) { a.B[n].rotation.set(0, 0, 0); a.B[n].position.copy(a.rest[n]); } };
const BIG = { giraffe: 1.34, zebra: 1.12, tortoise: 1.16, orangutan: 1.08, proboscis: 1.08, otter: 1.06 }; // rounder, younger heads
function face(a, dt, calm) { a.blink -= dt; if (a.blink < -.16) a.blink = 1.6 + random() * 4; a.B.eyes.scale.y = a.blink < 0 ? .12 : 1; void calm; }
export function walk(a, dt) { const G = GAIT[a.kind], w = a.ease('walk', clamp(a.v / (G[2] * .5)), dt, 7), A = G[0] * w; a.ph += dt * a.v / a.s / (G[2] * sin(max(.12, G[0])) * 2) * PI; const p = a.ph; // the foot on the ground goes back as fast as the body goes ahead
  [['lFL', 'sFL', 0], ['lBR', 'sBR', .35], ['lFR', 'sFR', PI], ['lBL', 'sBL', PI + .35]].forEach(([l, s, o]) => { const u = p + o; a.set(l, -sin(u) * A, 0, 0); if (a.B[s]) a.set(s, max(0, cos(u)) * G[1] * w, 0, 0); }); a.B.body.position.y += abs(sin(p)) * .022 * w * a.rest.body.y; a.turn('body', 0, sin(p) * .025 * w, sin(p) * .02 * w); return w; }
export function pose(a, dt, t, calm) { clear(a); a.t += dt; const q = a.act, on = (k, r) => a.ease(k, q === k ? 1 : 0, dt, r), br = calm ? 0 : sin(a.t * 1.7 + a.seed) * .012, chew = calm ? 0 : sin(a.t * 7); face(a, dt, calm); const L = a.ease('look', clamp(a.look, -.9, .9), dt, 3), Y = a.ease('lookY', a.lookY, dt, 3), sway = calm ? 0 : sin(a.t * 1.3 + a.seed);
  if (a.kind === 'orangutan' || a.kind === 'proboscis') return ape(a, dt, q, on, L, Y, br, chew, calm);
  const w = walk(a, dt), eat = on('eat', 3), high = on('high', 3), drink = on('drink', 3), rub = on('rub', 4);
  if (a.kind === 'giraffe') { const h = a.ease('reach', q === 'feed' ? a.reach ?? .5 : 0, dt, 2.6), lick = q === 'feed' || high > .5 ? sin(a.t * 3) * .05 : 0; a.set('neck1', .06 * sin(a.ph * 2) * w + br + eat * 1.05 + drink * 1.30 + h * .95 - high * .08, L * .4, 0).set('neck2', br + eat * .95 + drink * .9 + h * .62 - high * .10, L * .35, 0).set('head', -eat * .85 - drink * .5 - h * 1.0 - high * .18 + lick + Y + (eat + high) * chew * .03, L * .35, (eat + high) * chew * .02); if (drink > .01) { a.turn('lFL', -.10 * drink, 0, .42 * drink).turn('lFR', -.10 * drink, 0, -.42 * drink); a.B.body.position.y -= .12 * drink; a.turn('body', .05 * drink); } a.set('tail', .1 + sway * .05, 0, sway * .22); return; }
  if (a.kind === 'zebra') { a.set('neck1', br + eat * 1.25 + drink * 1.25 + .05 * sin(a.ph * 2) * w + rub * .25, L * .6, rub * .15).set('head', -eat * .35 - drink * .2 + Y + eat * chew * .03, L * .5, eat * chew * .03 + rub * sway * .1).set('tail', .15, 0, sin(a.t * 3.1) * .28); return; }
  if (a.kind === 'rhino') { a.set('neck1', br + eat * .42 + .03 * sin(a.ph * 2) * w - rub * .12, L * .45, 0).set('head', eat * .38 + Y + eat * chew * .025, L * .4, eat * chew * .025).set('tail', .08, 0, sin(a.t * 2.2) * .22); return; }
  if (a.kind === 'hippo') { const o = on('open', 4) * .8, swim = a.ease('swim', a.wet ? 1 : 0, dt, 3); a.set('head', br - o * .42 + eat * .32 + Y + swim * -.12, L * .7, eat * chew * .04).set('jaw', o * .62 + eat * max(0, chew) * .16, 0, 0).set('tail', 0, 0, sin(a.t * 5) * .25); if (a.wet && w > .2) a.B.body.position.y += abs(sin(a.ph * .5)) * .07 * swim; return; }
  if (a.kind === 'tortoise') { a.set('neck1', br * 1.5 - high * .55 + eat * .55, L * .7, 0).set('head', high * .28 - eat * .15 + Y + (eat + high) * max(0, chew) * .1, L * .5, 0); a.B.neck1.position.z += .05 * high + .03 * w; return; }
  if (a.kind === 'otter') { const up = on('up', 5), nib = on('nib', 6), sw = a.ease('swim', a.wet ? 1 : 0, dt, 6), T_ = a.t * 9, hi = max(up, nib); a.turn('body', -hi * .98 - sw * .06 + (1 - hi) * (1 - sw) * .10 * sin(a.ph * 2) * w).set('chest', -hi * .22 - (1 - hi) * .14 * sin(a.ph * 2) * w, 0, sw * sin(T_) * .08).set('head', hi * .98 + sw * .1 + br + Y, L * .8, nib * chew * .05).set('tail', hi * .95 + sin(a.ph) * .1 * w, sin(T_ * (sw ? 1 : .15)) * (.12 + sw * .25), 0).set('tail2', hi * .1, sin(T_ * (sw ? 1 : .15) - .9) * (.18 + sw * .3), 0);
    if (hi > .01) { a.turn('lBL', hi * .92).turn('lBR', hi * .92); const e = nib * (.12 + chew * .10); a.set('lFL', lerp(a.B.lFL.rotation.x, .15 - nib * .95 - e, hi), 0, -.25 * nib).set('lFR', lerp(a.B.lFR.rotation.x, .15 - nib * .95 - e, hi), 0, .25 * nib); a.B.body.position.y += hi * .02; } if (sw > .01) { for (const [n, s] of [['lFL', 0], ['lFR', 2.6], ['lBL', 1.3], ['lBR', 3.9]]) a.B[n].rotation.x = lerp(a.B[n].rotation.x, .7 + sin(T_ + s) * .6, sw); } }
}
// 红毛猩猩 and 长鼻猴: sit, eat, wave, hang below a rope hand over hand, leap
function ape(a, dt, q, on, L, Y, br, chew, calm) { const O = a.kind === 'orangutan', sit = on('sit', 6) + 0, eat = on('eat', 6), hang = on('hang', 6), leap = on('leap', 14), wave = on('wave', 6), down = max(sit, eat, wave), st = max(0, 1 - down - hang - leap), u = a.swing || 0, sc = calm ? 0 : sin(a.t * .9 + a.seed);
  a.set('body', down * -.05 + st * .1 + leap * 1.0, hang * sin(u) * .35, hang * sin(u) * .12).set('chest', br + down * .10 - leap * .15, 0, sc * .02).set('head', -down * .06 + br - leap * .7 - hang * .15 + Y + eat * chew * .02, L * .95 + hang * -sin(u) * .3, sc * .04 + eat * chew * .02);
  // legs: out to the front when sitting, tucked when hanging
  const hip = O ? -1.12 : -1.25, kn = O ? .75 : 1.25; for (const [n, e] of [['L', 1], ['R', -1]]) { a.set('l' + n, down * hip + hang * (-.75 + .18 * sin(u * 1 + e)) + leap * .5 * e * .3 - leap * .5, 0, e * (.12 * down - .05)).set('s' + n, down * kn + hang * 1.0 + leap * .5, 0, 0); }
  // arms. up is how far an arm is raised over the head
  const R = O ? 2.62 : 2.75, arm = (n, e, up, fx, fz, bend) => a.set('a' + n, fx, 0, e * up * R + e * fz).set('f' + n, bend, 0, 0); const hu = clamp(sin(u) * 1.6, -1, 1); // which hand holds
  const rest = down * (O ? -.42 : -.62), restB = down * (O ? -.35 : -.65), bite = .5 + .5 * chew * .16;
  arm('L', 1, hang * (.97 - .25 * max(0, -hu) * .5) + leap * .62, rest + hang * sin(u) * .42 + leap * -.4, down * -.12, restB - hang * .22 * max(0, -hu));
  arm('R', -1, hang * (.97 - .25 * max(0, hu) * .5) + leap * .62 + wave * .80, rest * (1 - eat) - hang * sin(u) * .42 + leap * -.4, down * -.12 * (1 - eat), restB * (1 - eat) - hang * .22 * max(0, hu)); if (eat > .01) { const b = chew * .05; a.turn('aR', eat * (O ? -.86 : -.9), eat * (O ? .51 : .26), eat * .14).turn('fR', eat * ((O ? -1.84 : -1.68) + b), 0, eat * .7); } if (wave > .01) a.turn('fR', 0, 0, sin(a.t * 7) * .35 * wave);
  if (!O) { a.set('tail', -down * .55 + leap * .6, sc * .1, 0).set('tail2', -down * .75, sc * .2, 0); a.B.nose.scale.setScalar(a.female ? .5 : 1.06); /* the male's nose hangs down to the mouth; built in tools/build_zoo_animals.py after photographs */ if (!a.female) a.set('nose', sin(a.t * 3) * .02 + eat * chew * .05); } }

/* ---------- walking about on their own ground: go somewhere, do something there, go on. A way that would cross a tree, a rock or the water is not taken ---------- */
export function roam(a, A) { // A: inside(x, z) free to stand; h(x, z) ground; acts [[name, seconds, weight]]; spots [{x, z, yaw, act, s}]; speed; peers
  const S = { to: null, wait: random() * 2, spot: null, stuck: 0, cmd: null }; a.roam = S;
  const free = (x0, z0, x1, z1) => { const n = max(2, (hypot(x1 - x0, z1 - z0) / .3) | 0); for (let i = 1; i <= n; i++) if (!A.inside(lerp(x0, x1, i / n), lerp(z0, z1, i / n), a)) return false; return true; };
  S.go = (x, z, then) => { if (!free(a.x, a.z, x, z)) return false; S.to = [x, z]; S.then = then || null; S.spot = null; S.stuck = 0; return true; };
  S.pick = () => { const L = (A.spots || []).filter(s => !(A.peers || []).some(b => b !== a && (b.roam?.spot === s || hypot(b.x - s.x, b.z - s.z) < 1.2 * a.s))); if (L.length && random() < .45) { const s = L[random() * L.length | 0]; if (hypot(s.x - a.x, s.z - a.z) > .4 && S.go(s.x, s.z)) { S.spot = s; return; } } for (let i = 0; i < 24; i++) { const [x, z] = A.any(); if (hypot(x - a.x, z - a.z) > SIZE[a.kind][1] * 1.2 && !(A.peers || []).some(b => b !== a && hypot(b.x - x, b.z - z) < SIZE[a.kind][1] * 1.8 * a.s) && S.go(x, z)) return; } S.wait = 1; };
  const act = n => { const W = A.acts.reduce((s, q) => s + q[2], 0); let r = random() * W, q = A.acts[0]; for (const e of A.acts) if ((r -= e[2]) < 0) { q = e; break; } a.act = n || q[0]; S.wait = (n ? 5 : q[1]) * (.7 + random() * .6); };
  S.do = (n, sec = 6) => { S.to = null; S.spot = null; a.act = n; S.wait = sec; S.cmd = n; };
  S.step = (dt, t) => { if (S.hold) { a.v = lerp(a.v, 0, 1 - exp(-dt * 5)); return; }
    if (!S.to) { a.v = lerp(a.v, 0, 1 - exp(-dt * 6)); if (S.face !== undefined) a.yaw += clamp(angle(S.face, a.yaw), -dt * (a.held ? 1.7 : .9), dt * (a.held ? 1.7 : .9)); if ((S.wait -= dt) < 0) { S.cmd = null; S.face = undefined; a.act = 'stand'; S.pick(); } else if (a.act === 'stand' && random() < dt * .4) a.look = (random() - .5) * 1.3; return; }
    a.act = 'stand'; a.look *= exp(-dt * 2); const dx = S.to[0] - a.x, dz = S.to[1] - a.z, d = hypot(dx, dz), want = atan2(dx, dz), off = angle(want, a.yaw), hot = A.quick?.(a) || 1; let v = A.speed * hot * clamp(1.25 - abs(off) * 1.1) * clamp(d * 1.6 + .15); const turn = (A.turn || 1.3) * hot; a.yaw += clamp(off * 3, -turn, turn) * dt;
    let near = 0; for (const b of A.peers || []) if (b !== a) { const ex = b.x - a.x, ez = b.z - a.z, e = hypot(ex, ez), r = (SIZE[a.kind][1] * a.s + SIZE[b.kind][1] * b.s) * .95; if (e < r) { near = 1; const k = (r - e) / max(e, .01) * dt * 1.2, nx = a.x - ex * k, nz = a.z - ez * k; if (A.inside(nx, nz, a)) { a.x = nx; a.z = nz; } if (ex * dx + ez * dz > 0) v *= .3; } }
    a.v = lerp(a.v, v, 1 - exp(-dt * 4)); const nx = a.x + sin(a.yaw) * a.v * dt, nz = a.z + cos(a.yaw) * a.v * dt; if (A.inside(nx, nz, a)) { a.x = nx; a.z = nz; } else { a.v *= .5; S.stuck += dt * 2; } if (near) S.stuck += dt * .5; S.stuck += dt * .08; if (S.stuck > 2) { S.to = null; S.wait = .4; S.spot = null; return; }
    if (d < .22 + a.v * .12) { const s = S.spot, f = S.then; S.to = null; S.then = null; if (f) { a.act = 'stand'; S.wait = 4; f(); } else { act(s?.act); if (s?.yaw !== undefined) S.face = s.yaw; } S.spot = s; } void t; };
  return S; }
export { angle };
