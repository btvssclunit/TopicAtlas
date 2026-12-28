// Rooms feel like rooms: the camera never leaves them, so no wall has to vanish, and a ceiling closes the top.
// A place says what its room is with room(): { x0, x1, z0, z1, y0, h, own } in world metres (own: it has a ceiling already); null = open air.
import { T, G, Paint, MAT } from './core.js?v=12282336';
const lids = new WeakMap(); // one for each room, inside the room's own group, so it comes and goes with it
function lid(r) { // seen from below only, so it can never stand between the camera and the student
  const k = r.g; if (lids.has(k)) return lids.get(k); const w = r.x1 - r.x0, d = r.z1 - r.z0, g = new T.Group(), top = new T.Mesh(new T.PlaneGeometry(w + .4, d + .4).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#f4ead6' })), p = new Paint(), nx = Math.max(1, Math.round(w / 5)), nz = Math.max(1, Math.round(d / 5));
  if (!r.plain) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) p.add(G.cyl(1, 1, 24), '#fff3d2', [((i + .5) / nx - .5) * w, -.05, ((j + .5) / nz - .5) * d], { s: [.42, .05, .42], j: 0 });
  g.add(top); if (p.p.length) g.add(p.mesh(MAT.glow, false)); g.position.set((r.x0 + r.x1) / 2 - r.g.position.x, r.y0 + r.h - r.g.position.y, (r.z0 + r.z1) / 2 - r.g.position.z); g.traverse(o => { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; }); r.g.add(g); lids.set(k, g); return g;
}
export function indoors(r, p, look, tall) { // p: the camera's place, moved into the room
  if (!r) return; if (!r.own) lid(r);
  const m = .4, x = Math.min(Math.max(p.x, r.x0 + m), r.x1 - m), z = Math.min(Math.max(p.z, r.z0 + m), r.z1 - m), was = Math.hypot(p.x - look.x, p.z - look.z), now = Math.hypot(x - look.x, z - look.z);
  p.x = x; p.z = z; const hi = r.y0 + r.h - .45; if (now < Math.min(was - .3, 2.6)) p.y = Math.max(p.y, look.y + (tall ? 1.2 : 1) * (1 - now / 2.6)); /* back against a wall: look down over the head */ p.y = Math.min(p.y, hi);
}
