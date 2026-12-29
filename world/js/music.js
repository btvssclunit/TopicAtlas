// Original score for 彩墨世界. Every theme, chord and sound below was written for this game and is generated live:
// no recordings, no downloads, no licences. Melodies are in numbered notation (简谱): 1 to 7, ' = octave up, , = octave down, 0 = rest, /n = beats.
// Shared leitmotif ("horizon"): 2 5 6 3' | 2' 1' 6 5. It opens the second part of every region in that region's own rhythm.
const DEG = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 }, PEN = [0, 2, 4, 7, 9];
const Q = { add9: [0, 4, 7, 14], maj9: [0, 4, 7, 11, 14], 69: [0, 4, 7, 9, 14], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], 7: [0, 4, 7, 10], '9sus': [0, 5, 7, 10, 14], maj7: [0, 4, 7, 11] };
const hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), num = (v, d = 0) => Number.isFinite(v) ? v : d;

// chords: semitones above the key : quality / bass degree in semitones
export const THEMES = {
  geren: { name: '个人', key: 65, bpm: 80, beats: 4, swing: 0, gain: 1, leads: ['box', 'pluck', 'flute'], dark: ['box', 'flute'], groove: 0, // gentle, curious
    A: ['0:maj9 9:m9 5:maj9 7:9sus 0:add9/4 9:m7 2:m9 7:9sus', "0/1 3/.5 5/.5 6/1 5/1 | 3/1.5 2/.5 1/2 | 0/1 1/.5 2/.5 3/1 6/1 | 5/3 0/1 | 0/1 3/.5 5/.5 2'/1 1'/1 | 6/1.5 5/.5 3/2 | 2/.5 3/.5 5/1 3/.5 2/1.5 | 2/2 0/2"],
    B: ['2:m9 5:maj9 9:m7 7:9sus 2:m9 9:m9 5:maj9 0:add9', "2/.5 5/.5 6/1 3'/2 | 2'/1 1'/.5 6/.5 5/2 | 6/.5 5/.5 3/1 5/2 | 3/.5 2/.5 1/1 2/2 | 2/.5 5/.5 6/1 3'/2 | 5'/1 3'/.5 2'/.5 1'/2 | 6/1 1'/.5 2'/.5 1'/1 6/1 | 1'/3 0/1"] },
  jiating: { name: '家庭', key: 62, bpm: 74, beats: 3, swing: 0, gain: 1, leads: ['erhu', 'box', 'flute'], dark: ['box', 'erhu'], groove: 0, // lullaby in three
    A: ['0:add9 4:m7 5:maj9 0:add9/4 2:m9 9:m7 5:maj9 7:9sus', "3/1.5 5/.5 3/1 | 2/2 1/.5 2/.5 | 3/1 6,/2 | 1/2 2/1 | 3/1.5 5/.5 6/1 | 5/2 3/1 | 1/1 2/1 3/1 | 2/2 0/1"],
    B: ['2:m9 5:maj9 9:m7 4:m7 5:maj9 7:9sus 2:m9 0:add9', "2/.5 5/.5 6/2 | 3'/2 2'/1 | 1'/1 6/2 | 5/2 0/1 | 6/1 5/1 3/1 | 5/1 2/2 | 3/1 2/1 6,/1 | 1/2 0/1"] },
  xiaoyuan: { name: '校园', key: 67, bpm: 116, beats: 4, swing: .05, gain: 1, leads: ['flute', 'marimba', 'pluck'], dark: ['marimba', 'flute'], groove: 1, // bright, bouncy
    A: ['0:69 5:maj9 0:69 7:9sus 9:m7 5:add9 2:m7 7:7', "5/.5 3/.5 5/.5 6/1 5/.5 3/1 | 6/.5 1'/.5 6/1 5/1.5 0/.5 | 5/.5 3/.5 5/.5 6/1 1'/.5 2'/1 | 2'/1 1'/.5 2'/1.5 0/1 | 3'/.5 2'/.5 1'/.5 6/1 1'/.5 6/1 | 5/.5 6/.5 5/.5 3/1 5/.5 6/1 | 2/.5 3/.5 5/.5 3/1 2/.5 1/1 | 2/1 5/.5 2/1.5 0/1"],
    B: ['2:m9 5:maj9 2:m9 7:9sus 9:m7 2:m7 5:add9 0:69', "2/.5 5/.5 6/.5 3'/1.5 2'/1 | 1'/.5 6/.5 5/1 0/2 | 2/.5 5/.5 6/.5 5'/1.5 3'/1 | 2'/.5 3'/.5 2'/1 0/2 | 3'/.5 3'/.5 2'/.5 1'/1 6/.5 1'/1 | 2'/.5 2'/.5 1'/.5 6/1 5/.5 6/1 | 1'/.5 6/.5 5/.5 6/.5 1'/1 2'/1 | 1'/2 0/2"] },
  shequ: { name: '社区', key: 60, bpm: 92, beats: 4, swing: .13, gain: 1, leads: ['erhu', 'keys', 'pluck'], dark: ['keys', 'erhu'], groove: 1, // kopitiam afternoon
    A: ['2:m9 7:7 0:69 9:m7 5:maj9 4:m7 2:m9 7:9sus', "0/.5 6/.5 1'/.5 6/.5 5/1 3/1 | 2/.5 3/.5 5/1 0/.5 2/.5 3/1 | 5/1.5 3/.5 2/.5 1/1.5 | 0/2 5/.5 6/.5 1'/1 | 2'/.5 1'/.5 6/1 1'/.5 6/.5 5/1 | 3/1.5 5/.5 3/1 0/1 | 2/.5 3/.5 5/.5 6/.5 1'/.5 6/.5 5/1 | 2/2.5 0/1.5"],
    B: ['2:m9 7:7 4:m7 9:m7 2:m9 5:maj9 7:9sus 0:69', "0/.5 2/.5 5/.5 6/.5 3'/2 | 2'/.5 1'/.5 6/.5 5/1.5 0/1 | 0/.5 3/.5 5/.5 6/.5 2'/2 | 1'/.5 6/.5 5/.5 3/1.5 0/1 | 0/.5 2/.5 5/.5 6/.5 3'/1 5'/1 | 3'/.5 2'/.5 1'/1 2'/.5 6/.5 1'/1 | 5/.5 6/.5 1'/.5 2'/.5 1'/.5 6/.5 5/1 | 1'/2.5 0/1.5"] },
  guojia: { name: '国家', key: 62, bpm: 76, beats: 4, swing: 0, gain: 1, leads: ['flute', 'erhu', 'pluck'], dark: ['flute', 'box'], groove: 0, // broad, proud
    A: ['0:add9 7:9sus 9:m7 5:add9 0:add9/4 5:maj9 2:m7 7:9sus', "5,/1 1/1.5 2/.5 3/1 | 2/3 5,/1 | 1/1 3/1.5 5/.5 6/1 | 5/3 0/1 | 5/1 1'/1.5 6/.5 5/1 | 6/2 5/1 3/1 | 2/1 3/1 5/1 6/1 | 2/3 0/1"],
    B: ['2:m9 5:maj9 9:m7 0:add9/4 2:m9 0:add9 7:9sus 0:add9', "2/1 5/1 6/2 | 3'/3 2'/1 | 1'/2 6/2 | 5/3 0/1 | 2/1 5/1 6/1 1'/1 | 5'/2 3'/2 | 2'/2 1'/1 6/1 | 1'/3 0/1"] },
  shijie: { name: '世界', key: 64, bpm: 104, beats: 4, swing: 0, gain: 1, leads: ['flute', 'erhu', 'pluck'], dark: ['flute', 'box'], groove: 0, trips: [0, 3, -2, 5, 1, -4], // each round lands in a new key
    A: ['0:add9 2:add9/0 9:m9 5:maj9 8:maj9 10:add9 0:maj9 7:9sus', "1'/3 5/1 | 2'/2 1'/1 6/1 | 3'/3 2'/.5 1'/.5 | 6/3 0/1 | 5/1 1'/1 2'/2 | 2'/2 1'/2 | 3'/3 5'/1 | 2'/3 0/1"],
    B: ['2:m9 0:maj9/4 2:m9 5:maj9 9:m9 4:m7 8:maj9 0:add9', "2/.5 5/.5 6/1 3'/2 | 2'/1 1'/.5 6/.5 5/2 | 2/.5 5/.5 6/1 5'/2 | 3'/1 2'/.5 1'/.5 2'/2 | 6/1 1'/1 3'/2 | 2'/1.5 1'/.5 5/2 | 5/1 1'/1 2'/2 | 1'/3 0/1"] }
};
export const parseTune = s => { let b = 0; const out = []; for (const w of s.split(/[\s|]+/)) { const m = /^([0-7])([',]*)\/([\d.]+)$/.exec(w); if (!m) throw Error('tune: ' + w); const d = +m[3]; if (m[1] !== '0') out.push({ b, d, n: DEG[m[1]] + 12 * ((m[2].match(/'/g) || []).length - (m[2].match(/,/g) || []).length) }); b += d; } return { notes: out, beats: b }; };
export const parseChords = s => s.split(' ').map(c => { const [a, bs] = c.split('/'), [r, q] = a.split(':'); return { r: +r, q: Q[q], bass: bs == null ? +r : +bs }; });
for (const k in THEMES) for (const p of 'AB') { const t = THEMES[k]; t[p] = { ch: parseChords(t[p][0]), tune: parseTune(t[p][1]) }; }

