// Who can I talk to? A small speech bubble floats over everyone who has something to say: coral with three dots = not talked yet, small and pale = talked before.
// The nearest one grows and gets a ring at their feet. Background people never have a bubble.
import { T, bendAt } from './core.js?v=12270739';
const FAR = 17, POOL = 6;
export function initTalkers({ scene, npcs, pos, W, S, calm, badge, open }) {
  const draw = (fill, dot, edge) => { const c = document.createElement('canvas'); c.width = 128; c.height = 112; const g = c.getContext('2d'); g.lineJoin = 'round'; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 112, 72, 34) : g.rect(8, 8, 112, 72); g.moveTo(48, 78); g.lineTo(60, 104); g.lineTo(76, 78); g.closePath(); g.strokeStyle = edge; g.lineWidth = 8; g.stroke(); g.fillStyle = fill; g.fill(); g.fillStyle = dot; for (const x of [38, 64, 90]) { g.beginPath(); g.arc(x, 44, 8, 0, 7); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const fresh = draw('#e2604d', '#fffaf0', '#fffaf0'), old = draw('#fffaf0', '#b9a58d', '#d9c9b0');
  const pool = Array.from({ length: POOL }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: fresh, fog: false, transparent: true, depthWrite: false })); s.visible = false; s.k = 0; scene.add(s); return s; });
  const ring = new T.Mesh(new T.RingGeometry(.5, .62, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#e2604d', transparent: true, opacity: .85, depthWrite: false, fog: false })); ring.visible = false; scene.add(ring);
  let list = [], wait = 0; const met = n => (S.heard[n.id] || []).includes(n.i);
  return { get list() { return list; }, ring, pool, met,
    update(dt, time, near, on) {
      if ((wait -= dt) < 0) { wait = .25; list = on ? npcs.filter(n => n.p && n.p.root.visible && !n.home && !badge(n)).map(n => [Math.hypot(n.x - pos.x, n.z - pos.z), n]).filter(a => a[0] < FAR).sort((a, b) => a[0] - b[0]).slice(0, POOL).map(a => a[1]) : []; }
      pool.forEach((s, i) => { const n = on ? list[i] : null; s.visible = !!n; if (!n) return; const m = met(n), me = near === n; s.material.map = m ? old : fresh; s.material.opacity = m && !me ? .8 : 1; const w = me ? .86 : m ? .42 : .6, y = n.v.g === 'c' ? 1.72 : 2.16; s.k += (w - s.k) * (1 - Math.exp(-dt * 10)); s.scale.set(s.k, s.k * .875, 1); s.position.set(n.x, (n.a?.lift ? n.a.lift + .45 : W.floorAt(n.x, n.z)) + y + s.k * .2 + (calm || m ? 0 : Math.sin(time * 2.4 + i) * .05) - bendAt(n.x, n.z), n.z); });
      const n = on && near; ring.visible = !!n; if (n) { ring.position.set(n.x, W.floorAt(n.x, n.z) + .06 - bendAt(n.x, n.z), n.z); const k = calm ? 1 : 1 + Math.sin(time * 4) * .06; ring.scale.set(k, 1, k); }
    } };
}
