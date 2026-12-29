// Who may wear what. One table for the wardrobe, its pictures, 随机, 撤销, saved outfits, old saves, the start card and every townsperson.
// who: 'b' or 'g'. Nothing that is not allowed is ever listed. Change a rule here and it changes everywhere.
const GIRL = ['qipao', 'saree', 'kebaya', 'baju', 'cheong', 'dress', 'dance'], BOY = ['melayu', 'kurta', 'tang']; // clothes cut for women, clothes cut for men; every other top is for both
export const SCHOOL = { b: ['bermudas', 'slacks'], g: ['culottes'] }; // brown school bottoms, the usual one first. Girls: culottes only (owner's decision, 27 Dec 2026)
const FIXED = { baju: 'long', kebaya: 'long', saree: 'long', qipao: 'long', dress: 'skirt', dance: 'skirt', melayu: 'trousers', football: 'shorts', basket: 'shorts' }; // these come with their own lower half
const LONGS = ['kurta', 'tang', 'chef', 'garden', 'nurse', 'engineer', 'pilot', 'station', 'coat', 'ink'], CASUAL = { b: ['shorts', 'trousers', 'jogger'], g: ['shorts', 'trousers', 'jogger', 'skirt'] };
const BROWN = ['bermudas', 'slacks', 'culottes'], SHORTISH = { shorts: 1, bermudas: 1, peshorts: 1, skirt: 1, culottes: 1 };
export const topOk = (who, top) => !(who === 'b' ? GIRL : BOY).includes(top);
export const bottomsFor = (who, top) => top === 'uniform' ? SCHOOL[who] : top === 'pe' ? ['peshorts', ...SCHOOL[who]] : FIXED[top] ? [FIXED[top]] : LONGS.includes(top) ? ['trousers'] : /^(camp|explorer)$/.test(top) ? ['shorts', 'trousers'] : CASUAL[who];
export const allowed = (who, top, bottom) => topOk(who, top) && bottomsFor(who, top).includes(bottom);
export const casual = who => CASUAL[who], whole = top => top in FIXED, dyed = (slot, v) => slot === 'topC' ? !/^(uniform|pe)$/.test(v) : !/^(bermudas|slacks|culottes|peshorts)$/.test(v); // dyed: may its colour be changed
export const itemOk = (who, slot, v) => slot === 'outfit' ? topOk(who, v) : slot === 'bottom' ? (BROWN.includes(v) ? SCHOOL[who].includes(v) : v === 'peshorts' || CASUAL[who].includes(v)) : true;
const SWAP = { b: { baju: 'kurta', kebaya: 'melayu', saree: 'kurta', qipao: 'tang', cheong: 'tang', dress: 'tee', dance: 'tee' }, g: { melayu: 'baju', kurta: 'saree', tang: 'cheong' } };
// the nearest top this person may wear; has(top): is it owned
export const swapTop = (who, top, has = () => true) => { if (topOk(who, top)) return top; const t = SWAP[who][top]; return has(t) ? t : { b: 'kurta', g: 'baju' }[who]; };
// the nearest allowed bottom: long stays long, short stays short
export function bottomFor(who, top, bottom) { const L = bottomsFor(who, top); if (L.includes(bottom)) return bottom; const s = !!SHORTISH[bottom]; return L.find(b => !!SHORTISH[b] === s) || L[0]; }
// THE LAUNCH LIST (owner, 27 Dec 2026: start small, one look for all, add slowly). These things are made but not shown in the wardrobe yet.
// To show one, take its name out of this table; nothing else needs to change. Townspeople may still wear them.
// A student who had paid for a hidden thing gets the coins back and wears the nearest shown one (NEAR below).
export const HIDDEN = {
  outfit: 'sports cheong camp raincoat national batik kebaya football basket shuttle dance chef garden nurse engineer pilot station coat explorer ink',
  shoes: 'boot', bag: 'basket drum', hold: 'book umbrella football basketball racket brush fan lantern',
  hair: 'curly fade twoblock spiky curtain wavyshort neat coily afro layer long wavy halfup twin bun braid plait rows'
};
export const hidden = (slot, v) => !!HIDDEN[slot] && HIDDEN[slot].split(' ').includes(v);
const NEAR = { outfit: { hoodie: 'tee', dress: 'tee', baju: 'polo', kurta: 'polo', melayu: 'polo', tang: 'polo', saree: 'polo', qipao: 'polo', raglan: 'stripe', sports: 'tee', national: 'tee', football: 'tee', basket: 'tee', shuttle: 'tee', cheong: 'polo', camp: 'polo', batik: 'polo', chef: 'polo', garden: 'polo', nurse: 'polo', engineer: 'polo', pilot: 'polo', station: 'polo', raincoat: 'tee', coat: 'tee', explorer: 'tee', ink: 'tee', kebaya: 'polo', dance: 'tee' }, shoes: { boot: 'sneaker' }, bag: { basket: 'pack', drum: 'sling' } };
export const nearest = o => { const a = { ...o }; for (const k in HIDDEN) if (hidden(k, a[k]) && k !== 'hair') a[k] = NEAR[k]?.[a[k]] || 'none'; return a; };
// hair that keeps the school rules. Boys: short fringe with bare forehead above the eyebrows, short sides and back, off the ears and the collar. Girls: off the face, long hair tied, nothing hanging before the ears. Anything else becomes the nearest of these
const SAFE = { b: ['crop', 'swept', 'curly', 'short', 'neat'], g: ['bob', 'hipony', 'pony', 'plait', 'braid', 'bun'] }; // the first is the usual one: boys the short crop, girls the short bob (owner's choice, 27 Dec 2026)
const TOWN = { b: ['crop', 'swept', 'curly', 'short'], g: ['bob', 'hipony', 'pony'] };
export const HAIR_OK = { b: SAFE.b.filter(h => !hidden('hair', h)), g: SAFE.g.filter(h => !hidden('hair', h)) };
const NEAREST = { b: { curtain: 'swept', wavyshort: 'curly', coily: 'curly', afro: 'curly' }, g: { bun: 'hipony', halfup: 'hipony', twin: 'hipony', layer: 'pony', long: 'pony', wavy: 'pony', plait: 'pony', braid: 'pony', rows: 'pony', short: 'bob', crop: 'bob', neat: 'bob' } }; // all others: the first of the list
export const schoolHair = (who, hair) => HAIR_OK[who].includes(hair) ? hair : HAIR_OK[who].includes(NEAREST[who][hair]) ? NEAREST[who][hair] : HAIR_OK[who][0];
// returns the same avatar, made legal. The top decides; school things keep their own colours
export function fix(a, has) {
  const who = a.who === 'g' ? 'g' : 'b', t = swapTop(who, a.outfit, has); a.outfit = t; const b = bottomFor(who, t, a.bottom); if (b !== a.bottom) { if (BROWN.includes(a.bottom) || a.bottom === 'peshorts' || a.lowC === 18) a.lowC = 14; a.bottom = b; }
  if (t === 'uniform') a.topC = 0; if (t === 'pe') a.topC = 19; if (BROWN.includes(b)) a.lowC = 18; if (b === 'peshorts') a.lowC = 16; return a; }