// loudness trim per region, set from measured renders (see docs/music_integration.md)
const TRIM = { geren: 1.1, jiating: 1, xiaoyuan: 1, shequ: 1, guojia: 1.05, shijie: .95 };
const LEAD = { keys: .6 }; // when this family carries the tune
// where each family sits: volume, left/right, how much goes to the reverb
const DESK = { pluck: [.66, -.28, .3], box: [.36, .34, .5], marimba: [.66, .22, .2], keys: [.56, -.16, .22], flute: [.15, .1, .5], erhu: [.15, -.1, .45], pad: [.26, 0, .3], bass: [.42, 0, .04], drum: [.5, .06, .16] };
// beds of air, water, people, insects for each region at full strength
const BED = { geren: [.7, .2, 0, 1], jiating: [.45, .15, .03, .8], xiaoyuan: [.45, .1, .22, .5], shequ: [.3, .12, .8, .35], guojia: [.5, .35, .16, .5], shijie: [.9, .3, .04, .6] };
const BIRDS = { geren: 1, jiating: .7, xiaoyuan: .6, shequ: .35, guojia: .5, shijie: .8 };
const PLACE = { s1u6: { people: 1 }, s3u3: { people: 1 }, s2u2: { birds: 1.3 }, s2u5: { water: .5 }, s1u3: { water: .5 }, s4G13: { water: .6 }, s2u3: { air: 1, birds: 1.4 }, s4G33: { birds: 1.2 }, s3u2: { water: .4 } };

// how much water is near a point: pass the world's own ground height function
export const senseWater = (groundAt, x, z) => { let w = 0; for (const [r, k] of [[2, .3], [6, .4], [11, .3]]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + r; if (groundAt(x + Math.cos(a) * r, z + Math.sin(a) * r) < 0) w += k / 4; } return clamp(w); };

