// The people who happen to be at the places by the bay (js/farstage.js). They are scenes of js/life.js, so they sit, talk, take photos and leave with the hour and the rain like the people of the town.
// They stand in the picture only: nothing here is a conversation, a word or a task.
import { STAGES } from './farstage.js?v=12270627';
const PI = Math.PI, FY = 1;
export const bayLife = ({ stu, cast }) => {
  const old = (n, g, o) => cast(n, g === 'm' ? 'om' : 'of', o), kid = (n, skin, hair, topC, o) => cast(n, 'c', { skin, hair, topC, outfit: 'tee', bottom: 'shorts', bag: 'none', ...o }), tee = (n, g, skin, hair, topC, o) => cast(n, g, { skin, hair, topC, outfit: 'tee', bottom: 'shorts', shoes: 'sneaker', ...o });
  // one person: place on the stage, where they look (0 = towards the road, PI = towards the water of the other stages), what they do
  const on = id => { const s = STAGES[id]; return (c, x, z, yaw, act, o = {}) => ({ c, at: [s.ox + x, z], y: FY + (s.rise?.(x, z) || 0), yaw, act, in: 1, ...o }); }, way = (id, L) => L.map(([x, z]) => [STAGES[id].ox + x, z]);
  const m = on('s1u3'), step = (c, row, z, act, o) => ({ ...m(c, -14.3 - row * .9, z, PI / 2, act, o), y: FY + row * .32, seat: .33 });
  return [
    /* 鱼尾狮公园 */
    { id: 'ml_family', when: 'MDAE', who: [m(cast('拍照的爸爸', 'm', { skin: 3, topC: 7, outfit: 'polo' }), -4.7, 9.6, PI + .12, 'photo', { hold: 'phone' }), m(cast('来玩的妈妈', 'f', { skin: 3, hair: 'bob', topC: 4 }), -5.2, 6.2, .1, 'handR'), m(kid('来玩的妹妹', 3, 'twin', 10), -4.5, 6.4, 0, 'vsign'), m(kid('来玩的弟弟', 3, 'crop', 3), -3.8, 6.2, -.2, 'vsign')] },
    { id: 'ml_wefie', when: 'DAEN', who: [m(tee('自拍的姐姐', 'f', 5, 'wavy', 9, { bag: 'sling' }), 9.8, 6.5, .75, 'selfie', { hold: 'phone' }), m(tee('自拍的哥哥', 'm', 5, 'crop', 5), 10.5, 6.2, .6, 'vsign')] },
    { id: 'ml_pier', when: 'MDAEN', who: [m(old('看喷水的公公', 'm', { skin: 1, topC: 0, outfit: 'polo' }), 16.2, 6.3, -2.3, 'point'), m(kid('看喷水的孙子', 1, 'short', 8), 16.9, 6.6, -2.2, 'listen')] },
    { id: 'ml_cam', when: 'MDAE', who: [m(cast('带相机的游客', 'f', { skin: 0, hair: 'pony', topC: 2, outfit: 'tee', bottom: 'shorts', bag: 'pack', bagC: 3 }), 17.7, 9.4, -2.15, 'photo', { hold: ['camera'] })] },
    { id: 'ml_steps', when: 'MDAE', who: [step(tee('坐着聊天的朋友甲', 'f', 4, 'long', 6), 1, -4.3, 'sittalk'), step(tee('坐着聊天的朋友乙', 'm', 2, 'swept', 3), 1, -3.4, 'sitread', { hold: 'map' }), step(old('歇脚的婆婆', 'f', { skin: 2, topC: 9 }), 0, 4.1, 'sittalk'), step(old('歇脚的伯伯', 'm', { skin: 2, topC: 5, outfit: 'polo' }), 0, 5, 'handrest'), step(stu('画画的学生', 'f', 1, 'braid', 'none'), 2, 2.8, 'sitwrite', { hold: ['notes', 'pen'] })] },
    { id: 'ml_cub', when: 'DAE', who: [m(kid('小鱼尾狮前的孩子', 6, 'curly', 1), -9.5, -5.1, -PI / 2, 'vsign'), m(cast('小鱼尾狮前的妈妈', 'f', { skin: 6, hair: 'bun', topC: 11 }), -12.1, -5.5, PI / 2, 'crouchphoto', { hold: 'phone' })] },
    { id: 'ml_tour', when: 'MDA', who: [m(cast('导览员', 'f', { skin: 4, hair: 'bob', topC: 1, outfit: 'polo', bag: 'sling' }), -5.6, -11.2, PI, 'point'), m(cast('外国游客甲', 'm', { skin: 0, hair: 'crop', topC: 8, bottom: 'shorts' }), -6.6, -13.4, .3, 'photo', { hold: 'phone' }), m(cast('外国游客乙', 'f', { skin: 0, hair: 'wavy', topC: 10 }), -5.6, -13.8, 0, 'listen'), m(cast('外国游客丙', 'm', { skin: 7, hair: 'crop', topC: 2, outfit: 'polo' }), -4.6, -13.4, -.3, 'listen')] },
    { id: 'ml_ice', when: 'DAE', who: [m(old('卖冰淇淋的伯伯', 'm', { skin: 3, topC: 0, outfit: 'polo' }), -15.4, 19.4, 0, 'serve'), m(kid('买冰淇淋的孩子', 4, 'bob', 6), -15, 22.3, PI, 'point'), m(cast('买冰淇淋的爸爸', 'm', { skin: 4, topC: 7, outfit: 'polo' }), -15.9, 22.5, PI, 'talk')] },
    { id: 'ml_stroll', when: 'MDAEN', way: way('s1u3', [[-3.5, 22], [-8.4, 18.4], [-7.6, 9], [-8, 2], [-10.6, -8], [-9, -20]]), v: .8, who: [{ c: cast('散步的爸爸', 'm', { skin: 1, topC: 5, outfit: 'polo' }), side: -.42 }, { c: cast('散步的妈妈', 'f', { skin: 1, hair: 'pony', topC: 9 }), side: .42 }, { c: kid('散步的孩子', 1, 'short', 3), side: 0, back: .95 }] },
    { id: 'ml_night', when: 'EN', who: [step(tee('看夜景的姐姐', 'f', 2, 'bob', 4), 3, -2.6, 'sittalk'), step(tee('看夜景的哥哥', 'm', 2, 'short', 8), 3, -1.8, 'sit')] }
  ];
};
