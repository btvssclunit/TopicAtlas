// The right clothes for the place, as in The Sims: the clothes change at the door and change back outside. The student's own choice (S.avatar) is never touched.
// To add a place: one line in RULE and one in where() of js/main.js.
import { SCHOOL, bottomsFor } from './dresscode.js?v=12300157';
const SMART = ['dress', 'qipao', 'cheong', 'tang', 'baju', 'kebaya', 'melayu', 'kurta', 'saree', 'batik'], LONG = ['trousers', 'slacks', 'long'];
const RULE = {
  school: { ok: a => /^(uniform|pe)$/.test(a.outfit), wear: who => ({ outfit: 'uniform', topC: 0, bottom: SCHOOL[who][0], lowC: 18, shoes: 'school', shoeC: 0, socks: 'ankle', sockC: 0 }), say: ['换上校服', '上学要穿校服。离开学校，就换回刚才的衣服。'], no: ['在学校要穿校服', '离开学校以后，就可以穿这件衣服。'] },
  wedding: { ok: a => SMART.includes(a.outfit) || a.outfit === 'polo' && LONG.includes(a.bottom), wear: who => ({ ...(who === 'g' ? { outfit: 'dress', topC: 3, bottom: bottomsFor('g', 'dress')[0] } : { outfit: 'polo', topC: 6, bottom: 'trousers', lowC: 14 }), shoes: 'school', shoeC: 0, bag: 'none', badge: 'none' }), say: ['换上整齐的衣服', '去喝喜酒，要穿得整齐。也可以自己换一套。'], no: ['喝喜酒，要穿得整齐', '离开酒店以后，就可以穿这件衣服。'] }
};
export function initOccasion({ where, who, avatar, dress, toast, busy }) {
  let mum = 0, at = '', on = false, t = 0, wait = 0, note = null;
  const rule = () => RULE[at], need = () => !!rule() && !rule().ok(avatar());
  return {
    // what is worn now: the student's own look, with other clothes over it where the place asks for them
    worn: a => on && rule() ? { ...a, ...rule().wear(who()) } : a,
    // the wardrobe was used: a suitable choice is worn at once, another one waits until the student is outside
    chose() { if (!at) return; const n = need(); if (n) toast(...rule().no); on = n; },
    update(dt) { if (note && (wait -= dt) < 0 && !busy()) { toast(...note, 4200); note = null; } if ((t -= dt) > 0) return; t = .25; const w = where() || ''; if (w === at || busy()) return; at = w; const n = need(); note = null; if (n && mum) mum = 0; else if (n) { note = rule().say; wait = w === 'wedding' ? 5.6 : .4; } if (n !== on || n) { on = n; dress(); } },
    quiet() { mum = 1; }, get at() { return at; }, get on() { return on; }
  };
}