export function initMusic(ac, out, opt = {}) {
  const rng = opt.rng || Math.random, LIVE = !opt.manual, LOOK = .5, pick = a => a[Math.floor(rng() * a.length) % a.length], vary = (v, k = .12) => v * (1 + (rng() * 2 - 1) * k);
  const SR = ac.sampleRate, node = (g, to) => { const n = ac.createGain(); n.gain.value = g; if (to) n.connect(to); return n; };
  const st = { region: null, night: 0, mode: 'play', moving: 0, done: 0, place: null, quiet: false, water: null };
  const stat = { voices: 0, peak: 0, made: 0, dropped: 0, bars: 0, log: opt.log ? [] : null };

  /* ---------- desk ---------- */
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .22; const last = node(.68, out); lim.connect(last);
  const vol = node(0, lim), dipM = node(1, vol), dipA = node(1, vol), amb = node(.8, dipA);
  const rev = ac.createConvolver(), revOut = node(.5, dipM), revLow = ac.createBiquadFilter(); revLow.type = 'lowpass'; revLow.frequency.value = 5200; rev.normalize = true;
  { const n = Math.floor(SR * 2.3), b = ac.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (1 - .8 * t); d[i] = lp * (1 - t) ** 2.6 * Math.min(1, i / 600); } } rev.buffer = b; } revLow.connect(rev); rev.connect(revOut);
  // two decks, so that one region can fade while the next begins
  const decks = [0, 1].map(() => { const dry = node(0, dipM), wet = node(0, revLow), strip = {}; return { dry, wet, in(k) { if (!strip[k]) { const [g, p, s] = DESK[k], a = node(opt.solo && !opt.solo.includes(k) ? 0 : g); let o = a; if (ac.createStereoPanner && p) { o = ac.createStereoPanner(); o.pan.value = p; a.connect(o); } o.connect(dry); a.connect(node(s, wet)); strip[k] = a; } return strip[k]; }, level(v, t, k) { for (const g of [dry.gain, wet.gain]) g.setTargetAtTime(v, t, k); } }; }); let deck = 0;

  /* ---------- sounds are worked out once, then replayed: very light on the processor ---------- */
  const bank = new Map(), seeded = s => () => { s = (s * 16807) % 2147483647; return s / 1073741824 - 1; };
  const make = (len, fill, sr = SR, ch = 1) => { let b; try { b = ac.createBuffer(ch, Math.floor(len * sr), sr); } catch { sr = SR; b = ac.createBuffer(ch, Math.floor(len * sr), sr); } for (let c = 0; c < ch; c++) fill(b.getChannelData(c), sr, c); return b; };
  const level = (d, p, tail = 0) => { let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); const n = d.length; for (let i = 0; i < n; i++) d[i] *= p / m * (tail && i > n - tail ? (n - i) / tail : 1); };
  const bells = (parts, len) => f => make(len, (d, sr) => { for (const [r, a, q] of parts) { if (f * r > sr * .42) continue; const w = 2 * Math.PI * f * r / sr, k = Math.exp(-1 / (q * sr)); let e = a; for (let i = 0; i < d.length; i++) { d[i] += Math.sin(w * i) * e; e *= k; } } for (let i = 0, n = sr * .002; i < n; i++) d[i] *= i / n; level(d, .8, sr * .08); });
  const MAKE = {
    pluck: f => make(2.6, (d, sr) => { // plucked string: a burst of noise going round a loop, struck near one end
      const D = sr / f - .5, N = Math.ceil(D) + 2, r = seeded(7 + Math.round(f)), ex = new Float32Array(N); let lp = 0; for (let i = 0; i < D; i++) { lp += (r() - lp) * .55; ex[i] = lp; } const h = Math.floor(D * .17), loss = .001 ** (1 / (f * clamp(4.6 - f / 330, 1.1, 4))), y = (i) => i < 0 ? 0 : d[i];
      for (let i = 0; i < d.length; i++) { const x = i < N ? ex[i] - (i >= h ? ex[i - h] : 0) : 0, p = i - D, j = Math.floor(p), u = p - j, a = y(j) * (1 - u) + y(j + 1) * u, b = y(j - 1) * (1 - u) + y(j) * u; d[i] = x + loss * (a * .5 + b * .5); } level(d, .8, sr * .3); }),
    box: bells([[1, 1, .9], [2.003, .22, .5], [5.42, .16, .12], [8.9, .05, .04]], 2.4), marimba: bells([[1, 1, .28], [3.93, .28, .07], [9.6, .1, .02]], 1.2),
    keys: f => make(2.4, (d, sr) => { const w = 2 * Math.PI * f / sr; for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = Math.sin(w * i + (1.1 * Math.exp(-t * 3.2) + .12) * Math.sin(w * i)) * Math.exp(-t * 1.5) + .09 * Math.sin(w * i * 7) * Math.exp(-t * 14); if (t < .004) d[i] *= t / .004; } level(d, .8, sr * .2); }),
    bass: bells([[1, 1, .7], [2, .5, .34], [3, .22, .18], [4, .1, .1]], 1.7),
    pad: f => make(4, (d, sr, c) => { // slowly shimmering chord bed: whole cycles only, so it loops without a seam
      const r = seeded(31 + c * 977 + Math.round(f)); for (let h = 1; h < 9; h++) for (const s of h < 5 ? [-1.5, 0, 1.25] : [0, .75]) { const fr = Math.round((f * h + s * Math.sqrt(h)) * 4) / 4; if (fr > sr * .4) continue; const a = (s ? .6 : 1) / h ** 1.75, w = 2 * Math.PI * fr / sr, k = 2 * Math.cos(w), ph = r() * Math.PI; let y1 = Math.sin(ph - w) * a, y2 = Math.sin(ph - 2 * w) * a; for (let i = 0; i < d.length; i++) { const y = k * y1 - y2; y2 = y1; y1 = y; d[i] += y; } } level(d, .8); }, 22050, 2)
  };
  const hit = (len, fn) => make(len, (d, sr) => { const r = seeded(99); let lp = 0, l2 = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = r(); lp += (n - lp) * .3; l2 += (n - l2) * .06; d[i] = fn(t, n, lp, l2) * Math.min(1, t / .001); } level(d, .8, sr * .02); });
  const sweep = (t, a, b, k) => Math.sin(2 * Math.PI * (b * t + (a - b) / k * (1 - Math.exp(-k * t))));
  const DRUM = { kick: () => hit(.4, t => sweep(t, 120, 50, 30) * Math.exp(-t * 11)), shaker: () => hit(.12, (t, n, l) => (n - l) * Math.exp(-((t - .02) ** 2) * 1400)), wood: () => hit(.16, t => (Math.sin(2 * Math.PI * 760 * t) + .5 * Math.sin(2 * Math.PI * 1180 * t)) * Math.exp(-t * 42)), rim: () => hit(.09, (t, n, l) => (Math.sin(2 * Math.PI * 1650 * t) * .7 + (n - l) * .4) * Math.exp(-t * 70)), brush: () => hit(.3, (t, n, l) => (n - l * .6) * Math.exp(-t * 15) * Math.min(1, t / .012)), drum: () => hit(1.1, (t, n, l, m) => sweep(t, 118, 72, 18) * Math.exp(-t * 4.6) + m * 2 * Math.exp(-t * 30)), swell: () => hit(2.4, (t, n, l) => (n - l) * (t < 1.9 ? (t / 1.9) ** 3 : Math.exp(-(t - 1.9) * 7))) };
  const sample = (k, m) => { const b = DRUM[k] ? 0 : k === 'pad' ? Math.round(m / 9) * 9 : Math.round(m / 4) * 4, id = k + b; if (!bank.has(id)) bank.set(id, DRUM[k] ? DRUM[k]() : MAKE[k](k === 'pad' ? Math.round(hz(b) * 4) / 4 : hz(b))); return [bank.get(id), DRUM[k] ? 1 : 2 ** ((m - b) / 12)]; };
  const noiseBuf = make(6, (d, sr) => { const r = seeded(5); let a = 0, b = 0, c = 0; const X = Math.floor(sr * .5), n = d.length, t = new Float32Array(n + X); for (let i = 0; i < n + X; i++) { const w = r(); a = .997 * a + w * .03; b = .96 * b + w * .1; c = .6 * c + w * .25; t[i] = a + b + c; } for (let i = 0; i < n; i++) d[i] = i < X ? t[i] * Math.sqrt(i / X) + t[n + i] * Math.sqrt(1 - i / X) : t[i]; level(d, .8); }, 22050);

  /* ---------- voices ---------- */
  const live = new Set(); const done = (s, nodes) => { live.add(s); stat.voices = live.size; stat.peak = Math.max(stat.peak, live.size); stat.made++; s.onended = () => { live.delete(s); stat.voices = live.size; nodes.forEach(n => n.disconnect()); }; };
  function strike(k, m, t, v, len = 0, bend = 0, D = decks[deck]) { // plucked and struck sounds
    if (live.size > 40) { stat.dropped++; return; } const [b, rate] = sample(k, m), s = ac.createBufferSource(), g = node(v); s.buffer = b; s.playbackRate.setValueAtTime(rate * 2 ** (bend / 12), t); if (bend) s.playbackRate.exponentialRampToValueAtTime(rate, t + .09);
    s.connect(g); g.connect(D.in(DRUM[k] ? 'drum' : k)); s.start(t); if (len && len < b.duration / rate) { g.gain.setValueAtTime(v, t + len); g.gain.setTargetAtTime(0, t + len, .09); s.stop(t + len + .6); } done(s, [s, g]); stat.log?.push([+t.toFixed(3), k, m, +v.toFixed(3)]);
  }
  function pad(m, t, len, v, D = decks[deck]) { const [b, rate] = sample('pad', m), s = ac.createBufferSource(), g = node(0); s.buffer = b; s.loop = true; s.playbackRate.value = rate; const a = Math.min(.9, len * .4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + len - .1); g.gain.linearRampToValueAtTime(0, t + len + .9); s.connect(g); g.connect(D.in('pad')); s.start(t, rng() * 3); s.stop(t + len + 1); done(s, [s, g]); stat.log?.push([+t.toFixed(3), 'pad', m, +v.toFixed(3)]); }
  // one breath or one bow for a whole phrase: the pitch slides and the loudness swells inside a single voice
  function sing(k, notes, v, D = decks[deck]) { // notes: [{t, d, m}] without gaps
    const fl = k === 'flute', t0 = notes[0].t, end = notes.at(-1).t + notes.at(-1).d, o = ac.createOscillator(), g = node(0), nodes = [o, g], srcs = [o]; o.type = fl ? 'sine' : 'sawtooth'; const vib = ac.createOscillator(), vd = node(0); vib.frequency.value = fl ? 4.8 : 5.6; vib.connect(vd); vd.connect(o.detune); nodes.push(vib, vd); srcs.push(vib);
    if (fl) { const o2 = ac.createOscillator(), g2 = node(.13, g); o2.type = 'triangle'; vd.connect(o2.detune); o2.connect(g2); o.connect(g); nodes.push(o2, g2); srcs.push(o2); const br = ac.createBufferSource(), bp = ac.createBiquadFilter(), bg = node(.55, g); br.buffer = noiseBuf; br.loop = true; bp.type = 'bandpass'; bp.Q.value = 5; br.connect(bp); bp.connect(bg); nodes.push(br, bp, bg); srcs.push(br); sing.tune = [[o.frequency, 1], [o2.frequency, 2], [bp.frequency, 2]]; }
    else { const lp = ac.createBiquadFilter(), body = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = .5; body.type = 'peaking'; body.frequency.value = 980; body.Q.value = 1.3; body.gain.value = 7; o.connect(body); body.connect(lp); lp.connect(g); nodes.push(lp, body); sing.tune = [[o.frequency, 1]]; }
    const slide = fl ? .045 : .085; let prev = null; vd.gain.setValueAtTime(0, t0); g.gain.setValueAtTime(0, t0);
    for (const n of notes) { const f = hz(n.m), from = prev == null ? f * 2 ** (-(fl ? .35 : .6) / 12) : prev; for (const [p, r] of sing.tune) { p.setValueAtTime(from * r, n.t); p.exponentialRampToValueAtTime(f * r, n.t + Math.min(slide, n.d * .4)); }
      const top = v * (n.v || 1), a = Math.min(fl ? .07 : .12, n.d * .35); if (prev != null) g.gain.linearRampToValueAtTime(top * .55, n.t + .012); g.gain.linearRampToValueAtTime(top, n.t + a); g.gain.linearRampToValueAtTime(top * (n.d > .9 ? .86 : .8), n.t + n.d - .02);
      vd.gain.linearRampToValueAtTime(0, n.t + Math.min(.12, n.d * .4)); vd.gain.linearRampToValueAtTime(n.d > .7 ? (fl ? 16 : 24) : 5, n.t + n.d - .02); prev = f; stat.log?.push([+n.t.toFixed(3), k, n.m, +top.toFixed(3), +n.d.toFixed(2)]); }
    g.gain.linearRampToValueAtTime(0, end + (fl ? .12 : .2)); g.connect(D.in(k)); srcs.forEach(s => { s.start(t0); s.stop(end + .3); }); done(o, nodes);
  }

  /* ---------- the band ---------- */
  let queue = [], cur = null, plan = [], bar = 0, nextBar = 0, resting = true, rounds = {}, energy = {}, voicing = [60, 64, 67, 71], improv = 3, wantT = 0, want = null, over = false;
  const at = (t, f) => queue.push([t, f]);
  const voice = (c, key, lo = 53) => { // nearest inversion, so inner parts move by small steps
    const pcs = c.q.map(i => (key + c.r + i) % 12), mid = lo + 9, res = []; for (const p of pcs.slice(0, 5)) { let best = null; for (let m = lo; m < lo + 21; m++) if (m % 12 === p) { const s = Math.min(...voicing.map(v => Math.abs(v - m))) + Math.abs(m - mid) * .18 + (res.some(q => Math.abs(q - m) < 2) ? 6 : 0); if (!best || s < best[1]) best = [m, s]; } if (!res.includes(best[0])) res.push(best[0]); } return voicing = res.sort((a, b) => a - b); };
  const lvl = () => 1 + Math.min(1.5, (energy[cur] || 0) / 40) + Math.min(1.5, num(st.done) * .75) - st.night * .7;
  function newRound() { // choose the shape of this round: never the same twice
    const T = THEMES[cur], n = rounds[cur] = (rounds[cur] ?? -1) + 1, L = lvl(), dark = st.night > .5, set = dark ? T.dark : T.leads, l1 = set[(n + (n / 3 | 0)) % set.length], l2 = pick(set.filter(x => x !== l1)), key = T.key + (T.trips ? T.trips[n % T.trips.length] : 0), form = n === 0 ? ['call', 'B', 'A'] : pick(dark ? [['call', 'A'], ['in', 'B'], ['in', 'A', 'mid', 'B']] : [['in', 'A', 'B'], ['in', 'A', 'mid', 'B'], ['call', 'B', 'mid', 'A'], ['in', 'A', 'B', 'mid']]);
    if (!dark && L > 3 && form.length < 4) form.push(form.at(-1) === 'B' ? 'A' : 'B'); form.push('end'); plan = []; let lead = l1;
    for (const f of form) { if (f === 'A' || f === 'B') { const S = T[f], bars = S.ch.length, mel = []; let ph = null; const orn = tune(S.tune.notes, lead); for (const x of orn) { if (!ph || x.b > ph.end + .01 || x.b - ph.b > T.beats * 2 - .01) mel.push(ph = { b: x.b, n: [], end: 0 }); ph.n.push(x); ph.end = x.b + x.d; } for (let i = 0; i < bars; i++) plan.push({ c: S.ch[i], key, f, i, lead, mel: mel.filter(p => Math.floor(p.b / T.beats) === i), hold: S.tune.notes.filter(x => Math.floor(x.b / T.beats) === i && x.d >= T.beats / 2).at(-1), first: i === 0, last: i === bars - 1 }); lead = l2; }
      else { const src = f === 'mid' ? pick([T.A, T.B]).ch : f === 'end' ? [{ r: 0, q: Q.add9, bass: 0 }, { r: 0, q: Q.add9, bass: 0 }] : T.A.ch, m = f === 'mid' ? 4 : 2; for (let i = 0; i < m; i++) plan.push({ c: src[i], key, f, i, lead, mel: [], first: i === 0, last: i === m - 1 }); } }
    bar = 0; if (stat.log) stat.log.push([nextBar, 'ROUND', cur, form.join('-') + ' ' + l1 + '/' + l2 + ' key' + key]);
  }
  function tune(notes, lead) { const o = [], sung = lead === 'flute' || lead === 'erhu'; notes.forEach((x, i) => { const y = { ...x }, nx = notes[i + 1], r = rng(); if (i && i < notes.length - 2) { if (x.d >= 1.5 && r < .22) { const up = PEN.includes((x.n + 2 + 24) % 12) ? 2 : 3; o.push({ b: x.b, d: x.d - 1, n: x.n }, { b: x.b + x.d - 1, d: .5, n: x.n + up }, { b: x.b + x.d - .5, d: .5, n: x.n }); return; } if (x.d <= .5 && !sung && r < .1) return; if (nx && x.d === 1 && nx.n !== x.n && r < .12) { o.push({ b: x.b, d: .5, n: x.n }, { b: x.b + .5, d: .5, n: nx.n }); return; } } o.push(y); }); return o; }

  function playBar(P, t0) {
    const T = THEMES[cur], N = st.night, L = lvl(), sp = 60 / (T.bpm * (1 - .16 * N)) * (P.f === 'end' ? 1.12 : 1), B = T.beats, D = decks[deck], len = sp * B, soft = 1 - .22 * N, sparse = .5 * N, V = voice(P.c, P.key), root = P.key + P.c.bass, ending = P.f === 'end', intro = P.f === 'in' || P.f === 'call';
    const T_ = b => { const h = b % 1; return t0 + (b + (h > .45 && h < .55 ? T.swing : 0)) * sp; }, hum = () => (rng() - .5) * .014, S = (k, m, b, v, l = 0, bend = 0) => { const t = Math.max(t0, T_(b) + hum()), w = vary(v) * soft; at(t, () => strike(k, m, Math.max(t, ac.currentTime), w, l, bend, D)); }, keep = p => rng() < p * (1 - sparse);
    let bs = root; while (bs > 47) bs -= 12; while (bs < 34) bs += 12; if (ending && P.last) { if (cur !== 'xiaoyuan') S('box', P.key + 24, 0, .3); return len; }
    // chord bed
    const pv = { geren: .5, jiating: .55, xiaoyuan: .26, shequ: .3, guojia: .85, shijie: .7 }[cur] * soft; if (cur !== 'xiaoyuan' || P.f === 'B' || N > .4) V.slice(0, 4).forEach((m, i) => at(t0, () => pad(m, Math.max(t0, ac.currentTime), len, pv * (i ? .8 : 1) * .42, D)));
    if (cur === 'guojia' && L > 2.2) at(t0, () => pad(bs + 12, Math.max(t0, ac.currentTime), len, .34, D));
    // accompaniment, one style per region
    const up = V.map(m => m + 12), hi = [...V, ...up];
    if (ending) { V.forEach((m, i) => S(cur === 'xiaoyuan' ? 'marimba' : cur === 'shequ' ? 'keys' : 'pluck', m, i * .14, .4)); S('bass', bs, 0, .5, sp * 2); return len; }
    if (cur === 'geren') { [0, 1, 1.5, 2.5, 3].forEach((b, i) => keep(i ? .8 : 1) && S('pluck', V[[0, 2, 1, 3, 2][i] % V.length] , b, i ? .24 : .34)); if (L > 1.9 && keep(.6)) S('box', pick(up) , pick([.5, 1.5, 3.5]), .2); }
    if (cur === 'jiating') { [0, 1, 1.5, 2, 2.5].forEach((b, i) => keep(i ? .75 : 1) && S(P.f === 'mid' ? 'box' : 'keys', V[[0, 2, 3, 1, 2][i] % V.length], b, i ? .2 : .3)); if (L > 1.9 && keep(.5)) S('box', pick(up), pick([1, 2]), .16); }
    if (cur === 'xiaoyuan') { const p = pick([[.5, 1.5, 2.5, 3.5], [0, .5, 1.5, 2.5, 3], [.5, 1, 2.5, 3, 3.5]]); p.forEach((b, i) => { if (keep(.95)) { S('marimba', V[1 % V.length], b, .26); S('marimba', V[(2 + i % 2) % V.length], b, .24); } }); if (L > 2.2 && keep(.7)) [0, .5, 1, 1.5].forEach((b, i) => S('pluck', hi[(i * 2 + 1) % hi.length], b + 2, .16)); }
    if (cur === 'shequ') { const p = pick([[0, 1.5, 3], [.5, 2, 3.5], [0, 1.5, 2.5], [.5, 1.5, 3]]); p.forEach((b, i) => keep(.95) && V.slice(1).forEach(m => S('keys', m, b, i ? .19 : .23, i === p.length - 1 ? 0 : sp * .8))); if (L > 2.4 && keep(.5)) S('pluck', pick(up), pick([1, 2.5, 3.5]), .2, 0, -.6); }
    if (cur === 'guojia') { const o = L > 1.8 ? [0, .5, 1, 1.5, 2, 2.5, 3, 3.5] : [0, 1, 2, 3]; o.forEach((b, i) => keep(i ? .85 : 1) && S('pluck', hi[[0, 2, 3, 4, 5, 4, 3, 2][o.length === 8 ? i : i * 2] % hi.length], b, i ? .2 : .34)); }
    if (cur === 'shijie') { [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((b, i) => { if (keep(.9)) S(i % 3 === 0 && L > 1.7 ? 'marimba' : 'pluck', hi[[0, 3, 5, 1, 4, 6, 2, 5][i] % hi.length], b, i % 3 ? .19 : .32); }); }
    // bass
    if (L > (T.groove ? .5 : 1.35)) { const fifth = bs + 7 > 52 ? bs - 5 : bs + 7; if (cur === 'shequ') { S('bass', bs, 0, .62, sp * 1.3); S('bass', fifth, 1.5, .44, sp * .5); S('bass', keep(.5) ? bs + 12 : bs, 2, .54, sp * 1.2); if (keep(.6)) S('bass', pick([bs + 2, bs - 1, fifth]), 3.5, .4, sp * .45); } else if (cur === 'xiaoyuan') { S('bass', bs, 0, .6, sp * .8); S('bass', fifth, 2, .5, sp * .7); if (keep(.5)) S('bass', bs, 3.5, .4, sp * .4); } else if (cur === 'shijie') { S('bass', bs, 0, .6, sp * 1.4); S('bass', bs, 1.5, .4, sp); S('bass', fifth, 3, .44, sp * .9); } else { S('bass', bs, 0, .6, len * .9); if (L > 2.2 && B === 4 && keep(.6)) S('bass', fifth, 2.5, .36, sp * 1.3); } }
    // light percussion joins last, and goes to bed first
    if (N < .55 && !(P.f === 'call')) { const fill = P.last && P.f !== 'in';
      if (cur === 'shequ') { [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(b => S('shaker', 0, b, b % 1 ? .1 : .17)); [[1, 2.5], [1, 3], [.5, 2, 3.5]][P.i % 3].forEach(b => S('rim', 0, b, .13)); if (L > 1.7) { S('kick', 0, 0, .42); S('kick', 0, 2.5, .3); S('brush', 0, 1, .12); S('brush', 0, 3, .14); } if (fill) [3, 3.5].forEach((b, i) => S('wood', 0, b, .16 + i * .04)); }
      if (cur === 'xiaoyuan') { S('kick', 0, 0, .42); S('kick', 0, 2, .36); [1, 3].forEach(b => S('brush', 0, b, .17)); if (L > 1.5) [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(b => S('shaker', 0, b, b % 1 ? .15 : .1)); if (L > 2 || fill) (fill ? [2, 2.5, 3, 3.25, 3.5] : [1.5, 3.5]).forEach(b => S('wood', 0, b, .15)); }
      if (cur === 'shijie' && L > 1.7) { S('kick', 0, 0, .4); S('kick', 0, 2.5, .28); [.5, 1.5, 2.5, 3.5].forEach(b => S('shaker', 0, b, .13)); if (L > 2.6) S('drum', 0, 3, .16); }
      if (cur === 'guojia' && L > 1.7) { S('drum', 0, 0, P.first ? .4 : .24); if (L > 2.4) S('drum', 0, 2.5, .13); if (fill) [3, 3.5].forEach((b, i) => S('drum', 0, b, .15 + i * .06)); if (P.last && L > 2) { const t = T_(B) - 1.9; if (t > ac.currentTime) at(t, () => strike('swell', 0, t, .09, 0, 0, D)); } }
      if (cur === 'geren' && L > 2.6) { S('shaker', 0, 1, .09); S('shaker', 0, 3, .11); if (P.i % 2) S('wood', 0, 3.5, .08); }
      if (cur === 'jiating' && L > 2.8) [1, 2].forEach(b => S('brush', 0, b, .06)); }
    // tune
    const say = (k, n, t, d, v) => { const m = P.key + n; if (k === 'pluck' && d > 1.4 * sp && rng() < .3) { const c = Math.min(8, Math.floor(d / .13)); for (let i = 0; i < c; i++) { const tt = t + i * .125; at(tt, () => strike('pluck', m, Math.max(tt, ac.currentTime), v * (.45 + .3 * i / c), .3, 0, D)); } } else at(t, () => strike(k, m + (k === 'box' || k === 'keys' ? 12 : 0), Math.max(t, ac.currentTime), v * (LEAD[k] || 1), 0, k === 'pluck' && rng() < .35 ? -2 : 0, D)); };
    for (const ph of P.mel) { const b0 = P.i * B, arch = i => .84 + .2 * Math.sin(Math.PI * (i + .5) / ph.n.length); if (P.lead === 'flute' || P.lead === 'erhu') { const ns = ph.n.map((x, i) => ({ t: T_(x.b - b0), d: T_(x.b - b0 + x.d) - T_(x.b - b0), m: P.key + x.n + (P.lead === 'flute' && P.key < 65 ? 12 : 0), v: arch(i) })); at(ns[0].t, () => { if (ns[0].t < ac.currentTime) ns[0].t = ac.currentTime; sing(P.lead, ns, .8 * soft, D); }); }
      else ph.n.forEach((x, i) => { const t = T_(x.b - b0); say(P.lead, x.n, t + hum() + .008, x.d * sp, .72 * arch(i) * soft); if (L > 3.1 && P.lead !== 'box' && x.d >= 1) S('box', P.key + x.n + 12, x.b - b0, .22); }); }
    if (P.f === 'call') { const M = [[2, 5, 9], [16, 14]][P.i], b = P.i ? [0, 1.5] : [B - 2, B - 1.5, B - 1]; (P.i ? [16, 14] : [2, 7, 9]).forEach((n, i) => say(P.lead === 'flute' || P.lead === 'erhu' ? 'box' : P.lead, n, T_(b[i]), M.length, .5)); }
    // answers in the gaps: a short, freely chosen figure on the pentatonic scale
    const roam = (k, bs, v) => bs.forEach(b => { let n; for (let k = 0; k < 5; k++) { improv = clamp(improv + pick([-2, -1, -1, 1, 1, 2]), 1, 9); n = PEN[improv % 5] + 12 * Math.floor(improv / 5); if (!P.c.q.some(i => (n - P.c.r - i + 48) % 12 === 1)) break; } S(k, P.key + n + (k === 'box' ? 12 : 0), b, v, 0, k === 'pluck' && rng() < .2 ? -2 : 0); });
    if (P.f === 'mid') roam(P.i % 2 ? 'box' : pick(['pluck', 'keys', 'marimba']), B === 3 ? pick([[0, 1, 2], [.5, 1, 2]]) : pick([[0, 1, 1.5, 2.5], [.5, 1, 2, 3], [0, .5, 1.5, 3]]), .42); else if (L > 2.1 && P.hold && keep(.55)) { const s = P.hold.b - P.i * B + 1, k = P.lead === 'box' ? 'pluck' : 'box'; roam(k, [s, s + .5, s + 1].filter(b => b < B), .3); }
    return len;
  }

  function goto(r, t) { const old = decks[deck]; if (cur) { queue = queue.filter(q => q[0] < t); old.level(0, t, .7); energy[cur] = (energy[cur] || 0) * .6; } deck ^= 1; const D = decks[deck], g = THEMES[r].gain * TRIM[r]; for (const p of [D.dry.gain, D.wet.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(g, t, cur ? .35 : .05); } cur = r; resting = false; nextBar = t; newRound(); }

  /* ---------- the living background ---------- */
  const beds = {}; let nextBird = 0, nextTrain = 0, nextCup = 0, nextDrop = 0, bedT = 0, gust = .6, tones = {};
  const bed = (k, build) => beds[k] || (beds[k] = build());
  const loop = (buf, rate, to) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(ac.currentTime, rng() * 2); return s; };
  const filt = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const BUILD = {
    air: () => { const g = node(0, amb), l = filt('lowpass', 520, .3, g); loop(noiseBuf, .8, l); tones.air = l.frequency; return g; },
    water: () => { const g = node(0, amb), a = filt('bandpass', 900, .7, g); loop(noiseBuf, 1.3, a); tones.water = a.frequency; return g; },
    people: () => { const g = node(0, amb); loop(make(7, (d, sr) => { // many far voices at once: tone and rhythm of talk, never words
      const r = seeded(77), u = () => (r() + 1) / 2, n = d.length; for (let v = 0; v < 9; v++) { const f0 = 95 + u() * 150; let i = 0; while (i < n) { const L = Math.floor(sr * (.09 + u() * .16)), F = [420 + u() * 380, 1000 + u() * 900], fr = f0 * (.85 + u() * .4), a = .35 + u() * .65; if (u() < .7) for (let j = 0, ph = 0, y = [0, 0, 0, 0]; j < L; j++) { ph += fr * (1 - .1 * j / L) / sr; const x = (ph % 1 < .12 ? 1 : -.13); let s = 0; for (let q = 0; q < 2; q++) { const w = 2 * Math.PI * F[q] / sr, R = .985, z = x + 2 * R * Math.cos(w) * y[q * 2] - R * R * y[q * 2 + 1]; y[q * 2 + 1] = y[q * 2]; y[q * 2] = z; s += z * (q ? .4 : 1); } d[(i + j) % n] += s * a * Math.sin(Math.PI * j / L); } i += L + Math.floor(sr * (u() < .12 ? .6 : .02)); } } level(d, .8); }, 22050), 1, filt('lowpass', 1500, .4, g)); return g; },
    insects: () => { const g = node(0, amb); loop(make(6, (d, sr) => { const r = seeded(12); for (const [f, am, per, on, a] of [[4310, 31, 1.2, .55, 1], [3870, 27, 1.5, .8, .6], [5140, 44, .75, .3, .35]]) for (let i = 0; i < d.length; i++) { const t = i / sr, p = (t + a) % per; if (p < on) d[i] += Math.sin(2 * Math.PI * f * t) * a * Math.max(0, Math.sin(2 * Math.PI * am * p)) * Math.sin(Math.PI * p / on); } level(d, .8); }, 22050), 1, g); return g; }
  };
  const bedTo = (k, v, t) => { if (v < .005 && !beds[k]) return; bed(k, BUILD[k]).gain.setTargetAtTime(v, t, 1.1); };
  function whistle(points, v, pan) { const o = ac.createOscillator(), g = node(0); let to = g; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(amb); p.connect(node(.5, revLow)); to = p; } else g.connect(amb); const t0 = points[0][0]; o.frequency.setValueAtTime(points[0][1], t0); g.gain.setValueAtTime(0, t0); for (const [t, f, a] of points) { o.frequency.linearRampToValueAtTime(f, t); g.gain.linearRampToValueAtTime(a * v, t); } const e = points.at(-1)[0]; g.gain.linearRampToValueAtTime(0, e + .03); o.connect(g); o.start(t0); o.stop(e + .05); done(o, [o, g, to]); }
  function bird(t, v) { const p = rng() * 1.6 - .8, k = rng(), pts = []; if (k < .16) { // a koel-like call, two rising notes, a little higher each time
      const n = 3 + Math.floor(rng() * 3); for (let i = 0; i < n; i++) { const s = t + i * 1.55, f = 1090 + i * 60; pts.push([s, f * 1.05, 0], [s + .06, f, .45], [s + .24, f, .5], [s + .36, f * 1.13, .85], [s + .43, f * 1.19, .9], [s + .5, f * 1.05, .5], [s + .6, f * .86, 0]); } } else if (k < .6) { const n = 3 + Math.floor(rng() * 5), f = 3000 + rng() * 1200; for (let i = 0; i < n; i++) { const s = t + i * .13; pts.push([s, f * 1.2, 0], [s + .015, f * 1.25, .55], [s + .06, f * .85, .35], [s + .075, f * .8, 0]); } } else { let s = t, f = 2300 + rng() * 900; for (let i = 0; i < 4; i++) { const l = .08 + rng() * .14, g = f * (.8 + rng() * .5); pts.push([s, f, 0], [s + .02, f, .5], [s + l, g, .45], [s + l + .02, g, 0]); s += l + .05; f = g; } } whistle(pts, v, p); }
  function train(t, v) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = node(0, amb), l = 9; s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = .7; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(190, t); f.frequency.linearRampToValueAtTime(420, t + l * .45); f.frequency.linearRampToValueAtTime(170, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + l * .45); g.gain.linearRampToValueAtTime(v * .7, t + l * .6); g.gain.linearRampToValueAtTime(0, t + l); s.connect(f); f.connect(g); s.start(t, rng() * 3); s.stop(t + l + .1); done(s, [s, f, g]); const o = ac.createOscillator(), og = node(0, amb); o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(494, t + l * .4); o.frequency.linearRampToValueAtTime(311, t + l); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(v * .05, t + l * .45); og.gain.linearRampToValueAtTime(0, t + l); o.connect(og); o.start(t); o.stop(t + l + .1); done(o, [o, og]); }
  function around(now) { const r = st.region || cur; if (!r) return; const [a, w, p, i] = BED[r], N = st.night, X = PLACE[st.place] || {}; 
    if (now > bedT) { bedT = now + 1.5 + rng() * 2; gust = clamp(gust + (rng() - .5) * .5, .25, 1); const wa = Math.max(num(st.water, w), X.water || 0); bedTo('air', .13 * (X.air || a) * (.45 + .75 * gust) * (1 + .2 * num(st.moving)), now); tones.air?.setTargetAtTime(320 + 520 * gust, now, 1.2); bedTo('water', .2 * wa, now); tones.water?.setTargetAtTime(700 + rng() * 500, now, .8); bedTo('people', .085 * (X.people || p) * (1 - .5 * N), now); bedTo('insects', .035 * i * clamp((N - .3) * 2), now); }
    if (now > nextBird) { if (nextBird && N < .6 && live.size < 34) bird(now + .1, .055 * (.5 + rng() * .5)); nextBird = now + (5 + rng() * 14) / ((X.birds || BIRDS[r]) * (1 - .7 * N)); }
    const ppl = X.people || p; if (now > nextCup) { if (nextCup && ppl > .5) { const m = 88 + Math.floor(rng() * 12), D = { in: () => amb }; for (let k = 0; k < 1 + rng() * 2; k++) strike('box', m + k * 3, now + .05 + k * .09, .025 + rng() * .02, .12, 0, D); } nextCup = now + 1.5 + rng() * 5; }
    const wet = Math.max(num(st.water, w), X.water || 0); if (now > nextDrop) { if (nextDrop && wet > .3) { const f = 500 + rng() * 700, t = now + .05; whistle([[t, f, 0], [t + .012, f * 1.1, .6], [t + .07, f * 1.9, 0]], .05 * wet, rng() - .5); } nextDrop = now + .25 + rng() * 1.6 / (wet + .2); }
    if (now > nextTrain) { if (nextTrain && ['guojia', 'shequ', 'xiaoyuan', 'jiating'].includes(r)) train(now + .1, .11 * (X.train ? 1.4 : 1)); nextTrain = now + (nextTrain ? 55 : 22) + rng() * 50; }
  }

  // one sound is prepared per tick, so that no single frame has to wait for many
  const warm = [54, 63, 72].map(m => ['pad', m]).concat([60, 64, 68, 72, 76, 56, 80, 52, 84].map(m => ['pluck', m]), [76, 80, 84, 88, 92].map(m => ['box', m]), [40, 44, 36, 48].map(m => ['bass', m]), [60, 64, 68, 56, 72].map(m => ['keys', m]), [64, 60, 68, 72, 76].map(m => ['marimba', m]), Object.keys(DRUM).map(k => [k, 0]));

  /* ---------- clock ---------- */
  let volume = 1, dead = false, hid = false, lastV = -1, lastM = -1, lastA = -1, timer = 0, began = ac.currentTime;
  const ease = (p, v, t, k) => { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setTargetAtTime(v, t, k); };
  function pump() {
    if (dead || (LIVE && ac.state !== 'running')) return; const now = ac.currentTime, speech = LIVE && typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
    const v = hid ? 0 : volume * .5, m = st.quiet ? 0 : speech ? .2 : st.mode === 'talk' ? .38 : st.mode === 'panel' ? .5 : 1, a = st.quiet ? 0 : speech ? .3 : st.mode === 'talk' ? .6 : st.mode === 'panel' ? .5 : 1;
    if (v !== lastV) ease(vol.gain, lastV = v, now, .12); if (m !== lastM) { ease(dipM.gain, m, now, m < lastM ? .12 : .7); lastM = m; } if (a !== lastA) { ease(dipA.gain, a, now, a < lastA ? .12 : .7); lastA = a; }
    if (hid || !volume) { queue.length = 0; nextBar = Math.max(nextBar, now + .3); return; }
    if (cur || now - began > .3) around(now); for (let had = bank.size; warm.length && bank.size === had;) sample(...warm.shift());
    if (st.region !== want) { want = st.region; wantT = now; } const move = want && want !== cur && THEMES[want] && (now - wantT > 1.6 || !cur);
    if (nextBar < now - .12) { nextBar = now + .08; } // the page was busy: start the next bar late instead of rushing
    if (!cur) { if (want && now - began > .8) { goto(want, now + .12); } }
    else if (nextBar < now + LOOK * .6) {
      if (move) goto(want, resting ? Math.max(now + .15, Math.min(nextBar, now + 1)) : Math.max(now + .02, nextBar));
      if (resting) { resting = false; newRound(); }
      if (bar < plan.length) { stat.bars++; nextBar += playBar(plan[bar++], Math.max(now + .02, nextBar)); if (bar >= plan.length) { resting = true; nextBar += (12 + rng() * 16) * (1 + st.night * .7) * (st.mode === 'play' ? 1 : 1.5); } }
    } else if (move && resting && nextBar > now + 1.2) nextBar = now + LOOK * .5; // no need to wait out a rest after walking somewhere new
    queue.sort((x, y) => x[0] - y[0]); while (queue.length && queue[0][0] < now + LOOK * .5) { const [t, f] = queue.shift(); if (t > now - .09) f(); else stat.dropped++; }
  }
  // phones and tablets: sleep when the page is hidden, wake on return or on the next touch
  let sleepT = 0; const wake = () => { if (dead || document.hidden) return; if (ac.state !== 'running' && ac.state !== 'closed') ac.resume?.().catch(() => { }); }, vis = () => { clearTimeout(sleepT); hid = document.hidden; if (hid) { pump(); sleepT = setTimeout(() => { if (document.hidden && ac.state === 'running') ac.suspend().catch(() => { }); }, 600); } else wake(); };
  if (LIVE) { timer = setInterval(pump, 100); document.addEventListener('visibilitychange', vis); addEventListener('pageshow', wake); for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true }); }
  const api = {
    update(dt, s = {}) { if (s) { if ('region' in s) st.region = THEMES[s.region] ? s.region : null; st.night = clamp(num(s.night, st.night)); if (s.mode) st.mode = s.mode; st.moving = clamp(num(s.moving)); st.done = Math.max(0, num(+s.done)); st.place = s.place || null; st.quiet = !!s.quiet; st.water = Number.isFinite(s.water) ? clamp(s.water) : null; } if (cur && cur === st.region && st.mode === 'play') energy[cur] = Math.min(80, (energy[cur] || 0) + clamp(num(dt), 0, .2) * (.25 + st.moving)); },
    setVolume(v) { volume = clamp(num(+v, 1)); pump(); },
    stop() { if (dead) return; const t = ac.currentTime; ease(vol.gain, 0, t, .1); dead = true; queue.length = 0; clearInterval(timer); clearTimeout(sleepT); if (LIVE) { document.removeEventListener('visibilitychange', vis); removeEventListener('pageshow', wake); for (const e of ['pointerup', 'touchend', 'keydown']) removeEventListener(e, wake); setTimeout(() => last.disconnect(), 700); } },
    get info() { return { region: cur, resting, level: cur ? +lvl().toFixed(2) : 0, voices: stat.voices, peakVoices: stat.peak, made: stat.made, dropped: stat.dropped, bars: stat.bars, state: ac.state, sounds: bank.size }; }
  };
  if (opt.manual) Object.assign(api, { pump, stat, sample, bank });
  return api;
}
