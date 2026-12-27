// Paints the pictures of the ground beside the game, so that the rest of the world can be built at the same time (see paintAside in kept.js).
import * as W from './world.js?v=12272256';
onmessage = async e => { // building plots, places and other lists as the game itself has them: other files add to them while they load
  for (const [k, v] of Object.entries(e.data)) { const o = W[k]; if (Array.isArray(o)) o.splice(0, o.length, ...v); else { for (const q in o) delete o[q]; Object.assign(o, v); } }
  W.buildFields(); await W.buildTextures(); const o = W.landOut(); postMessage(o, Object.values(o).map(a => a.buffer));
};
