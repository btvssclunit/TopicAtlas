// Clothes, shoes, bags and small things for the sculpted figure. Each file in models/wear/ is fetched only when somebody wears it; made with blender/wear.py.
// This file says which shapes make up each choice, in which colours, how much skin they cover, and draws the woven, dyed and stitched patterns.
import { T, lerp, clamp } from './core.js?v=01011538';

/* ---------- which file holds which shape ---------- */
export const FILES = { kurta: 'kurta kplacket kbuttons', stand: 'stand', baju: 'baju', lskirt: 'lskirt', melayu: 'melayu mplacket mbuttons mpockets', samping: 'samping', kebaya: 'kebayat kerong', sarong: 'sarong', tang: 'tangj tangknots tpockets', hoodie: 'hoodie kpocket strings', hood: 'hood', chef: 'chefj chefb apron aptie', rain: 'rain studs rflap rpock', coat: 'coat', scarf: 'scarf fringe', qipao: 'qipao qdapipe qdaknots', dress: 'dress sbelt', choli: 'choli', saree: 'sareeskirt pallu', flare: 'flare sash sashtail', sshorts: 'sshorts', pcollar: 'pcollar', school: 'bvshirt bvband bvplacket bvpocket', berm: 'bermudas bermpock bermbtn', culotte: 'culottes cuflap', tank: 'tank',
  bits: 'splacket oplacket obuttons tie epaul wings pockets2 flaps pockets3', cheong: 'dapipe daknots', vest: 'vest vpockets vflaps', bib: 'bib bibpocket', sandal: 'sandsole sandals', boot: 'boot bootsole', trainer: 'laces swoosh heeltab', lsock: 'lsock', sling: 'slingstrap slingbag slingflap', basket: 'basket', drum: 'drum drumskin drumstuds', watch: 'wstrap wdial wface whands wdigi wdface', badge: 'bdg bdg_smile bdg_star bdg_book bdg_leaf bdg_drop',
  ...Object.fromEntries(['lowpony', 'plait', 'twin', 'bun', 'bob', 'short', 'soft', 'neat', 'curls', 'side'].map(s => ['h_' + s, `hair_${s} tail_${s} tie_${s}`])) };
const HOME = {}; for (const f in FILES) for (const p of FILES[f].split(' ')) HOME[p] = f; export const fileOf = n => HOME[n];

/* ---------- colours ---------- */
const mix = (c, k, w = '#000000') => '#' + new T.Color(c).lerp(new T.Color(w), k).getHexString(), lum = c => { const q = new T.Color(c); return q.r * .3 + q.g * .59 + q.b * .11; }, GOLD = '#d9a63a', CREAM = '#fff3dc';
const vivid = c => new T.Color(c).getHSL({}).s > .45, other = (c, k = .5) => lum(c) > (vivid(c) ? .62 : .42) ? mix(c, k, '#4a2a3a') : mix(c, Math.min(.92, k + .2), CREAM), trim = c => lum(c) > .5 ? '#b9842c' : '#ecc35a';

/* ---------- what each outfit is made of ----------
   add(shape, colour, { pat: pattern number, c2: second colour, clip: [lowest y, highest y] }); cover: skin that cannot be seen and is left out */
