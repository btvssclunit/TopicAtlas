// 云帆, the player: a boy or a girl on one shared body (models/yunfan.glb), with a face of their own (face2.js).
export const TOWN_LIKE_YUNFAN = true; // everybody in the town has 云帆's body and face for now (owner, 27 Dec 2026); false: the town's own figures again
export const YUNFAN_MODEL = true; // false: the player is an ordinary figure again, as before. The same happens by itself if the file cannot be loaded
// The two faces to begin with, as in the approved drawings; eyes and brows can be changed in the wardrobe (avatar.eyeStyle 0 to 5, avatar.browStyle 0 to 3)
// browGap: how far the brows sit above the eyes, middle to middle, in hundredths of the head height
export const YUNFAN = { boy: { eye: 0, plain: 1, brow: 0, mouth: 0, browGap: 15.9 }, girl: { eye: 0, brow: 1, mouth: 1, browGap: 16.3 } };
// a fresh, pink skin instead of a yellow one: every tone of the game keeps its depth
export const pinkSkin = c => { const h = c.getHSL({}); return c.setRGB(c.r * 1.03, c.g * YP[0], c.b * YP[1]); }; const YP = [1.05, 1.24];
export const YHAIR = { crop: 'ycrop', bob: 'ybob' }, YHAIR2 = { bun: 'ytopbun', perm: 'yelderd', layers: 'yelderb', loops: 'yloops', pigs: 'ypigs', twin: 'ypigs', pony: 'yponylow', hipony: 'yponyhigh', short: 'ycropman', neat: 'ycropman', fade: 'ycropman', swept: 'ysideman', curtain: 'ysideman', twoblock: 'ysideman', bald: 'ybaldman' }, YNEAR = { perm: 'curly', layers: 'bob', loops: 'twin', pigs: 'twin', bald: 'short' }; /* YHAIR2: made for this head too, in models/yunfan_hair.glb, fetched when somebody wears one; YNEAR: what is worn far away or until the file is here */ // hairstyles made for this head; the others are carried over from the common ones
export const YHAIRC = '#6b4c40'; // warm dark brown as it looks in the drawing, after the game's light
export const YHEAD = 1.105; // size of the head: with it the head is about a third of the whole height, as in the concept art
