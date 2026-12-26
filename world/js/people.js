// Characters: big round heads, pear bodies, soft limbs. Movement is done in code, so no skeleton files are needed.
import { T, G, Paint, MAT, soft, lerp, clamp } from './core.js?v=12260937';
const SKIN = ['#ffdcc0', '#f7c9a3', '#e8b186', '#c98d62', '#a56c48'], HAIR = ['#3a2d2b', '#4a3630', '#2b2a30', '#5b4034'], TOP = ['#e2604d', '#4fb0b0', '#f4bf4b', '#5a9fd0', '#7dbb63', '#b59be0', '#ef8468', '#f6a6b4'], LOW = ['#3f5f8a', '#6b5a4c', '#4b6b63', '#7a4c55', '#55607a'];
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };

let faceMat, discMat, discGeo; const faceGeo = [];
function faces() { // four painted expressions: open, blink, talk, happy
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.lineCap = 'round';
  for (let f = 0; f < 4; f++) {
    g.save(); g.translate(f * 256, 0);
    for (const s of [-1, 1]) {
      const x = 128 + s * 50;
      if (f === 0 || f === 2) { g.fillStyle = '#35292b'; g.beginPath(); g.ellipse(x, 104, 18, 28, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 6, 92, 7, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 5, 114, 3, 0, 7); g.fill(); }
      else { g.strokeStyle = '#35292b'; g.lineWidth = 8; g.beginPath(); if (f === 1) { g.moveTo(x - 15, 108); g.quadraticCurveTo(x, 115, x + 15, 108); } else { g.moveTo(x - 16, 112); g.quadraticCurveTo(x, 88, x + 16, 112); } g.stroke(); }
      g.strokeStyle = 'rgba(70,45,40,.75)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 14, 58 + (s > 0 ? -2 : 3)); g.quadraticCurveTo(x, 49, x + 14, 58 + (s > 0 ? 3 : -2)); g.stroke();
      const r = g.createRadialGradient(x + s * 18, 146, 2, x + s * 18, 146, 24); r.addColorStop(0, 'rgba(245,120,110,.55)'); r.addColorStop(1, 'rgba(245,120,110,0)'); g.fillStyle = r; g.fillRect(x + s * 18 - 26, 120, 52, 52);
    }
    g.fillStyle = 'rgba(190,100,80,.5)'; g.beginPath(); g.ellipse(128, 136, 7, 5, 0, 0, 7); g.fill();
    if (f < 2) { g.strokeStyle = '#8c4038'; g.lineWidth = 6; g.beginPath(); g.moveTo(112, 160); g.quadraticCurveTo(128, 173, 144, 160); g.stroke(); }
    else { g.fillStyle = '#99413c'; g.beginPath(); g.moveTo(108, 156); g.quadraticCurveTo(128, 162, 148, 156); g.quadraticCurveTo(146, f === 2 ? 186 : 182, 128, f === 2 ? 188 : 184); g.quadraticCurveTo(110, 186, 108, 156); g.fill(); g.fillStyle = '#f29a90'; g.beginPath(); g.ellipse(128, 178, 11, 6, 0, 0, 7); g.fill(); }
    g.restore();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(52,58,34,.42)'); r.addColorStop(1, 'rgba(52,58,34,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); discMat = soft({ disc: 1 }, { vertexColors: false, map: new T.CanvasTexture(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); discGeo = new T.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2); }
  faceMat = soft({ face: 1, plain: 1 }, { vertexColors: false, map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let f = 0; f < 4; f++) { const q = new T.SphereGeometry(.437, 18, 14, Math.PI / 2 - .98, 1.96, .72, 1.7), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) + f) / 4); q.scale(1.06, 1, 1); faceGeo.push(q); }
}

