// 为什么华人喜欢“圆”？ also looks for clues in two places that were here before: 牛车水 (js/heritage.js) and 云帆的家 (js/home.js).
// Neither file is changed. This reads where their people and things stand and hands them to js/quests.js in the shape { on, at, who, go }.
import { T, G, Paint, MAT } from './core.js?v=12291036';
const FONT = '"Noto Sans SC","PingFang SC",sans-serif', BOARD = [4.62, -1.7]; // in the middle of the front of 饼家, facing the street: 1.2 m stays free on both sides
export function roundLinks({ heritage, home, chinatown, goHome }) {
  let made = null;
  // one small panel about cake moulds, put up again on each visit because the street is thrown away on leaving
  function panel(R) { made = R; const c = document.createElement('canvas'); c.width = 512; c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#fff6e4'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#a3392f'; g.fillRect(0, 0, 512, 132); g.fillStyle = '#ffe9ab'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 72px ${FONT}`; g.fillText('饼模的故事', 256, 70);
    g.fillStyle = '#b98452'; g.beginPath(); g.arc(256, 310, 138, 0, 7); g.fill(); g.fillStyle = '#8a5a3c'; g.beginPath(); g.arc(256, 310, 112, 0, 7); g.fill(); g.strokeStyle = '#d9aa74'; g.lineWidth = 9; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.arc(256 + Math.cos(a) * 62, 310 + Math.sin(a) * 62, 30, 0, 7); g.stroke(); } g.beginPath(); g.arc(256, 310, 30, 0, 7); g.stroke(); g.fillStyle = '#c9b190'; for (let i = 0; i < 3; i++) g.fillRect(86, 492 + i * 42, i > 1 ? 210 : 340, 14);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const o = new T.Group(), p = new Paint(), m = new T.Mesh(new T.PlaneGeometry(.78, .975), new T.MeshBasicMaterial({ map: t })); for (const s of [-1, 1]) p.cyl('#6f3a2a', s * .36, 0, -.05, .035, .035, 1.2, {}, 8); p.add(G.rbox(.88, 1.07, .05, .02), '#8a5a3c', [0, 1.42, -.035]); m.position.set(0, 1.42, .002); o.add(p.mesh(MAT.solid), m); o.position.set(BOARD[0], 0, BOARD[1]); o.rotation.y = -Math.PI / 2; R.g.add(o); R.rounds.push([BOARD[0], BOARD[1], .4]); }
  const link = (here, X, list, at, go) => { const t = X.test, on = !!t && t.here === here, who = {}, P = {}, g = on ? (here === 'home' ? t.flat : t.R)?.g : null, ox = g?.position.x || 0, oz = g?.position.z || 0;
    if (g) { for (const k in at) P[k] = [ox + at[k][0], oz + at[k][1], at[k][2]]; for (const n of t.people || []) if (list[n.id] && n.p) { P[list[n.id]] = [ox + n.x, oz + n.z, 2.4]; who[list[n.id]] = { p: n.p }; } } return { on: !!g, at: P, who, go }; };
  return id => {
    if (id === 'chinatown') { const t = heritage.test; if (t?.here === id && t.R && t.R !== made) panel(t.R); return link(id, heritage, { uncle: 'uncle' }, { r_mould: [3.5, BOARD[1], 1.7], l: [0, 5.4, 2.8] }, chinatown); }
    if (id === 'house') return link('home', home, { po: 'granny' }, { h: [-3.82, 2.25, 1.7] }, goHome);
    return null; };
}
// is today between `days` before festival a and the end of festival b? Dates: data/seasons.json; ?date=2027-01-25 tries another day, as js/seasons.js does
export function seasonNear(list, a, days, b, now = new URLSearchParams(location.search).get('date')) {
  const D = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }, n = new Date(), t = /^\d{4}-\d\d-\d\d$/.test(now || '') ? D(now) : Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5, of = id => (list.find(s => s.id === id)?.dates || []).map(d => D(Array.isArray(d) ? d[0] : d));
  return of(a).some(x => t >= x - days && t <= Math.min(...of(b).filter(y => y >= x))); }