export const BV = { white: '#f3f6fd', band: '#4a2f28', brown: '#54332a', blue: '#2b3a9c', black: '#1e1f24' };
const LONG = .30, SHORT = .13, BODY = {
  // BVSS uniform and PE attire: cut and colours after the supplier's page (docs/20261226_衣柜_核对.md); the crest is the school's own file, art/bvss-crest.webp
  // the shirt is always tucked in, with the brown waistband to be seen all round (owner, 27 Dec 2026); no buttons to be seen; stitching as on the supplier's page
  uniform: (A) => { const st = mix(BV.white, .30, '#8a8f9c'); A('bvshirt', BV.white, { pat: 45, c2: st }); A('bvband', mix(BV.brown, .12)); A('pcollar', BV.white, { pat: 38, c2: BV.white, lining: BV.band }); A('bvplacket', mix(BV.white, .02), { pat: 42, c2: st }); A('bvpocket', mix(BV.white, .02), { pat: 43, c2: st }); },
  stripe: (A, c) => { const b = lum(c) > .8 ? '#4f86b8' : c; A('shirt', '#fbf8f1', { pat: 44, c2: b }); A('collar', b); },
  pe: (A) => { A('shirt', BV.blue, { pat: 37, c2: '#f3f5fa' }); A('pcollar', BV.blue, { pat: 40, c2: '#f3f5fa' }); A('splacket', mix(BV.blue, .08)); A('buttons', '#e9edf6', { clip: [.92, 9] }); }, tee: (A, c) => { A('shirt', c); A('collar', mix(c, .12)); },
  raglan: (A, c) => { const s = lum(c) > .8 ? '#5a9fd0' : c; A('shirt', '#fff8ec', { pat: 1, c2: s }); A('collar', s); },
  national: (A, c) => { A('shirt', c, { pat: 10, c2: '#fffaf2' }); A('collar', '#fffaf2'); }, sports: (A, c) => { A('shirt', c, { pat: 2, c2: other(c, .55) }); A('collar', other(c, .55)); }, shuttle: (A, c) => { A('shirt', c, { pat: 12, c2: other(c, .7) }); A('pcollar', other(c, .7)); },
  football: (A, c) => { A('shirt', c, { pat: 9, c2: other(c, .75) }); A('collar', other(c, .75)); }, basket: (A, c, a, k) => { A('tank', c, { pat: 36, c2: other(c, .75) }); A('collar', other(c, .75)); k.arm = -.2; },
  guard: (A) => { const n = '#202b4b'; A('shirt', n, { pat: 48, c2: '#f4f6fb' }); A('pcollar', mix(n, .12)); A('splacket', mix(n, .08)); A('buttons', '#8d97b3', { clip: [.92, 9] }); },
  polo: (A, c) => { A('shirt', c, { pat: 21, c2: mix(c, .22) }); A('pcollar', mix(c, .1)); A('splacket', mix(c, .05)); A('buttons', other(c, .7), { clip: [.92, 9] }); },
  pyjama: A => { const c = '#bcdcec', e = '#7fa9c4'; A('shirt', c, { pat: 9, c2: '#f7fbfd' }); A('pcollar', e); A('splacket', c); A('buttons', '#fffaf0', { clip: [.80, 9] }); }, // only worn over the saved look, on the first morning
  camp: (A, c) => { A('shirt', c); A('pcollar', mix(c, .06)); A('oplacket', mix(c, .06)); A('obuttons', other(c, .6)); A('pockets2', mix(c, .05)); A('flaps', mix(c, .16)); A('epaul', mix(c, .14)); },
  batik: (A, c) => { const l = other(c, .62); A('shirt', c, { pat: 3, c2: l }); A('pcollar', c, { pat: 3, c2: l }); A('oplacket', c, { pat: 3, c2: l }); A('obuttons', CREAM); },
  hoodie: (A, c, a, k) => { A('hoodie', c, { pat: 13, c2: mix(c, .28) }); A('hood', mix(c, .05)); A('kpocket', mix(c, .07)); A('strings', other(c, .85)); k.arm = LONG; },
  ink: (A, c, a, k) => { const i = lum(c) > .5 ? '#2c3040' : c; A('hoodie', '#fbf7ee', { pat: 11, c2: i }); A('hood', '#f4efe4', { pat: 11, c2: i }); A('kpocket', '#f4efe4', { pat: 11, c2: i }); A('strings', i); k.arm = LONG; },
  raincoat: (A, c, a, k) => { A('rain', c, { pat: 22, c2: mix(c, .22) }); A('hood', mix(c, .05)); A('rflap', mix(c, .05)); A('studs', '#fffaf0'); A('rpock', mix(c, .12)); k.arm = LONG; },
  coat: (A, c, a, k) => { const s = lum(c) > .5 || new T.Color(c).r > new T.Color(c).b * 1.4 ? '#3f6f8f' : '#e2604d'; A('coat', c, { pat: 19, c2: mix(c, .5) }); A('scarf', s, { pat: 23, c2: mix(s, .55, CREAM) }); A('fringe', s); k.arm = LONG; },
  dress: (A, c, a, k) => { A('dress', c, { pat: 7, c2: mix(c, .55, CREAM) }); A('collar', mix(c, .7, CREAM)); A('sbelt', mix(c, .28)); k.legTop = .36; }, 
  baju: (A, c, a, k) => { A('baju', c, { pat: 7, c2: other(c, .55) }); A('collar', other(c, .4)); k.arm = LONG; },
  kurta: (A, c, a, k) => { const t = trim(c); A('kurta', c, { pat: 5, c2: t }); A('stand', c, { pat: 24, c2: t }); A('kplacket', mix(c, .06)); A('kbuttons', t); k.arm = LONG; },
  cheong: (A, c) => { const t = trim(c); A('shirt', c); A('stand', mix(c, .06), { pat: 24, c2: t }); A('dapipe', t); A('daknots', t); },
  kebaya: (A, c, a, k) => { const t = lum(c) > .35 ? mix(c, .72, CREAM) : mix(c, .8, CREAM); A('kebayat', c, { pat: 8, c2: t, c3: 1 }); A('collar', t); A('kerong', GOLD); k.arm = LONG; },
  melayu: (A, c, a, k) => { A('melayu', c); A('stand', mix(c, .05)); A('mplacket', mix(c, .07)); A('mbuttons', GOLD); A('samping', mix(c, .55), { pat: 4, c2: '#e2b44c' }); k.arm = LONG; },
  saree: (A, c, a, k) => { const b = mix(c, .42), t = trim(b); A('choli', b, { pat: 25, c2: t }); A('collar', b); A('sareeskirt', c, { pat: 26, c2: t }); A('pallu', c, { pat: 6, c2: t }); k.arm = .19; k.legTop = .15; },
  tang: (A, c, a, k) => { const t = trim(c); A('tangj', c, { pat: 14, c2: mix(c, .30, lum(c) > .5 ? '#7a4a20' : '#ffd27a') }); A('stand', mix(c, .06), { pat: 24, c2: t }); A('tangknots', t); k.arm = LONG; },
  qipao: (A, c, a, k) => { const t = trim(c); A('qipao', c, { pat: 15, c2: mix(c, .62, '#ffe0a8') }); A('stand', c, { pat: 24, c2: t }); A('qdapipe', t); A('qdaknots', t); k.arm = .10; k.legTop = .27; },
  dance: (A, c, a, k) => { const t = lum(c) > .4 ? mix(c, .62, '#fffaf2') : mix(c, .7, CREAM), s = lum(c) > .4 ? mix(c, .35, '#a8304a') : trim(c); A('choli', t, { pat: 16, c2: s }); A('flare', c, { pat: 17, c2: mix(c, .8, '#fffaf2') }); A('sash', s); A('sashtail', s); k.arm = .19; k.legTop = .19; },
  chef: (A, c, a, k) => { A('chefj', c, { pat: 27, c2: mix(c, .16) }); A('stand', mix(c, .03)); A('chefb', '#3b4358'); A('apron', '#3f5f8a', { pat: 28, c2: '#dfe9f2' }); A('aptie', '#34507a'); k.arm = LONG; },
  garden: (A, c) => { A('shirt', c, { pat: 21, c2: mix(c, .7, CREAM) }); A('collar', mix(c, .14)); A('bib', '#4f8a58'); A('bibpocket', '#437a4c'); }, nurse: (A, c) => { A('shirt', c, { pat: 29, c2: '#fffaf2' }); A('collar', '#fffaf2'); A('pockets3', mix(c, .09)); A('nametag', '#fffaf2'); },
  engineer: (A, c) => { A('shirt', c); A('pcollar', mix(c, .06)); A('vest', '#f3892f', { pat: 20, c2: '#f4f3dc' }); A('vpockets', '#d9731f'); A('vflaps', '#c4641a'); },
  explorer: (A, c) => { A('shirt', c); A('pcollar', mix(c, .05)); A('vest', '#b08d57', { pat: 30, c2: '#8a6a3c' }); A('vpockets', '#a27f4b'); A('vflaps', '#8f6d3e'); },
  // work clothes: c is the garment, the shirt under it is cream (30 Dec 2026)
  smart: (A, c) => { A('shirt', c); A('pcollar', mix(c, .07)); A('oplacket', mix(c, .05), { clip: [.3, .955] }); A('obuttons', other(c, .75), { clip: [.3, .955] }); },
  oxford: (A, c, a, k) => { A('hoodie', c, { pat: 52, c2: mix(c, .2) }); A('pcollar', mix(c, .07)); k.arm = LONG; },
  jumper: (A, c, a, k) => { A('hoodie', c, { pat: 53, c2: mix(c, .16) }); A('collar', mix(c, .14)); k.arm = LONG; },
  cardigan: (A, c, a, k) => { A('hoodie', c, { pat: 49, c2: '#f7ecd6' }); A('pcollar', '#f7ecd6'); k.arm = LONG; },
  blazer: (A, c, a, k) => { A('hoodie', c, { pat: 50, c2: '#f7ecd6' }); A('pcollar', '#f7ecd6'); k.arm = LONG; },
  knitvest: (A, c) => { A('shirt', c, { pat: 51, c2: '#f7ecd6' }); A('pcollar', '#f7ecd6'); },
  overall: (A, c, a) => { const d = a.bibC || '#4c5564'; A('shirt', c); A('pcollar', mix(c, .07)); A('bib', d); A('bibpocket', mix(d, .16)); },
  station: (A, c) => { A('shirt', c, { pat: 31, c2: '#3f4654' }); A('pcollar', '#3f4654'); A('oplacket', mix(c, .06)); A('obuttons', '#fffaf2'); A('lanyard', '#2f3850'); A('card', '#fffaf0'); }
};
// 云帆's own festive clothes, made for that body: which file, and what goes on in which colour. Everything else in the town keeps the shapes above
export const OWN = { // a 1 at the end: worn with whatever lower half the player chose
  hoodie: ['cas', (A, c, a, k) => { A('yhood', c); A('yhoodhood', mix(c, .04)); A('yhoodband', mix(c, .13)); A('yhoodpock', mix(c, .06)); A('yhoodline', mix(c, .24)); A('yhoodlace', lum(c) > .75 ? mix(c, .45, '#6a5a4a') : CREAM); k.arm = LONG; }, 1],
  raglan: ['cas', (A, c, a, k) => { const s = lum(c) > .8 ? '#5a9fd0' : c; A('yragbody', '#fff6e8'); A('yragsleeve', s); A('yragneck', s); A('yragseam', s); A('yragcuff', mix(s, .12)); A('yragcloud', s); k.arm = .20; }, 1],
  dress: ['cas', (A, c, a, k) => { const w = lum(c) > .8 ? '#e9a79c' : CREAM; A('ydress', c); A('ydskirt', c); A('ydcollar', w); A('ydhem', w); A('ydbtn', w); A('ydbelt', mix(c, .16)); A('undershorts', '#24201f'); k.arm = .10; k.legTop = .39; }],
  qipao: ['cn', (A, c, a, k) => { const t = trim(c), f = lum(c) > .6 ? '#e58a86' : mix(c, .78, CREAM); A('yqipao', c); A('yqstand', c); A('yqtrim', t); A('yqknots', t); A('yqflower', f); A('yqheart', t); A('yqcuff', t); A('yqshort', mix(c, .55)); k.arm = .07; k.legTop = .30; }],
  tang: ['cn', (A, c, a, k, l) => { const t = trim(c); A('ytang', c); A('ytstand', c); A('ytpock', mix(c, .05)); A('yttrim', t); A('ytknots', t); A('ytcuff', CREAM); A('trousers', l); k.arm = LONG; }],
  baju: ['my', (A, c, a, k, l) => { const t = lum(c) > .6 ? mix(c, .35, '#8a4a3a') : mix(c, .80, CREAM); A('ybaju', c); A('ybtrim', t); A('ybbtn', GOLD); A('ybcuff', t); A('ybflower', t); A('ybheart', GOLD); A('ylskirt', l); k.arm = LONG; k.legTop = .16; }],
  melayu: ['my', (A, c, a, k) => { const s = mix(c, .52); A('ymelayu', c); A('ymstand', mix(c, .04)); A('ymbtn', GOLD); A('trousers', c); A('ysamping', s); A('ysampfold', s); A('ysamptrim', GOLD); k.arm = LONG; }],
  kurta: ['in', (A, c, a, k, l) => { A('ykurta', c); A('ykstand', c); A('yktrim', trim(c)); A('ykcuff', trim(c)); A('ykbtn', CREAM); A('trousers', l); k.arm = LONG; }],
  saree: ['in', (A, c, a, k) => { const b = mix(c, .40); A('ycholi', b); A('ysari', c); A('ypleat', c); A('ypallu', mix(c, .06, '#ffffff')); A('ysaritrim', trim(b)); A('yscuff', trim(b)); k.arm = .10; k.legTop = .16; }]
};
export const outfitOf = id => BODY[id]; export const MADE = new Set([...Object.keys(BODY), 'pilot']);
// some clothes come with their own lower half
export const OWNLOW = { baju: 'long', kebaya: 'sarong', melayu: 'trousers', saree: 'none', qipao: 'none', dress: 'none', dance: 'none', football: 'sshorts', basket: 'sshorts' };
export const lowOf = a => { const o = OWNLOW[a.outfit]; return o === 'sshorts' ? (a.bottom === 'shorts' ? 'sshorts' : a.bottom) : o || (a.outfit === 'kurta' && a.bottom === 'shorts' ? 'trousers' : a.outfit === 'kurta' && a.bottom === 'skirt' ? 'long' : a.bottom); };
export const LONGHEM = a => /^(saree|dance|baju|kebaya)$/.test(a.outfit) ? 1 : a.outfit === 'qipao' ? .8 : lowOf(a) === 'long' ? 1 : 0; // shorter steps in a long skirt
// how far things worn on top of a garment move out from where they sit on a T-shirt, at the waist and at the chest
export const RIDE = { oxford: [.024, .03], jumper: [.024, .03], cardigan: [.024, .03], blazer: [.024, .03], overall: [.016, .012], uniform: [.014, .010], hoodie: [.024, .03], ink: [.024, .03], coat: [.032, .036], raincoat: [.05, .034], kurta: [.012, .008], baju: [.022, .014], melayu: [.012, .008], tang: [.018, .011], chef: [.02, .008], garden: [.016, .012], engineer: [.018, .018], explorer: [.018, .018], saree: [.014, .016], kebaya: [.004, .003], basket: [-.004, -.004] };

