// Original music and effects, generated live. Nothing is downloaded and nothing is recorded here.
import { initMusic } from './music.js?v=12270118';
let ac, master, music, rev, on = true, score; export const tune = (dt, s) => score?.update(dt, s), tuneInfo = () => score?.info; const PENT = [0, 2, 4, 7, 9], f = n => 220 * 2 ** ((PENT[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
export function start() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { ac = new A(); } catch { return; } master = ac.createGain(); master.gain.value = on ? .8 : 0; const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination); music = ac.createGain(); music.gain.value = .42; music.connect(master);
  rev = ac.createConvolver(); const n = ac.sampleRate * 1.8, b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } rev.buffer = b; const rg = ac.createGain(); rg.gain.value = .3; rev.connect(rg); rg.connect(master);
  score = initMusic(ac, master); score.setVolume(on && music1 ? 1 : 0); forMic(false);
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
export function toggle() { on = !on; if (!on) hush(); score?.setVolume(on && music1 ? 1 : 0); if (master) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; }
// optional read-aloud with a Mandarin voice that is already on the device
const voice = () => { const v = (window.speechSynthesis?.getVoices() || []).filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|espeak/i.test(v.lang + v.name)); return v.find(x => /SG|CN/i.test(x.lang)) || v[0]; };
const heShe = g => g !== 'm' && g !== 'om' || !!pick(g)?.match; // a man is never read out in a woman's voice
export const canSpeak = g => !!voice() && (!g || heShe(g)); window.speechSynthesis?.getVoices();
// the first request for voices is often empty, so give the device a moment
export const voicesReady = () => canSpeak() || !window.speechSynthesis ? Promise.resolve(canSpeak()) : new Promise(ok => { const t0 = Date.now(), t = setInterval(() => { if (canSpeak() || Date.now() - t0 > 1500) { clearInterval(t); ok(canSpeak()); } }, 100); });
// g: m man, f woman, om older man, of older woman, c child. A recorded clip wins if the game has one; otherwise the closest voice on this device.
const MAN = /reed|rocko|eddy|grandpa|li-?mu|binbin|han\b|yun(xi|yang|jian|feng|hao|ye|ze|jie|xia)|kangkang|zhiwei|male(?!.*fe)/i, WOMAN = /tingting|ting-ting|meijia|mei-jia|yu-?shu|lili|flo|shelley|sandy|grandma|xiao|huihui|yaoyao|hanhan|google/i;
function pick(g) { const L = (window.speechSynthesis?.getVoices() || []).filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|espeak/i.test(v.lang + v.name)), man = g === 'm' || g === 'om';
  const mark = v => (/natural|neural|premium|enhanced|online/i.test(v.name) ? 6 : 0) + (/SG|CN|Hans/i.test(v.lang) ? 2 : 0) + ((man ? MAN : WOMAN).test(v.name) ? 20 : 0) + (g === 'om' && /grandpa/i.test(v.name) ? 4 : 0) + (g === 'of' && /grandma/i.test(v.name) ? 1 : 0) + (g === 'm' && /reed|yunxi/i.test(v.name) ? 2 : 0) + (!man && /tingting|ting-ting|xiaoxiao/i.test(v.name) ? 3 : 0);
  const v = L.sort((a, b) => mark(b) - mark(a))[0]; return v && { v, match: (man ? MAN : WOMAN).test(v.name) }; }
let rate = 1; export const setRate = v => { rate = v; };
let sayT, clip, clips = {}; export const setClips = c => { clips = c || {}; };
const store = new Map(); let turn = 0, music1 = true, voice1 = true; export const musicOn = () => music1, voiceOn = () => voice1, hasClip = k => !!clips[k];
export function setMusic(v) { music1 = v; score?.setVolume(on && music1 ? 1 : 0); } export function setVoice(v) { voice1 = v; if (!v) hush(); }
// iPhones silence web sound when the ring switch is off; this asks for normal playback, and hands the microphone back while recording
export const forMic = v => { try { if (navigator.audioSession) navigator.audioSession.type = v ? 'play-and-record' : 'playback'; } catch { } };
let offNote; export const whenOff = f => { offNote = f; };
export async function say(t, g = 'f', key, auto) { hush(); if (!on || !voice1) { if (!auto) offNote?.(); return; } const file = key && clips[key], me = ++turn; if (!file || !ac) return device(t, g);
  try { if (!store.has(file)) { const r = await fetch('audio/' + file); if (!r.ok) throw Error(file); const raw = await r.arrayBuffer(), b = await new Promise((ok, no) => ac.decodeAudioData(raw, ok, no)); store.set(file, b); if (store.size > 24) store.delete(store.keys().next().value); }
    if (me !== turn) return; if (rate !== 1) { const a = new Audio('audio/' + file); a.preservesPitch = a.webkitPreservesPitch = true; a.playbackRate = rate; clip = a; a.onended = () => { if (me === turn) clip = null; }; return a.play().catch(() => me === turn && device(t, g)); } const s = ac.createBufferSource(); s.buffer = store.get(file); const v = ac.createGain(); v.gain.value = 1.5; s.connect(v); v.connect(master); s.start(); clip = { pause: () => { try { s.stop(); } catch { } } }; s.onended = () => { if (me === turn) clip = null; }; } catch { if (me === turn) device(t, g); } }
function device(t, g) { const p = pick(g); if (!p || !heShe(g)) return; t = t.replace(/云帆/g, '匀帆'); /* some devices read 云 with the wrong tone; 匀 is always yún */ sayT = setTimeout(() => { const u = new SpeechSynthesisUtterance(t); u.voice = p.v; u.lang = p.v.lang; u.rate = ({ om: .84, of: .84, c: 1 }[g] || .92) * rate;
  u.pitch = p.match ? { om: .9, of: .92, c: 1.3 }[g] || 1 : { m: .62, om: .5 }[g] || 1; speechSynthesis.speak(u); }, 60); } // no man's voice on this device: speak lower
// says a line, then calls f when it is over (or at once when there is no sound); never waits longer than the line could take
let thenT; export function sayThen(t, g, key, f) { clearInterval(thenT); if (!on || !voice1 || !canSpeak(g) && !clips[key]) return void setTimeout(f, 250); say(t, g, key, 1); const t0 = Date.now(), most = 1600 + t.length * 330, me = turn; let heard = 0; thenT = setInterval(() => { const d = Date.now() - t0; let busy = clip || window.speechSynthesis?.speaking || window.speechSynthesis?.pending; if (turn !== me && !clip) return clearInterval(thenT); if (busy) heard = 1; if (d > most || d > (heard ? 350 : 1700) && !busy) { clearInterval(thenT); f(); } }, 120); }
export const hush = () => { turn++; clearTimeout(sayT); if (clip) { clip.pause(); clip = null; } window.speechSynthesis?.cancel(); };
