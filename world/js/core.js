// Shared look: soft toon light, gently curved world, wind, ink-to-colour, and a builder for rounded painted shapes.
import * as T from './three.module.min.js';
export { T };

export const WORLD = { x0: -140, z0: -105, w: 280, d: 210 };
export const U = { wetGround: { value: 0 }, /* 0 dry, 1 raining: concrete and asphalt turn darker (js/weather.js) */
  time: { value: 0 }, focus: { value: new T.Vector3() }, eye: { value: new T.Vector3() }, bend: { value: .0013 }, peek: { value: 0 }, // peek 1: a narrow view hole, for places where the camera already keeps clear of walls
 
  paint: { value: null }, field: { value: null }, ground: { value: null }, night: { value: 0 }, wind: { value: 1 },
  tint: { value: new T.Color(1, 1, 1) },
  // moving air, driven by atmosphere.js: gust strength, gust travel, cloud shadow strength, cloud drift. All zero = still air, no clouds.
  air: { value: new T.Vector4() }, day: { value: -1 }, city: { value: 0 } // day 0..1, set by main.js if it wants dawn and dusk told apart exactly
};
const box4 = `vec4(${WORLD.x0.toFixed(1)}, ${WORLD.z0.toFixed(1)}, ${WORLD.w.toFixed(1)}, ${WORLD.d.toFixed(1)})`;
export const GLSL = {
  uni: `precision highp float;
    uniform float uTime, uBend, uWind; uniform vec3 uFocus, uEye; uniform vec4 uAir;
    // 0..1 where a gust front is passing; fronts roll along (.93, .37) and are bent sideways so they never look ruled
    float gustAt(vec2 p){ float k = .5 + .5 * sin(dot(p, vec2(.93, .37)) * .17 - uAir.y + .9 * sin(dot(p, vec2(-.37, .93)) * .08)); return uAir.x * k * k * k; }`,
  bend: `vec3 q_ = wp.xyz - uFocus; wp.y -= dot(q_.xz, q_.xz) * uBend;`,
  ink: `// Shared linear-light exposure and hue-preserving filmic shoulder, before output encoding.
    vec3 lookTone(vec3 c){ c = max(c, vec3(0.)) * .92; float y = dot(c, vec3(.2126,.7152,.0722));
      float t = (y * (2.51 * y + .03)) / (y * (2.43 * y + .59) + .14);
      return c * (mix(y, t, .72) / max(y, .0001)); }
    uniform sampler2D uPaint; uniform float uNight; varying vec3 vWp;
    vec2 wuv(vec2 p){ vec4 b = ${box4}; return (p - b.xy) / b.zw; }
    // soft cloud shadows drifting over everything; cool and light, never grey
    vec3 cloudy(vec3 c, vec2 p){ vec2 q = p * .052 - vec2(.93, .37) * uAir.w; float k = sin(q.x + 1.6 * sin(q.y * .8 + 1.)) + sin(q.y * 1.3 + 1.4 * sin(q.x * .7 - uAir.w * .3)); float s = uAir.z * smoothstep(.35, 1.25, k), l = dot(c, vec3(.3,.55,.15)); return mix(vec3(l), c, 1. + .10 * s) * mix(vec3(1. + .035 * uAir.z, 1. + .025 * uAir.z, 1.), vec3(.93,.94,.93), s); } // a passing cloud, never a blue patch that reads as a puddle
    vec3 inkwash(vec3 c, vec2 p){ c = cloudy(c, p); float l = dot(c, vec3(.3,.55,.15)); return mix(vec3(l), c, .93) * vec3(1.02,.997,.988); } // the land is in full colour from the start
    vec3 inkmark(vec3 c, vec2 p){ return inkwash(c, p); }
`
};
const ramp = (() => { // one soft roll of light round the form, as on matte clay
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1), s = (a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const v = .22 + .78 * s(.18, 1); d.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const t = new T.DataTexture(d, n, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
})();

// opt: wind (GLSL weight), see (dither away when between camera and player), glow (lit at night), plain (skip ink)
export function soft(opt = {}, base = {}) {
  const m = opt.glow ? new T.MeshBasicMaterial({ vertexColors: true, ...base }) : new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...base });
  return patch(m, opt);
}
// Three broad light families. Direct diffuse retains Three's shadow-map visibility;
// reducing the ambient contribution restores form even when low quality has no shadow map.
const SHADE = body => `
  #if NUM_DIR_LIGHTS > 0
  { vec3 n_ = normalize(normal); float up_ = dot(n_, viewMatrix[1].xyz);
    float energy_ = max(dot(diffuseColor.rgb * directionalLights[0].color, vec3(.2126,.7152,.0722)), .0001);
    float sun_ = clamp(dot(reflectedLight.directDiffuse, vec3(.2126,.7152,.0722)) * 3.14159 / energy_, 0., 1.);
    float mid_ = smoothstep(0., .62, sun_), high_ = smoothstep(.42, 1., sun_);
    vec3 shade_ = mix(vec3(.68,.585,.59), vec3(.755,.69,.67), smoothstep(-.2,.85,up_)); // warm shade, never a blue ring
    vec3 light_ = mix(shade_, vec3(1.,.96,.91), mid_); light_ = mix(light_, vec3(1.16,1.09,1.), high_);
    ${body.plain ? 'light_ = mix(vec3(.91,.93,.98), light_, .48);' : ''}
    vec3 formed_ = diffuseColor.rgb * light_ + reflectedLight.indirectDiffuse * .22;
    float rim_ = 1. - clamp(dot(n_, normalize(vViewPosition)), 0., 1.); formed_ += diffuseColor.rgb * vec3(.16,.12,.10) * rim_ * rim_ * rim_; // the soft bright edge of clay
    outgoingLight = mix(formed_ + totalEmissiveRadiance, outgoingLight, uNight * .85);
    ${body.ground ? '' : `float land_ = texture2D(uField, clamp(wuv(vWp.xz), vec2(0.), vec2(1.))).r;
    float contact_ = 1. - smoothstep(.03, .75, max(vWp.y - land_, 0.));
    outgoingLight *= mix(vec3(1.), vec3(.75,.69,.67), contact_ * (1. - uNight * .5));`}
    ${body.leaf ? `// Green mask excludes woody stems and flowers sharing the tree material.
    float green_ = smoothstep(.015,.10,diffuseColor.g - max(diffuseColor.r,diffuseColor.b));
    float back_ = pow(max(dot(normalize(vViewPosition), -directionalLights[0].direction), 0.), 3.);
    float edge_ = pow(1. - abs(dot(n_, normalize(vViewPosition))), 2.);
    outgoingLight += diffuseColor.rgb * vec3(.82,.65,.25) * green_ * (back_ * .22 + edge_ * high_ * .12) * (1. - uNight);` : ''}
  }
  #endif`;