/* ---------- patterns, drawn on the cloth in the space of the modelling pose, so they move with it ---------- */
export const PAT_VERT = ['#include <common>', '#include <common>\nattribute vec4 aCloth; attribute vec3 aCol2; varying vec4 vCl; varying vec3 vC2;'], PAT_BEGIN = 'vCl = aCloth; vC2 = aCol2;';
export const PAT_HEAD = `varying vec4 vCl; varying vec3 vC2;
float h1_(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float n3_(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = 0.; for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)); vec3 w = mix(1. - f, f, o); a += w.x*w.y*w.z * fract(sin(dot(i + o, vec3(12.99,78.23,37.72))) * 43758.55); } return a; }
uniform sampler2D uWord; uniform float uCrestOn; uniform sampler2D uCrest; // the school crest, only on the uniform; drawn into the cloth itself, so it cannot flicker
vec3 crest_(vec3 c, vec2 q, float d, vec2 gx, vec2 gy) { vec2 t = q / d + .5; if (min(t.x, t.y) < 0. || max(t.x, t.y) > 1.) return c; vec4 k = textureGrad(uCrest, t, gx / d, gy / d); return c * (1. - k.a) + k.rgb * uCrestOn; }
float on_(float d, float w){ return 1. - smoothstep(-w, w, d); }
float word_(vec2 q, vec2 d, vec2 gx, vec2 gy) { vec2 t = q / d + .5; if (min(t.x, t.y) < 0. || max(t.x, t.y) > 1.) return 0.; return textureGrad(uWord, t, gx / d, gy / d).a; }
vec3 pattern_(vec3 c) {
  float k = floor(vCl.x + .5), ax = abs(vCl.y), y = vCl.z, z = vCl.w, u = (ax - .17) * .5878 - (y - .975) * .809, o = (ax - .17) * .809 + (y - .975) * .5878, w = clamp(fwidth(vCl.z) + fwidth(vCl.y) + fwidth(vCl.w), .0006, .02) * .8;
  bool arm = u > .045 && ax > .1 && length(vec2(o, z)) < .1; float a = atan(vCl.y, z), fr = step(0., z); vec2 q = arm ? vec2(atan(z, o) / 6.28318 + .5, u) : vec2(a / 6.28318 + .5, y); float m = 0.; vec3 s = vC2; vec2 px_ = dFdx(vCl.yz), py_ = dFdy(vCl.yz); float far = smoothstep(.010, .026, w);
  if (k > 48.5) { float F_ = step(0., z); vec3 dk = c * .80;
    if (k > 52.5) { float rb = max(on_(y - .655, w), arm ? on_(.300 - u, w) : 0.); return mix(c, s, rb * (.45 + .55 * step(.5, fract((arm ? a : a) * 14.)))); }          // jumper: ribbed hem and cuffs
    if (k > 51.5) { if (arm) return mix(c, s, on_(abs(u - .292) - .0022, w)); float pl = on_(abs(ax - .016) - .0016, w) * F_, bt = on_(length(vec2(ax, fract(y * 15.) / 15. - .033)) - .0062, w) * F_ * step(y, .985); return mix(mix(c, s, pl), mix(c, vec3(1., .96, .88), .8), bt); }   // long-sleeved shirt
    if (k > 50.5) { if (arm) return s; float v = on_(ax - max(0., (y - .845)) * .55, w) * F_, e = on_(abs(ax - max(0., (y - .845)) * .55 - .009) - .008, w) * F_ * step(.830, y), h = on_(y - .650, w); return mix(mix(c, dk, max(e, h)), s, v); }   // knitted vest over a shirt
    float bz = 1. - step(49.5, k) , ap = bz > .5 ? .800 : .745, sl = bz > .5 ? .50 : .46; if (arm) return mix(c, dk, on_(.300 - u, w) * bz);
    float half_ = max(0., y - ap) * sl, v = on_(ax - half_, w) * F_, seam = on_(ax - .0022, w) * F_ * step(y, ap);
    if (bz > .5) { float band = on_(abs(ax - half_ - .011) - .010, w) * F_, bt = on_(length(vec2(vCl.y - .011, fract(y * 13.) / 13. - .038)) - .0075, w) * F_ * step(y, ap - .01), h = on_(y - .648, w); return mix(mix(mix(c, dk, max(max(band * .55, h * .7), seam)), s, v), vec3(.30, .20, .13), bt); }   // cardigan
    float lap = on_(ax - half_ - .040 * smoothstep(ap - .005, ap + .10, y), w) * F_ * step(ap, y), edge = on_(abs(ax - half_ - .040 * smoothstep(ap - .005, ap + .10, y)) - .0018, w) * F_ * step(ap, y), b2 = on_(length(vec2(vCl.y - .012, y - ap + .016)) - .0085, w) * F_, pk = on_(max(abs(ax - .098) - .034, abs(y - .700) - .0035), w) * F_;
    return mix(mix(mix(c, c * 1.22 + .015, lap * .8), dk * .7, max(max(edge, seam), pk)), mix(s, vec3(.78, .62, .36), b2 * (1. - v)), max(v, b2)); }   // blazer
  if (k > 47.5) return arm ? c : mix(c, s, z < 0. ? word_(vec2(-vCl.y, y - .895), vec2(.226, .052), px_ * vec2(-1., 1.), py_ * vec2(-1., 1.)) : word_(vCl.yz - vec2(.070, .893), vec2(.062, .0145), px_, py_)); // guard: SECURITY across the back, small on the chest
  if (k < 1.5) m = on_(-(dot(vec2(ax - .075, y - 1.06), vec2(.94, .34))), w);                                       // raglan sleeves
  else if (k < 2.5) m = arm ? on_(abs(z + .004) - .011, w) * step(0., o) : on_(abs(abs(a) - 1.571) * .16 - .024, w);                 // side panels
  else if (k < 3.5 || (k > 14.5 && k < 15.5) || (k > 6.5 && k < 7.5)) {                                                          // leaves (3), small flowers (7), blossoms (15)
    float n = arm ? (k < 4. ? 3. : k < 8. ? 4. : 3.) : (k < 4. ? 8. : k < 8. ? 11. : 8.), t = arm ? n / .42 : n / 1.07; vec2 g = vec2(q.x * n, q.y * t); float row = floor(g.y); g.x += .5 * mod(row, 2.); vec2 id = vec2(mod(floor(g.x), n), row), f = fract(g) - .5; float r = h1_(id + 3.), e = w * t;
    if (k < 4.) { float an = (r - .5) * 2.2 + (mod(id.x, 2.) - .5) * 1.6, cs = cos(an), sn = sin(an); vec2 v = mat2(cs, -sn, sn, cs) * f * 1.02; vec2 b = vec2(v.x, abs(v.y)); float lf = length(b + vec2(0., .36)) - .60, vein = min(abs(v.y) - .012, abs(fract(v.x * 7. - b.y * 5.) - .5) / 7. - .012); m = on_(lf, e) * (1. - .75 * on_(max(vein, lf + .035), e)); m = max(m, on_(abs(lf - .045) - .010, e) * .55); m = max(m, .85 * on_(length(f - vec2(.40, -.40) + r * .06) - .05, e)); m = mix(m, .42, far); }
    else { float big = k > 8. ? 1. : .62; f -= (vec2(r, h1_(id + 9.)) - .5) * .3; float an = atan(f.y, f.x) + r * 6., d = length(f); float pet = d - big * (.20 + .07 * abs(cos(an * 2.5))); m = on_(pet, e) * (1. - on_(d - big * .065, e)); float stem = max(abs(f.x + f.y * .5 - .02) - .014, abs(f.y + big * .36) - big * .14); m = max(m, on_(stem, e) * .7); if (k > 8. && r < .35) m = 0.; if (k < 8. && y < .388 && !arm) m = max(m, on_(abs(y - .378) - .003, w)); m = mix(m, .16, far); } }
  else if (k < 4.5) { float n = 26.; vec2 g = vec2(q.x * n, y * n / 1.2); g.x += .5 * mod(floor(g.y), 2.); vec2 f = abs(fract(g) - .5); float e = w * n; m = on_(f.x + f.y - .24, e) * (1. - on_(f.x + f.y - .10, e)); float b = min(abs(y - .438) - .0035, abs(y - .492) - .0025); vec2 h = abs(fract(vec2(q.x * 20., 0.)) - .5); m = max(m, on_(b, w)); if (y > .444 && y < .489) m = on_(abs((y - .466) / .021) + h.x * 2. - .85, .12); m = mix(m, .32, far * step(.49, y)); }  // woven gold diamonds and a border
  else if (k < 5.5) { float d = arm ? min(abs(u - .311) - .0030, abs(u - .299) - .0014) : min(min(abs(y - .386) - .0034, abs(y - .400) - .0015), max(max(abs(ax - .0215) - .0026, .800 - y), -z)); d = min(d, max(max(abs(y - .802) - .0026, ax - .024), -z)); m = on_(d, w); }           // fine trim
  else if (k < 6.5) { float sl = (y - .845) - (vCl.y + .17) * .23 / .225, tp = -.8 * sl; float d = 9.; if (z > -.01) { d = min(abs(.8 * sl + .020) - .012, abs(.8 * sl + .040) - .002); if (vCl.y > .03) d = min(d, 9.); } else { d = min(min(vCl.y - .044, .152 - vCl.y), y - .43); d = y < .73 || vCl.y > .03 ? d : 9.; } m = on_(d, w); if (z < -.01 && vCl.y < .03) m = on_(min(abs(y - .665), abs(y - .728)) - .003, w); vec2 g = vec2(vCl.y, y) * 26.; g.x += .5 * mod(floor(g.y), 2.); m = max(m, on_(length(fract(g) - .5) - .12, w * 26.) * .8 * (1. - far)); }
  else if (k < 8.5) { float hem = .588 - .062 * exp(-pow(ax / .085, 2.)) * smoothstep(0., .1, z), d = arm ? .322 - u : min(y - hem, z > 0. ? ax * 1.02 : 9.), t = arm ? q.x * 12. : (z > 0. && ax < y - hem ? y * 34. : q.x * 34.); float sc = d - .026 - .006 * abs(sin(t * 3.1416)); m = on_(sc, w); vec2 g = vec2(fract(t) - .5, (d - .016) * 34.); m *= 1. - .55 * on_(length(g) - .22, .1) * (1. - far); m = max(m, on_(abs(d - .040) - .0016, w)); if (!arm && z > 0. && d > .045 && y > .6) { vec2 f = vec2(ax - .085, y - .80) * 1.; float an = atan(f.y, f.x), r = length(f); m = max(m, on_(r - .018 - .007 * abs(cos(an * 2.5)), w) * (1. - on_(r - .006, w))); } } // embroidered edges
  else if (k > 44.5) m = arm ? on_(abs(u - .136) - .0008, w) : 0.;                                                                                         // school shirt: the stitched line of the wide sleeve hem
  else if (k > 43.5) { float t = arm ? u * 21. : y * 21.; m = on_(abs(fract(t) - .5) - .21, w * 21.) * (arm ? 1. : step(.635, y)); }                      // even stripes
  else if (k > 42.5) { float x = abs(vCl.y - .074), low = .838 + x * .62; m = on_(min(abs(y - .9085), abs(y - .9035)) - .0007, w); m = max(m, on_(min(abs(x - .0325), abs(y - low - .0055)) - .0007, w) * step(y, .9035)); }   // pocket: two lines of stitching under the straight top, one round the point
  else if (k > 41.5) m = on_(abs(ax - .0115) - .0007, w);                                                                                                // the plain front band with its hidden buttons
  else if (k > 40.5) m = on_(max(abs(ax - .100) - .0012, -z), w) * step(y, .60) * .8;                                                            // pressed line of the long trousers
  else if (k > 39.5) { float an = abs(atan(vCl.y, z + .006)), e = .136 + .046 * pow(clamp(1. - abs(an - .50) / .36, 0., 1.), .85) - length(vCl.yzw - vec3(0., 1.075, -.006)); m = on_(abs(e - .006) - .0022, w); }   // PE collar: a thin white line along the edge
  else if (k > 38.5) { vec2 t = vec2(vCl.y, z); return vCl.y < 0. ? crest_(c, vec2((a + 1.06) * .200, y - .560), .040, vec2(dFdx(vCl.y) * .5 - dFdx(z) * .9, px_.y), vec2(dFdy(vCl.y) * .5 - dFdy(z) * .9, py_.y)) : c; }   // culottes: on the right hip
  else if (k > 37.5) { return z > 0. ? crest_(c, vCl.yz - vec2(.071, .992), .030, px_, py_) : c; }                                                                // shirt: on the left tip of the collar
  else if (k > 36.5) { float r_ = on_(vCl.y + .098 + .03 * exp(-pow((y - .86) / .16, 2.)), w), t_ = (vCl.x - 36.6) / .8, h_ = mix(on_(.5 - t_, max(fwidth(t_), .004) * .8), on_(.152 - ax, w), smoothstep(.885, .915, y)); m = max(r_, h_); c = mix(c, s, clamp(m, 0., 1.)); return z > 0. && !arm ? crest_(c, vCl.yz - vec2(.088, .920), .058, px_, py_) : c; }   // PE: white sleeves, white panel on the right side, crest on the left chest
  else if (k > 35.5) { vec2 v = vec2(z > 0. ? vCl.y : -vCl.y, y - .855); float ring = abs(length(vec2(max(abs(v.x - .030) - .006, 0.), max(abs(v.y) - .026, 0.))) - .022) - .0085, one = max(abs(v.x + .040) - .0095, abs(v.y) - .0565); m = max(on_(abs(abs(a) - 1.571) * .16 - .050, w), on_(min(ring, one), w)); }          // basketball: wide side panels and a number
  else if (k < 9.5) m = arm ? on_(abs(u - .135) - .009, w) : ax > .155 ? 0. : on_(abs(fract(vCl.y / .062) - .5) * .062 - .0145, w);     // broad stripes
  else if (k < 10.5) { float v = y - .745 - .022 * sin(a * 2. + .6); m = arm ? on_(.137 - u, w) : max(on_(abs(v - .012) - .020, w), on_(abs(v - .062) - .008, w)); }   // two white waves
  else if (k < 11.5) { float b = 0.; for (int i = 0; i < 3; i++) { float f = float(i), t = a * (2. + f) + f * 1.9 + (arm ? 3. : 0.), rg = abs(sin(t)) * .6 + abs(sin(t * 2.7 + f)) * .25 + n3_(vCl.yzw * 40.) * .16, h = arm ? .315 - u - .018 - .05 * rg * (1.2 - f * .3) : y - (.735 - f * .040) - .075 * rg * (1.1 - f * .2); float in_ = on_(h, w * 1.5), dep = clamp(-h / (arm ? .05 : .085), 0., 1.); b = mix(b, (.40 + .25 * f) * (1. - dep * .72) + .06, in_); } m = b * (.86 + .28 * n3_(vCl.yzw * 26.)); }   // ink mountains, one behind another, fading into mist
  else if (k < 12.5) { float v = vCl.y * .75 + y; m = arm ? on_(.128 - u, w) : max(on_(abs(v - .835) - .034, w), on_(abs(v - .762) - .011, w)); }              // a slanting band
  else if (k < 13.5) { bool rib = arm ? u > .288 : y < .632; float t = arm ? q.x * 30. : q.x * 80.; m = rib ? .55 + .45 * mix(sin(t * 6.28318), 0., far) : 0.; m *= .8; m = max(m, .7 * on_(arm ? abs(u - .286) - .002 : abs(y - .635) - .002, w)); }   // ribbed hem and cuffs
  else if (k < 14.5) { if (arm && u > .296) { m = 1.; s = vec3(.96, .93, .86); } else { float n = arm ? 3. : 9., t = arm ? n / .42 : n / 1.07; vec2 g = vec2(q.x * n, q.y * t); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float r = length(f), an = atan(f.y, f.x), e = w * t; m = max(on_(abs(r - .33) - .022, e), on_(r - .20 - .06 * cos(an * 6.), e) * (1. - on_(r - .07, e))) * .62; m = mix(m, .16, far); } }  // round woven medallions, turned-back cuffs
  else if (k < 16.5) { if (arm) m = on_(abs(u - .192) - .008, w); else if (z > 0.) { float d1 = abs((y - .86) - vCl.y * .92 * -1. - .02) - .009, d2 = abs((y - .86) - vCl.y * .92 - .02) - .009; m = max(on_(max(d1, vCl.y > -.02 ? -9. : -9.), w) * step(.0, vCl.y + .16), on_(d2, w) * step(vCl.y, .02)); } }        // crossed over at the front
  else if (k < 17.5) m = smoothstep(.52, .17, y) * .85 + on_(abs(y - .172) - .004, w) * .3;                                                            // colour fading to the hem
  else if (k < 18.5) m = on_(min(min(abs(ax - .118) - .0028, abs(ax - .130) - .0028), abs(ax - .142) - .0028), w);                       // stripes of rank
  else if (k < 19.5) m = max(on_(max(ax - .0055, -z), w), 0.);                                                                             // zip
  else if (k < 20.5) { float d = min(abs(y - .665) - .013, abs(y - .775) - .013); if (z > -.02) d = min(d, abs(ax - .118) - .0115); d = max(d, 0. - ax + .0); m = on_(d, w); float e = min(y - .618, 9.); m = max(m, on_(y - .617, w) * .8); }     // reflecting bands
  else if (k < 21.5) m = arm ? on_(abs(u - .142) - .0055, w) * .9 : 0.;                                                                       // a stripe near the edge of the sleeve
  else if (k < 22.5) m = max(arm ? on_(abs(u - .300) - .002, w) : on_(abs(y - .418) - .002, w), 0.);                                    // stitched edges
  else if (k < 23.5) m = on_(abs(fract((z > .10 && y < 1.0 ? y * 14. : a * 2.4 + 5.)) - .5) - .13, w * 10.);                                  // striped scarf
  else if (k < 24.5) { float d = dot(vec2(y - 1.0855, z), vec2(.98, .16)); m = on_(.0100 - d, w); }                                           // upper edge of a standing collar
  else if (k < 25.5) m = arm ? on_(min(abs(u - .193) - .0055, abs(u - .177) - .0015), w) : 0.;                                             // border on the sleeve
  else if (k < 26.5) { m = on_(min(abs(y - .140) - .013, abs(y - .164) - .0022), w); vec2 g = vec2(q.x * 34., y * 32.); g.x += .5 * mod(floor(g.y), 2.); m = max(m, on_(length(fract(g) - .5) - .11, w * 32.) * .8 * (1. - far) * step(.175, y)); }
  else if (k < 27.5) m = max(on_(max(abs(abs(vCl.y - .0) - .078) - .0016, -z), w) * step(.7, y), arm ? on_(abs(u - .292) - .0018, w) : 0.);   // double front
  else if (k < 28.5) m = on_(abs(fract(q.x * 46.) - .5) - .09, w * 46.) * .55 * (1. - far * .5);                                                           // apron stripes
  else if (k < 29.5) { float v = (y - .952) - ax * 1.35; m = z > 0. && !arm ? on_(abs(v) - .0075, w) * step(ax, .10) : arm ? on_(abs(u - .140) - .006, w) : 0.; }   // V neck and edges
  else if (k < 30.5) m = on_(min(y - .618, z > 0. ? abs(ax - .018 - .55 * max(y - .93, 0.)) - .004 : 9.), w);
  else if (k < 31.5) m = arm ? on_(abs(u - .139) - .010, w) : on_(abs(abs(a) - 1.571) * .16 - .018, w);
  else if (k < 32.5) m = on_(min(abs(y - .282) - .006, abs(y - .262) - .004), w);                                                           // bands on long socks
  else if (k < 33.5) m = on_(max(abs(z) - .012, .10 - ax), w);                                                                             // stripe on sports shorts
  else if (k < 34.5) { vec2 g = vec2(atan(vCl.y, z + .248) * 7.0, y * 42.); g.x += .5 * mod(floor(g.y), 2.); vec2 f = abs(fract(g) - .5); m = on_(.40 - max(f.x, f.y), w * 42.) * .75 * (1. - far * .5); }          // woven bamboo
  else { vec2 g = vec2(atan(z, o) * 3.2, u * 60.); m = on_(abs(fract(g.x + abs(fract(g.y) - .5) * 1.2) - .5) - .17, w * 60.); }                  // woven band
  return mix(c, s, clamp(m, 0., 1.));
}
`;