// townspeople: the same tops for the same people, the school uniform with its brown bottoms, no skirts on boys and men
export function fixPerson(a, fem, h = 0) {
  const who = a.who || (fem == null ? null : fem ? 'g' : 'b'); if (who && !topOk(who, a.outfit)) { const t = a.outfit === 'baju' ? 'melayu' : swapTop(who, a.outfit); if (t === 'melayu') a.lowC = a.topC; if (t === 'kurta') a.bottom = 'trousers'; a.outfit = t; }
  if (a.outfit === 'uniform' || a.outfit === 'pe') { if (who) a.hair = TOWN[who].includes(a.hair) ? a.hair : NEAREST[who][a.hair] || TOWN[who][0]; /* schoolmates keep all their hairstyles */ const g = who ? who === 'g' : a.bottom === 'skirt'; if (a.outfit === 'pe') { if (!BROWN.includes(a.bottom) || (who && !SCHOOL[who].includes(a.bottom))) a.bottom = 'peshorts'; if (!a.unshod) { a.shoes = 'sneaker'; a.shoeC = 0; a.socks = 'ankle'; a.sockC = 0; } /* white shoes and socks, like 云帆's; none inside a home */ } else a.bottom = g ? 'culottes' : a.bottom === 'shorts' || (a.bottom !== 'slacks' && h % 5 < 2) ? 'bermudas' : a.bottom === 'bermudas' ? 'bermudas' : 'slacks'; }
  else if (who === 'b' && /^(skirt|long|culottes)$/.test(a.bottom)) a.bottom = 'trousers'; return modest(a); }
// with a tudong only the face and the hands are seen (owner, 27 Dec 2026): long sleeves (inner sleeves under a short-sleeved uniform, see figure.js), skirt or trousers to the ankle, socks and closed shoes
export function modest(a) { if (a.hat !== 'scarf') return a; if (/^(dress|qipao|saree|dance|basket|cheong|kurta|uniform|pe)$/.test(a.outfit)) a.outfit = 'baju'; if (a.outfit === 'baju' || a.outfit === 'kebaya') a.bottom = 'long'; else if (a.bottom !== 'long') a.bottom = 'trousers'; if (!a.unshod) { a.shoes = 'sneaker'; a.socks = 'ankle'; a.sockC = a.lowC; } return a; }