export function patch(m, opt) {
  const lit = !m.isMeshBasicMaterial && !opt.disc && !opt.face;
  m.customProgramCacheKey = () => JSON.stringify(opt);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uBend: U.bend, uFocus: U.focus, uEye: U.eye, uPaint: U.paint, uNight: U.night, uWind: U.wind, uAir: U.air, uField: U.field, uPeek: U.peek }); if (opt.city) s.uniforms.uCity = U.city;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL.uni}\nvarying vec3 vWp;${opt.see ? '\nattribute vec2 aTall; varying float vHide;' : ''}`)
      .replace('#include <project_vertex>', `
        vec4 wp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        ${opt.wind ? `{ float k_ = ${opt.wind}; float a_ = uTime * 1.5 + wp.x * .22 + wp.z * .17;
          wp.xz += uWind * k_ * vec2(sin(a_) + .45 * sin(a_ * 2.3 + 1.), .6 * cos(a_ * .9)) ; wp.y += k_ * .25 * sin(a_ * 2.7 + position.x * 3.);
          float g_ = gustAt(wp.xz); wp.xz += k_ * g_ * vec2(.93, .37) * (1.5 + .35 * sin(uTime * 5. + wp.x)); wp.y -= k_ * g_ * .3; }` : ''}
        vWp = wp.xyz; ${opt.see ? `vHide = 0.;
        #ifdef USE_INSTANCING
        if (aTall.x > 0.) { float sc_ = length(instanceMatrix[0].xyz), R_ = aTall.x * sc_ * .8; vec2 o_ = instanceMatrix[3].xz, e_ = uEye.xz, h_ = uFocus.xz - e_; float k_ = clamp(dot(o_ - e_, h_) / max(dot(h_, h_), .01), 0., .82); float top_ = instanceMatrix[3].y + aTall.y * sc_, sight_ = mix(uEye.y, uFocus.y + 1., k_); vHide = max((1. - smoothstep(R_, R_ + .7, length(o_ - e_ - h_ * k_))) * step(sight_ - .5, top_), (1. - smoothstep(R_ + 3.2, R_ + 4.2, length(o_ - e_))) * step(uEye.y - 2.2, top_)); }
        #endif` : ''}
        ${GLSL.bend}
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL.uni}\n${GLSL.ink}\nuniform sampler2D uField;${opt.city ? '\nuniform float uCity;' : ''}${opt.see ? '\nvarying float vHide; uniform float uPeek;' : ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${opt.city ? 'if (uCity < .999 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) >= uCity) discard; // city landmarks fade in only where a city is near' : ''}
        ${opt.see ? 'if (vHide > .5) discard; // a whole tree in front of the student steps aside; nothing is ever drawn as dots' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${!opt.plain && !opt.leaf && !opt.board && lit ? `{ float value_ = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
          diffuseColor.rgb = mix(vec3(value_) * vec3(1.025,1.,.96), diffuseColor.rgb, .87); }` : ''}
        ${opt.leaf ? `{ float green_ = smoothstep(.015,.10,diffuseColor.g - max(diffuseColor.r,diffuseColor.b));
          float patch_ = .5 + .3 * sin(vWp.x * .15 + sin(vWp.z * .11)) + .2 * sin(vWp.z * .23 - vWp.x * .06);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.12,.25,.115), vec3(.29,.42,.16), patch_), green_ * .46); }` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${opt.leaf ? `{ float green_ = smoothstep(.015,.10,diffuseColor.g - max(diffuseColor.r,diffuseColor.b));
          normal = normalize(mix(normal, viewMatrix[1].xyz, green_ * .14)); }` : ''}`)
      .replace('#include <opaque_fragment>', `${lit ? SHADE(opt) : ''}
        ${opt.glow ? 'outgoingLight *= mix(.82, 1.35, uNight);' : ''}
        ${opt.ink ? 'outgoingLight = inkmark(outgoingLight, vWp.xz);' : opt.disc || opt.face ? '' : opt.plain ? 'outgoingLight = cloudy(outgoingLight, vWp.xz);' : 'outgoingLight = inkwash(outgoingLight, vWp.xz);'}
        outgoingLight = lookTone(outgoingLight);
        #include <opaque_fragment>`);
  };
  return m;
}

/* ---------- rounded painted shapes ---------- */
let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; export const reseed = n => { seed = n; };
const geo = {}, keep = (k, f) => geo[k] ||= f();
const flat = g => g.index ? g.toNonIndexed() : g;
export const G = {
  ball: (d = 3) => keep('b' + d, () => flat(new T.SphereGeometry(1, [6, 8, 12, 18, 28][d], [4, 6, 9, 13, 20][d]))),
  dome: () => keep('dome', () => flat(new T.SphereGeometry(1, 22, 10, 0, 6.2832, 0, 1.5708))),
  cyl: (a = 1, b = 1, n = 18) => keep(`c${a},${b},${n}`, () => flat(new T.CylinderGeometry(a, b, 1, n))),
  cap: (r, h) => keep(`p${r.toFixed(3)},${h.toFixed(3)}`, () => flat(new T.CapsuleGeometry(r, h, 5, 12))),
  torus: (r, t, a = 6.2832) => keep(`t${r},${t},${a}`, () => flat(new T.TorusGeometry(r, t, 8, 30, a))),
  lathe: (pts, n = 22) => keep('l' + JSON.stringify(pts) + n, () => flat(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n))),
  rbox(w, h, d, r = .08) { // box with rounded edges
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    return keep(`r${[w, h, d, r].map(v => v.toFixed(2))}`, () => {
      const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
      const H = [w / 2, h / 2, d / 2], m = (t, a) => { const i = Math.round((t + .5) * 3), s = H[a]; return [-s, -s + r, s - r, s][i]; };
      for (let i = 0; i < p.count; i++) {
        v.set(m(p.getX(i), 0), m(p.getY(i), 1), m(p.getZ(i), 2));
        c.set(Math.max(-H[0] + r, Math.min(H[0] - r, v.x)), Math.max(-H[1] + r, Math.min(H[1] - r, v.y)), Math.max(-H[2] + r, Math.min(H[2] - r, v.z)));
        v.sub(c); if (v.lengthSq() < 1e-9) v.set(n.getX(i), n.getY(i), n.getZ(i)); v.normalize(); n.setXYZ(i, v.x, v.y, v.z);
        v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
      }
      return flat(g);
    });
  }
};
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), N3 = new T.Matrix3(), C1 = new T.Color();
export class Paint {
  constructor(ox = 0, oy = 0, oz = 0) { this.p = []; this.n = []; this.c = []; this.o = [ox, oy, oz]; this.k = 1; }
  // o: s scale, r rotation, puff centre for cloud-like shading, grad [bottom, top] brightness, j colour variation
  add(g, color, pos, o = {}) {
    const s = o.s ?? 1, sc = Array.isArray(s) ? s : [s, s, s], [ox, oy, oz] = this.o;
    M.compose(V.set(pos[0] + ox, pos[1] + oy, pos[2] + oz), Q.setFromEuler(E.set(...(o.r || [0, 0, 0]))), new T.Vector3(...sc)); N3.getNormalMatrix(M);
    const a = g.attributes.position, b = g.attributes.normal, base = C1.set(color).clone(), jit = 1 + (rnd() - .5) * 2 * (o.j ?? .03), gr = o.grad || [.86, 1.06], v = new T.Vector3(), n = new T.Vector3();
    let lo = 1e9, hi = -1e9; const at = this.p.length;
    if (!o.puff && a.array && b?.array && a.itemSize === 3 && b.itemSize === 3 && !a.normalized && !b.normalized) { // the same sums as below, written out: most of the start goes through here
      const A = a.array, B = b.array, m = M.elements, q = N3.elements, P = this.p, N = this.n;
      for (let i = 0, k = a.count * 3; i < k; i += 3) {
        let x = A[i], y = A[i + 1], z = A[i + 2]; const Y = m[1] * x + m[5] * y + m[9] * z + m[13]; P.push(m[0] * x + m[4] * y + m[8] * z + m[12], Y, m[2] * x + m[6] * y + m[10] * z + m[14]); if (Y < lo) lo = Y; if (Y > hi) hi = Y;
        x = B[i]; y = B[i + 1]; z = B[i + 2]; const X = q[0] * x + q[3] * y + q[6] * z, V2 = q[1] * x + q[4] * y + q[7] * z, W = q[2] * x + q[5] * y + q[8] * z, l = 1 / (Math.sqrt(X * X + V2 * V2 + W * W) || 1); N.push(X * l, V2 * l, W * l);
      }
    } else for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(M); n.fromBufferAttribute(b, i).applyMatrix3(N3).normalize();
      if (o.puff) n.lerp(new T.Vector3(v.x - ox - o.puff[0], v.y - oy - o.puff[1], v.z - oz - o.puff[2]).normalize(), .7).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y);
    }
    if (o.span) [lo, hi] = [o.span[0] + oy, o.span[1] + oy];
    for (let i = at; i < this.p.length; i += 3) { const t = Math.max(0, Math.min(1, (this.p[i + 1] - lo) / (hi - lo + 1e-5))), k = (gr[0] + (gr[1] - gr[0]) * t) * jit; this.c.push(base.r * k, base.g * k, base.b * k); }
    return this;
  }
  box(c, x, y, z, w, h, d, r = .08, o) { return this.add(G.rbox(w, h, d, r), c, [x, y + h / 2, z], o); }
  cyl(c, x, y, z, r0, r1, h, o, n = 18) { return this.add(G.cyl(r1 / Math.max(r0, r1), r0 / Math.max(r0, r1), n), c, [x, y + h / 2, z], { ...o, s: [Math.max(r0, r1), h, Math.max(r0, r1)] }); }
  ball(c, x, y, z, s, o, d = 3) { return this.add(G.ball(d), c, [x, y, z], { ...o, s }); }
  geometry() {
    const g = new T.BufferGeometry(), f = a => new T.Float32BufferAttribute(a, 3);
    g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c)); g.computeBoundingSphere(); return g;
  }
  mesh(mat, shadow = true) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export const MAT = {};