export function makePerson(o) {
  if (!faceMat) faces();
  const h = hash(o.name || 'x'), old = o.g === 'om' || o.g === 'of', fem = o.g === 'f' || o.g === 'of' || o.fem, kid = o.g === 'c';
  const local = /阿|莎|蒂|普丽|拉|努|哈|苏丽|维|古|卡|穆|法|西|拉吉|娜迪/.test(o.name || ''), skin = o.skin || SKIN[local ? 2 + h % 3 : h % 3], hair = o.hair || (old ? ['#d9d6d2', '#b9b5b2'][h % 2] : HAIR[(h >> 3) % 4]), top = o.top || TOP[(h >> 5) % 8], low = o.low || LOW[(h >> 7) % 5], tudung = fem && /西蒂|阿米娜|努/.test(o.name || '') && !o.top;
  const root = new T.Group(), hip = new T.Group(), head = new T.Group(); root.add(hip);
  const wide = [1.13, 1, .9], b = new Paint(); // body: shoulders, waist and hem, slightly wider than deep
  const skirt = fem && !o.bag && (h >> 9) % 3;
  b.add(G.lathe([[0, 0], [.21, 0], [.25, .05], [.235, .2], [.25, .38], [.25, .47], [.2, .57], [.11, .63], [0, .64]], 24), top, [0, .42, 0], { s: wide, grad: [.86, 1.07] });
  if (skirt) b.add(G.lathe([[0, .24], [.235, .24], [.3, .1], [.365, -.02], [.345, -.05], [0, -.02]], 24), low, [0, .3, 0], { s: wide, grad: [.82, 1.05] }); else b.add(G.lathe([[0, .17], [.24, .17], [.262, .08], [.235, -.03], [0, -.05]], 22), low, [0, .36, 0], { s: wide, grad: [.86, 1.05] });
  b.cyl(skin, 0, 1.02, 0, .095, .095, .12, {}, 12);
  const smart = o.uniform || (!old && h % 3 === 0);
  if (smart) b.add(G.lathe([[.1, .1], [.185, .02], [.16, 0], [.09, .06]], 18), '#fffaf0', [0, .985, 0], { s: wide }).add(G.rbox(.1, .09, .02, .01), o.uniform ? '#dfe9ee' : '#fff3d9', [-.12, .82, .222]);
  else if (old) for (let i = 0; i < 3; i++) b.ball('#fff3d9', 0, .58 + i * .13, .222 - (i === 2 ? .008 : 0), .024, {}, 1); else b.add(G.lathe([[.1, .06], [.15, .01], [.14, -.02], [.09, .02]], 18), low, [0, 1.0, 0], { s: wide });
  if (o.bag) for (const s of [-1, 1]) b.add(G.rbox(.065, .42, .03, .014), o.bag, [s * .16, .8, .215]);
  hip.add(b.mesh(MAT.body));
  let bag = null; if (o.bag) { const q = new Paint(); q.add(G.rbox(.46, .52, .22, .1), o.bag, [0, -.24, -.12], { grad: [.88, 1.06] }).add(G.rbox(.33, .2, .09, .045), '#fff3d9', [0, -.35, -.235]).add(G.torus(1, .16), o.bag, [0, .035, -.11], { s: [.07, .06, .07] }); bag = q.mesh(MAT.body); bag.position.set(0, .98, -.2); hip.add(bag); }
  let tail = null; const hd = new Paint(); // head and hair
  hd.ball(skin, 0, 0, 0, [.452, .43, .43], { grad: [.95, 1.04] }); for (const s of [-1, 1]) hd.ball(skin, s * .45, -.03, 0, [.07, .1, .07], {}, 1);
  if (tudung) hd.ball(low, 0, .035, -.075, [.52, .5, .48], { grad: [.85, 1.1] }).add(G.lathe([[.3, .3], [.44, .05], [.47, -.1], [.2, -.06]], 20), low, [0, -.42, -.03], { grad: [.85, 1.05] });
  else {
    const cap = (y, z, s) => hd.ball(hair, 0, y, z, s, { grad: [.82, 1.2] });
    cap(.07, -.08, [.49, .45, .455]);
    if (fem) { hd.ball(hair, -.2, .27, .24, [.27, .13, .19], { r: [.25, 0, .42], grad: [.92, 1.2] }).ball(hair, .15, .3, .25, [.3, .12, .18], { r: [.25, 0, -.32], grad: [.92, 1.2] });
      for (const s of [-1, 1]) hd.ball(hair, s * .42, .02, .1, [.09, .25, .14], { r: [0, 0, s * .08], grad: [.85, 1.12] });
      const k = o.style ?? (h >> 11) % 4; if (old || k === 0) hd.ball(hair, 0, .42, -.26, .2, { grad: [.85, 1.2] });
      else if (k === 1 || k === 2) { tail = new T.Group(); const q = new Paint(); if (k === 1) for (const s of [-1, 1]) q.ball(hair, s * .5, -.25, .02, [.12, .3, .13], { r: [0, 0, s * .16], grad: [.8, 1.15] }).ball(top, s * .45, .01, .02, .075, {}, 2); else q.ball(hair, 0, -.27, -.1, [.15, .37, .15], { r: [.18, 0, 0], grad: [.8, 1.15] }).ball(top, 0, .03, -.02, .085, {}, 2); tail.add(q.mesh(MAT.body)); tail.position.set(0, k === 1 ? .1 : .2, k === 1 ? -.12 : -.47); head.add(tail); }
      else hd.ball(hair, 0, -.22, -.17, [.47, .38, .3], { grad: [.8, 1.1] }); }
    else { const k = o.style ?? (h >> 11) % 3, m = k === 1 ? -1 : 1; if (!(old && k === 0)) { hd.ball(hair, m * -.25, .3, .2, [.21, .13, .21], { r: [.2, 0, m * .5], grad: [.92, 1.18] }).ball(hair, m * -.02, .36, .23, [.25, .12, .21], { r: [.2, 0, m * .12], grad: [.92, 1.2] }).ball(hair, m * .23, .31, .2, [.22, .11, .2], { r: [.2, 0, m * -.42], grad: [.92, 1.18] }); }
      for (const s of [-1, 1]) hd.ball(hair, s * .43, .07, .04, [.065, .16, .13], { grad: [.85, 1.1] }, 2);
      if (k === 2) for (const q of [-1, 0, 1]) hd.ball(hair, q * .16, .48 - Math.abs(q) * .04, -.04, [.13, .13, .19], { r: [-.35, 0, q * -.3] }, 2); }
  }
  if (old || h % 5 === 0) for (const s of [-1, 1]) hd.add(G.torus(1, .13), old ? '#8a6a4c' : '#3f5f8a', [s * .165, .035, .405], { s: [.105, .105, .05] }); if (o.g === 'om' && h % 2) hd.ball(hair, 0, -.17, .4, [.13, .035, .05], {}, 1);
  if (o.hat) hd.add(G.dome(), o.hat, [0, .16, -.03], { s: [.51, .4, .5] }).add(G.cyl(1, 1, 24), o.hat, [0, .18, .22], { s: [.44, .05, .44] });
  head.add(hd.mesh(MAT.body)); const face = new T.Mesh(faceGeo[0], faceMat); head.add(face); head.scale.setScalar(.86); head.position.y = 1.45; hip.add(head);
  const part = (x, y, draw) => { const g = new T.Group(), p = new Paint(); draw(p, Math.sign(x)); g.add(p.mesh(MAT.body)); g.position.set(x, y, 0); hip.add(g); return g; };
  const arm = (p, s) => { p.add(G.cap(.066, .22), old ? top : skin, [0, -.24, 0]).add(G.cap(.098, .13), top, [0, -.085, 0], { grad: [.9, 1.06] }).ball(skin, 0, -.41, .01, [.08, .098, .072], {}, 2).ball(skin, -s * .055, -.39, .05, [.03, .05, .032], {}, 1); };
  const leg = p => { p.add(G.cap(.088, .2), skirt ? skin : low, [0, -.14, 0], { grad: [.9, 1.04] }); if (skirt || o.uniform) p.cyl('#fffaf0', 0, -.33, 0, .092, .092, .07, {}, 12); p.ball(o.uniform ? '#f7f3ea' : '#6a4c3f', 0, -.365, .055, [.108, .078, .168], {}, 2).add(G.rbox(.2, .035, .32, .017), o.uniform ? '#e2604d' : '#f0dfc2', [0, -.425, .055]); };
  const aL = part(-.285, .965, arm), aR = part(.285, .965, arm), lL = part(-.118, .47, leg), lR = part(.118, .47, leg);
  const s = kid ? .82 : old ? .97 : 1.04; root.scale.setScalar(s * (o.scale || 1));
  const disc = new T.Mesh(discGeo, discMat); disc.position.y = .05; root.add(disc);
  const me = { root, disc, hip, head, face, aL, aR, lL, lR, seed: (h % 100) / 10, run: 0, talk: 0, wave: 0, happy: 0, blink: 2, f: 0, air: 0, glide: 0, squash: 1, look: 0 };
  // springs: each part follows the body a little late, overshoots and settles (Hz, damping)
  const spr = (hz, z) => { const q = { x: 0, v: 0 }, w = hz * 6.283; return (to, dt) => { for (let i = 0; i < 2; i++) { const d = dt / 2; q.v += ((to - q.x) * w * w - 2 * z * w * q.v) * d; q.x += q.v * d; } return q.x; }; };
  const sBag = spr(3, .4), sBagZ = spr(3, .45), sTail = spr(2.2, .35), sTailZ = spr(2.4, .35), sNod = spr(4, .6), sLean = spr(3, .7), sArm = spr(3.5, .5); let px = null, pz = 0, py = 0, pyaw = 0, pf = 0;
  const follow = dt => { const p = root.position, ry = root.rotation.y; if (px === null || dt < .001 || Math.hypot(p.x - px, p.z - pz) > 2) { px = p.x; pz = p.z; py = p.y; pyaw = ry; pf = 0; return; }
    const vx = (p.x - px) / dt, vz = (p.z - pz) / dt, f = vx * Math.sin(ry) + vz * Math.cos(ry), up = clamp((p.y - py) / dt, -12, 14), turn = clamp(Math.atan2(Math.sin(ry - pyaw), Math.cos(ry - pyaw)) / dt, -9, 9), acc = clamp((f - pf) / dt, -40, 40); px = p.x; pz = p.z; py = p.y; pyaw = ry; pf = f;
    const step = Math.abs(Math.sin(me.phase || 0)) * me.run;
    if (bag) { bag.rotation.x = clamp(sBag(acc * .006 + up * .022 + step * .1, dt), -.12, .42); bag.rotation.z = clamp(sBagZ(turn * .025, dt), -.2, .2); }
    if (tail) { tail.rotation.x = clamp(sTail(f * .055 + up * -.05 + acc * .006 + step * .12, dt), -.5, 1.1); tail.rotation.z = clamp(sTailZ(turn * -.07, dt), -.6, .6); }
    me.nod = clamp(sNod(acc * -.005 + up * -.006, dt), -.14, .14); me.lean = clamp(sLean(turn * -.022 * me.run, dt), -.16, .16); me.swing = clamp(sArm(acc * -.008, dt), -.35, .35); };
  me.nod = me.lean = me.swing = 0;
  me.update = (dt, t) => {
    follow(dt);
    const w = me.run, ph = me.phase = (me.phase || 0) + dt * (5 + w * 9), sw = Math.sin(ph) * w, br = Math.sin(t * 2 + me.seed);
    lL.rotation.x = sw * 1.1 - me.air * .5; lR.rotation.x = -sw * 1.1 + me.air * .35;
    const wv = me.wave > 0 ? Math.min(1, me.wave * 3) : 0, g = me.glide; me.wave = Math.max(0, me.wave - dt);
    aL.rotation.x = -sw * 1.2 - me.talk * (.5 + .4 * Math.sin(t * 5 + me.seed)); aL.rotation.z = -.17 - br * .03 - me.air * .9 * (1 - g);
    aR.rotation.x = lerp(sw * 1.2 - me.talk * (.35 + .45 * Math.sin(t * 4.1 + 2)), 0, Math.max(wv, g)); aR.rotation.z = lerp(.17 + br * .03 + me.air * .9, 2.75 + Math.sin(t * 13) * .3 * (1 - g), Math.max(wv, g));
    me.squash = lerp(me.squash, 1, 1 - Math.exp(-dt * 11)); const q = me.squash * (1 + br * .012 + me.talk * .018 * Math.sin(t * 9)); hip.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    hip.position.y = Math.abs(Math.sin(ph)) * w * .09 + me.happy * Math.abs(Math.sin(t * 8)) * .2; hip.rotation.x = w * .13; hip.rotation.z = Math.sin(ph) * w * .05 + me.lean; aL.rotation.x += me.swing; if (!wv && g < .1) aR.rotation.x += me.swing;
    head.rotation.z = Math.sin(t * .9 + me.seed) * .045 + me.talk * .06 * Math.sin(t * 3.3); head.rotation.x = me.nod - w * .1 + me.talk * .05 * Math.sin(t * 6.1); head.rotation.y = lerp(head.rotation.y, clamp(me.look, -.9, .9), 1 - Math.exp(-dt * 6));
    me.blink -= dt; if (me.blink < -.12) me.blink = 2 + Math.random() * 3; me.happy = Math.max(0, me.happy - dt * .4);
    const f = me.happy > 0 ? 3 : me.talk > .1 && Math.sin(t * 17 + Math.sin(t * 5) * 3) > 0 ? 2 : me.blink < 0 ? 1 : 0; if (f !== me.f) { me.f = f; face.geometry = faceGeo[f]; }
  };
  return me;
}
export function umbrella() { // 油纸伞
  const g = new T.Group(), p = new Paint(), pts = [[0, .34], [.3, .29], [.7, .14], [1.02, -.06], [.98, -.09], [0, .28]]; p.add(G.lathe(pts, 16), '#e2604d', [0, 1.05, 0], { grad: [.85, 1.12] }).add(G.torus(1, .03), '#fff3d9', [0, 1.13, 0], { s: [.74, .74, .74], r: [Math.PI / 2, 0, 0] }).cyl('#8a5f3e', 0, 0, 0, .025, .025, 1.45, {}, 6).ball('#f4bf4b', 0, 1.46, 0, .05, {}, 1); g.add(p.mesh(MAT.body)); return g;
}