/* ---------- the rest of the outfit ---------- */
// arms stand a little further out beside wide clothes
export const WIDE = { oxford: .06, jumper: .08, cardigan: .08, blazer: .08, uniform: .06, baju: .15, kurta: .08, raincoat: .2, coat: .17, hoodie: .1, ink: .1, dress: .07, dance: .1, saree: .1, melayu: .05, tang: .08, chef: .05, kebaya: .03, engineer: .05, explorer: .05 };
// hair: which shape each choice uses (shapes in models/wear/h_*.glb; crop, swept, layer and hipony are in figures.glb), and where the tied part swings from
export const HAIRS = { crop: 'soft', short: 'short', fade: 'short', twoblock: 'neat', spiky: 'soft', wavyshort: 'soft', curly: 'curls', coily: 'curls', afro: 'curls', rows: 'short', neat: 'neat', swept: 'side', curtain: 'side', bun: 'bun', layer: 'layer', bob: 'bob', long: 'layer', wavy: 'layer', halfup: 'layer', hipony: 'hipony', pony: 'lowpony', twin: 'hipony', braid: 'twin', plait: 'plait' };
export const NEARHAIR = { soft: 'crop', short: 'crop', neat: 'crop', curls: 'crop', side: 'crop', bun: 'swept', bob: 'swept', lowpony: 'hipony', twin: 'hipony', plait: 'hipony' }; // until the file is here
export const TAILS = { lowpony: [0, .0829, -.2987], plait: [0, -.0376, -.2897], twin: [0, -.0651, -.1688] }, SWING = { lowpony: .5, plait: .45, twin: .4 };
const SHIN = { sandal: 1, boot: 1 };
export function feet(A, a, c, cover, low) {
  const long = low === 'trousers', dark = new T.Color(c.shoe).getHSL({}).l < .5, id = a.shoes, kit = a.outfit === 'football';
  if (id === 'sandal') { A('sandsole', mix(c.shoe, .25)); A('sandals', c.shoe); cover.legLow = -1; return; }
  if (id === 'boot') { A('boot', c.shoe, long ? { below: .125 } : {}); A('bootsole', mix(c.shoe, .45)); cover.legLow = .20; cover.slim = .265; return; }
  if (kit && !long && low !== 'jogger' && low !== 'long') { A('lsock', c.sock, { pat: 32, c2: c.top }); cover.legLow = .27; } else if (a.socks !== 'none') A('sock', long && dark ? mix(c.shoe, .2) : c.sock, long ? { below: .105 } : {}); else cover.legLow = .12;
  A('upper', c.shoe, long ? { below: .125 } : {}); A('sole', mix(c.shoe, .06, '#d8d2c6')); A('tongue', mix(c.shoe, .06));
  if (id === 'sneaker') { A('laces', dark ? '#fffaf0' : mix(c.shoe, .12, '#6a7480')); const k = lum(c.shoe) > .7 ? '#7d8fa3' : mix(c.shoe, .75, '#ffffff'); A('swoosh', k); A('heeltab', k); } else A('straps', mix(c.shoe, .03, '#ffffff'));
}
export function low(A, a, c, cover) {
  const l = lowOf(a), f = a.outfit, add0 = A; if (f !== 'pilot' && f !== 'uniform') A = (n, col, o = {}) => add0(n, col, { ...o, under: 1 }); // the waistband goes under the top
  if (l === 'none') { if (f === 'dress' || f === 'qipao') A('shorts', mix(c.top, .45), { thin: .022, coarse: 1 }); return l; }
  if (l === 'bermudas') { A('bermudas', BV.brown); A('bermpock', mix(BV.brown, .10)); if (f === 'uniform') A('bermbtn', mix(BV.brown, .35, '#e8c9a0')); cover.legTop = .37; return l; } if (l === 'culottes') { A('culottes', BV.brown); A('cuflap', BV.brown, { pat: 39, c2: BV.brown }); cover.legTop = .38; return l; }
  if (l === 'peshorts') { A('sshorts', BV.black); cover.legTop = .39; return l; } if (l === 'slacks') { A('trousers', BV.brown, { pat: 41, c2: mix(BV.brown, .45) }); cover.legTop = .12; cover.legLow = Math.min(cover.legLow, .1); return 'trousers'; }
  if (l === 'long') { A('lskirt', c.low, f === 'baju' ? { pat: 7, c2: other(c.low, .55) } : {}); cover.legTop = .16; } else if (l === 'sarong') { A('sarong', c.low, { pat: 3, c2: other(c.low, .6) }); cover.legTop = .16; }
  else if (l === 'sshorts') { A('sshorts', c.low, { pat: 33, c2: other(c.low, .6) }); cover.legTop = .39; } else if (l === 'skirt') { A('skirt', c.low); cover.legTop = .39; A('shorts', mix(c.low, .4), { thin: .022, coarse: 1 }); } // always shorts under a skirt
  else { A(l, f === 'guard' ? '#202b4b' : c.low); if (l === 'trousers') { cover.legTop = .12; cover.legLow = Math.min(cover.legLow, .1); } } return l;
}
export function bags(A, a, c) {
  const b = c.bag; if (a.bag === 'pack') { A('pack', b, { ride: 'back' }); A('packstraps', mix(b, .12), { ride: 1 }); }
  if (a.bag === 'sling') { A('slingstrap', mix(b, .3), { ride: 1 }); A('slingbag', b, { ride: 'side' }); A('slingflap', mix(b, .13), { ride: 'side' }); }
  if (a.bag === 'basket') { A('basket', '#d8ac64', { ride: 'back', pat: 34, c2: '#a87835' }); A('packstraps', '#9a6b3c', { ride: 1 }); } if (a.bag === 'drum') { A('drum', '#c8402f', { ride: 'back' }); A('drumskin', '#f7e7c6', { ride: 'back' }); A('drumstuds', GOLD, { ride: 'back' }); A('packstraps', '#8e2f26', { ride: 1 }); }
}
export function small(A, a) {
  if (a.watch === 'classic') { A('wstrap', '#6b4632'); A('wdial', '#d9b45a'); A('wface', '#fffdf6'); A('whands', '#2c2f3a'); } if (a.watch === 'digital') { A('wstrap', '#2f3542'); A('wdigi', '#3d4557'); A('wdface', '#bfe0d2'); } if (a.watch === 'band') A('wstrap', '#e2604d', { pat: 35, c2: '#f7d774' });
  const B = { smile: ['#f6c945', '#4a352c'], star: ['#3f6fa8', '#ffd95e'], book: ['#e2604d', '#fffaf0'], leaf: ['#fff3d9', '#4d9a57'], drop: ['#fffaf0', '#2f6f8f'] }[a.badge]; if (B) { A('bdg', B[0], { ride: 1 }); A('bdg_' + a.badge, B[1], { ride: 1 }); }
}
// everything a figure needs, as file names; for loading before it is shown
export const NEEDFOR = parts => [...new Set(parts.map(fileOf).filter(Boolean))];
