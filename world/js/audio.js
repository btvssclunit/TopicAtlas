// Original music and effects, generated live. Nothing is downloaded and nothing is recorded here.
let ac, master, music, rev, on = true, timer; const PENT = [0, 2, 4, 7, 9], f = n => 220 * 2 ** ((PENT[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
export function start() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { ac = new A(); } catch { return; } master = ac.createGain(); master.gain.value = on ? .8 : 0; const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination); music = ac.createGain(); music.gain.value = .42; music.connect(master);
  rev = ac.createConvolver(); const n = ac.sampleRate * 1.8, b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } rev.buffer = b; const rg = ac.createGain(); rg.gain.value = .3; rev.connect(rg); rg.connect(master);
  let step = 0, walk = 4, next = ac.currentTime + .3; timer = setInterval(() => { if (document.hidden) { next = Math.max(next, ac.currentTime + .3); return; }
    while (next < ac.currentTime + .5) { const bar = Math.floor(step / 8), k = step % 8; if (k === 0) { const r = [0, 3, 2, 4][bar % 4]; pluck(f(r - 5), next, .3, music, 2.6); pluck(f(r - 2), next + .06, .16, music, 2.2); }
      if ((k % 2 === 0 && Math.random() < .7) || Math.random() < .2) { walk = Math.max(1, Math.min(11, walk + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); pluck(f(walk), next, .24, music, 1.7); if (Math.random() < .14) pluck(f(walk + 1), next + .09, .15, music, 1.3); } next += .34; step++; } }, 120);
}
function pluck(freq, at, vol, out = master, len = 1.4) { // string pluck with a small bend, a little like a guzheng
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.setValueAtTime(freq * 1.012, at); o.frequency.exponentialRampToValueAtTime(freq, at + .07); o2.frequency.value = freq * 2.003; const g2 = ac.createGain(); g2.gain.setValueAtTime(.16, at); g2.gain.exponentialRampToValueAtTime(.001, at + .3);
  l.type = 'lowpass'; l.frequency.setValueAtTime(freq * 9, at); l.frequency.exponentialRampToValueAtTime(freq * 2, at + len * .5); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(l); o2.connect(g2); g2.connect(l); l.connect(g); g.connect(out); if (rev) g.connect(rev); o.start(at); o2.start(at); o.stop(at + len + .05); o2.stop(at + len + .05);
}
const noise = (at, len, freq, vol) => { const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = freq; g.gain.value = vol; s.connect(q); q.connect(g); g.connect(master); s.start(at); };
export const sfx = {
  step: () => noise(ac.currentTime, .06, 500 + Math.random() * 300, .16), jump: () => { pluck(f(8), ac.currentTime, .12, master, .3); }, land: () => noise(ac.currentTime, .12, 260, .35), splash: () => noise(ac.currentTime, .5, 1100, .5),
  drum: () => { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(58, t + .22); g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g); g.connect(master); o.start(t); o.stop(t + .55); noise(t, .08, 900, .3); },
  blip: p => { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(p * (.94 + Math.random() * .16), t); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.07, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .07); o.connect(g); g.connect(master); o.start(t); o.stop(t + .08); },
  tap: () => pluck(f(9), ac.currentTime, .12, master, .4), get: () => [7, 9, 12].forEach((n, i) => pluck(f(n), ac.currentTime + i * .07, .22)), no: () => pluck(f(2), ac.currentTime, .16, master, .4), bloom: () => [5, 7, 8, 10, 12, 14, 15].forEach((n, i) => pluck(f(n), ac.currentTime + i * .1, .24, master, 2.4))
};
for (const k in sfx) { const q = sfx[k]; sfx[k] = (...a) => { if (ac && ac.state === 'running' && on) try { q(...a); } catch { } }; }
export const muted = () => !on;
export function toggle() { on = !on; if (master) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; }
// optional read-aloud with a Mandarin voice that is already on the device
const voice = () => { const v = (window.speechSynthesis?.getVoices() || []).filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|espeak/i.test(v.lang + v.name)); return v.find(x => /SG|CN/i.test(x.lang)) || v[0]; };
export const canSpeak = () => !!voice(); window.speechSynthesis?.getVoices();
// the first request for voices is often empty, so give the device a moment
export const voicesReady = () => canSpeak() || !window.speechSynthesis ? Promise.resolve(canSpeak()) : new Promise(ok => { const t0 = Date.now(), t = setInterval(() => { if (canSpeak() || Date.now() - t0 > 1500) { clearInterval(t); ok(canSpeak()); } }, 100); });
// g: m man, f woman, om older man, of older woman, c child. A recorded clip wins if the game has one; otherwise the closest voice on this device.
const MAN = /reed|rocko|eddy|grandpa|li-?mu|binbin|han\b|yun(xi|yang|jian|feng|hao|ye|ze|jie|xia)|kangkang|zhiwei|male(?!.*fe)/i, WOMAN = /tingting|ting-ting|meijia|mei-jia|yu-?shu|lili|flo|shelley|sandy|grandma|xiao|huihui|yaoyao|hanhan|google/i;
function pick(g) { const L = (window.speechSynthesis?.getVoices() || []).filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|espeak/i.test(v.lang + v.name)), man = g === 'm' || g === 'om';
  const mark = v => (/natural|neural|premium|enhanced|online/i.test(v.name) ? 6 : 0) + (/SG|CN|Hans/i.test(v.lang) ? 2 : 0) + ((man ? MAN : WOMAN).test(v.name) ? 20 : 0) + (g === 'om' && /grandpa/i.test(v.name) ? 4 : 0) + (g === 'of' && /grandma/i.test(v.name) ? 1 : 0) + (g === 'm' && /reed|yunxi/i.test(v.name) ? 2 : 0) + (!man && /tingting|ting-ting|xiaoxiao/i.test(v.name) ? 3 : 0);
  const v = L.sort((a, b) => mark(b) - mark(a))[0]; return v && { v, match: (man ? MAN : WOMAN).test(v.name) }; }
let sayT, clip, clips = {}; export const setClips = c => { clips = c || {}; };
export function say(t, g = 'f', key) { hush(); if (key && clips[key]) { clip = new Audio('audio/' + clips[key]); clip.play().catch(() => device(t, g)); return; } device(t, g); }
function device(t, g) { const p = pick(g); if (!p) return; sayT = setTimeout(() => { const u = new SpeechSynthesisUtterance(t); u.voice = p.v; u.lang = p.v.lang; u.rate = { om: .84, of: .84, c: 1 }[g] || .92;
  u.pitch = p.match ? { om: .9, of: .92, c: 1.3 }[g] || 1 : { m: .62, om: .5 }[g] || 1; speechSynthesis.speak(u); }, 60); } // no man's voice on this device: speak lower
export const hush = () => { clearTimeout(sayT); if (clip) { clip.pause(); clip = null; } window.speechSynthesis?.cancel(); };