export function initMaterials() {
  MAT.solid = soft({ see: 1 }); MAT.mark = soft({ see: 1, ink: 1 }); MAT.body = soft({ plain: 1 }); MAT.pass = soft({ plain: 1, see: 1 }); MAT.leaf = soft({ see: 1, leaf: 1, wind: 'smoothstep(1., 6., position.y) * .16' });
  MAT.flag = soft({ see: 1, wind: 'smoothstep(.2, 3., position.y) * .1' }, { side: T.DoubleSide }); MAT.glow = soft({ see: 1, glow: 1 });
  Object.assign(MAT, { citySolid: soft({ see: 1, city: 1 }), cityMark: soft({ see: 1, ink: 1, city: 1 }), cityLeaf: soft({ see: 1, leaf: 1, city: 1, wind: 'smoothstep(1., 6., position.y) * .16' }), cityFlag: soft({ see: 1, city: 1, wind: 'smoothstep(.2, 3., position.y) * .1' }, { side: T.DoubleSide }), cityGlow: soft({ see: 1, glow: 1, city: 1 }) });
  MAT.reed = soft({ see: 1, wind: 'position.y * position.y * .035' });
}
// brush lettering for festive or old signs and big titles only, never for words students must read to go on. Use weight 400: it has no other.
export const BRUSH = '"Ma Shan Zheng","Kaiti SC","STKaiti","KaiTi","Noto Sans SC","PingFang SC",sans-serif';
const inked = '春风入户家暖笑语盈门岁安福平吉祥会馆茶室一封书请和慈宫圆喜新年快乐恭贺万事如意团中秋节三了京北哈哥圳块城外市座形成拜拼方本根深热的角迪郊都闹';
export const brushReady = Promise.race([(globalThis.document?.fonts?.load ? document.fonts.load('400 40px "Ma Shan Zheng"', inked) : Promise.resolve()).catch(() => 0), new Promise(r => setTimeout(r, 6000))]);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const bendAt = (x, z) => { const f = U.focus.value; return ((x - f.x) ** 2 + (z - f.z) ** 2) * U.bend.value; };
