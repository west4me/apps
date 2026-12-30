// Dale, the neighbor: an invented person, a retired troller who knew the great-aunt. Shapes, movement and words; the rules are in fall.js.
import * as THREE from './three.module.min.js';
import { Heap } from './cabin.js?v=7';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const SKIN = [.34, .19, .125], WOOL = [.085, .086, .086], PANT = [.05, .062, .075], BOOT = [.085, .06, .035], CAP = [.05, .11, .15], HAIR = [.42, .41, .39];
export function buildDale(mats) {
  const G = new THREE.Group(), part = (x, y, z, f, up = G) => { const g = new THREE.Group(), h = new Heap(); f(h); g.add(h.mesh(mats.flat)); g.position.set(x, y, z); up.add(g); return g; }, cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 14, 10).scale(x, y, z);
  // hips and chest: a grey wool halibut jacket over dark work pants
  const hip = G.hip = part(0, .93, 0, h => { h.put(ball(.17, 1.02, .72, .78), PANT); h.put(cyl(.172, .182, .15, 16).scale(1, 1, .76), WOOL, 0, .09, 0); });
  const chest = G.chest = part(0, .12, 0, h => { h.put(cyl(.195, .172, .36, 16).scale(1.02, 1, .7), WOOL, 0, .17, 0); h.put(ball(.2, 1.06, .52, .7), WOOL, 0, .345, 0); h.box(.012, .4, .012, [.04, .04, .04], 0, .17, .134); for (let i = 0; i < 4; i++) h.put(cyl(.011, .011, .008, 8), [.3, .27, .2], .022, .03 + i * .1, .142, Math.PI / 2); for (const e of [-1, 1]) h.box(.1, .09, .012, [.07, .071, .071], e * .09, .07, .128); h.put(new THREE.TorusGeometry(.075, .028, 8, 16), [.075, .076, .076], 0, .44, .005, Math.PI / 2 - .15); }, hip);
  const head = G.head = part(0, .49, 0, h => {
    h.put(cyl(.052, .06, .12), SKIN, 0, 0, 0); h.put(ball(.1, .82, 1.12, .95), SKIN, 0, .13, .012); h.put(ball(.068, .95, .62, .9), SKIN, 0, .065, .035); h.put(new THREE.ConeGeometry(.019, .05, 7), [.45, .22, .15], 0, .125, .112, -.25); h.put(ball(.013), [.45, .22, .15], 0, .108, .116);
    for (const e of [-1, 1]) { h.put(ball(.0135, 1.25, .85, .7), [.6, .58, .54], e * .034, .15, .092); h.put(ball(.0068), [.04, .06, .075], e * .034, .15, .1025); h.put(ball(.016, 1.25, .38, .7), SKIN, e * .034, .161, .092); h.box(.034, .008, .01, HAIR, e * .035, .176, .099, 0, 0, e * -.12); h.put(ball(.02, .5, 1.2, .8), SKIN, e * .084, .125, .005); h.put(ball(.045, .5, .95, .9), HAIR, e * .07, .12, -.03); }
    h.box(.044, .006, .008, [.25, .1, .08], 0, .079, .1); h.put(ball(.09, .9, .9, .75), HAIR, 0, .12, -.035); h.put(new THREE.SphereGeometry(.1, 16, 8, 0, 7, 0, 1.62).scale(.9, 1.02, 1), CAP, 0, .165, -.002); h.put(cyl(.093, .094, .042, 18).scale(.97, 1, 1.05), [.04, .09, .125], 0, .18, 0); }, chest);
  const limb = (e, y) => { const u = part(e * .215, .345, 0, h => { h.put(ball(.068), WOOL); h.put(cyl(.056, .048, .28), WOOL, 0, -.14, 0); }, chest), f = part(0, -.285, 0, h => { h.put(ball(.048), WOOL); h.put(cyl(.047, .042, .22), WOOL, 0, -.11, 0); h.put(ball(.036, .8, 1.25, .55), SKIN, 0, -.27, 0); for (let i = 0; i < 4; i++) h.put(new THREE.CapsuleGeometry(.0085, .045, 3, 6), SKIN, 0, -.325, -.024 + i * .016); h.put(new THREE.CapsuleGeometry(.0095, .03, 3, 6), SKIN, -.004, -.272, .036, -.5); }, u); return [u, f]; };
  G.R = limb(-1); G.L = limb(1);
  const leg = e => { const u = part(e * .088, -.02, 0, h => { h.put(cyl(.08, .06, .43), PANT, 0, -.21, 0); }, hip), f = part(0, -.43, 0, h => { h.put(ball(.06), PANT); h.put(cyl(.064, .056, .33), BOOT, 0, -.22, 0); h.put(new THREE.CapsuleGeometry(.047, .13, 4, 10), BOOT, 0, -.425, .055, Math.PI / 2); h.box(.092, .025, .26, [.32, .3, .25], 0, -.468, .05); }, u); return [u, f]; };
  G.r = leg(-1); G.l = leg(1);
  G.traverse(o => { o.layers.set(0); if (o.isMesh) o.castShadow = o.receiveShadow = true; }); G.ph = 0;
  // stand and breathe, look at you, walk, and wave: the arm loads, sweeps, then falls back with a little swing
  G.pose = (T, dt, v, w, up) => {
    G.ph += v * dt * 4.4; const k = clamp(v / 1.1, 0, 1), s = Math.sin(G.ph), c = Math.cos(G.ph), br = Math.sin(T * 1.5); hip.position.y = .93 + Math.abs(c) * .018 * k; hip.rotation.set(.02 + .05 * k, s * .06 * k, Math.sin(T * .37) * .018 * (1 - k)); chest.rotation.set(-.01 + br * .008, -s * .1 * k, 0); chest.scale.set(1, 1, 1 + br * .012); head.rotation.set(clamp(-up * .25, -.3, .3) + Math.sin(T * .7) * .015, Math.sin(T * .43) * .06, Math.sin(T * .31) * .03);
    for (const [L, q] of [[G.r, s], [G.l, -s]]) { L[0].rotation.x = -q * .5 * k; L[1].rotation.x = (.12 + .62 * Math.max(0, Math.cos(G.ph + (q === s ? 0 : Math.PI)))) * k; }
    G.L[0].rotation.set(s * -.4 * k + .06 + br * .01, 0, .13); G.L[1].rotation.set(-.22 - .2 * k, 0, 0); const load = sm(0, .22, w) * (1 - sm(.22, .4, w)), a = sm(.22, .58, w) * (1 - sm(1.75, 2.2, w)), aft = w > 2.1 ? Math.sin((w - 2.1) * 7) * Math.exp(-(w - 2.1) * 2.6) * .16 : 0; G.R[0].rotation.set(s * .4 * k * (1 - a) + .06 + load * .3 - aft, 0, -.13 - 2.2 * a + load * .1); G.R[1].rotation.set(-.22 * (1 - a) - load * .4, 0, -(.55 + .42 * Math.sin((w - .55) * 11)) * a); chest.rotation.z = .05 * a - .03 * load;
  };
  return G;
}
// What Dale brings up, in order. from = days after August 15. Facts come from Alaska Fish and Game, UAF Extension and NOAA.
export const TALK = [
  { id: 'smoke', ask: 'Any advice on smoking fish?', skill: 'cook', say: 'Salt it, then let it dry till the skin goes shiny and tacky. People skip that and wonder why it spoils. Alder, a low fire, and don’t rush it. She used to say good smoke is mostly sitting down.' },
  { id: 'coho', ask: 'What’s running in the creeks?', skill: 'fishing', say: 'The pinks are about done by the middle of September. After that it’s coho, right through October, and they fight like they mean it. Fish the low end of the creeks after a rain.' },
  { id: 'tide', ask: 'When should I go to the beach?', skill: 'comb', say: 'Go on a big low tide, around seven, morning or evening. Look all you like and put the rocks back how you found them. And leave the clams alone. No beach out here is tested, and the poison doesn’t cook out.' },
  { id: 'aunt', ask: 'What was she like?', say: 'Quiet, till she wasn’t. She came out for one summer and never got around to leaving. If you wanted to know a thing, you asked her once and then you waited. Usually about a week.' },
  { id: 'storm', from: 25, ask: 'How bad do the storms get?', skill: 'way', say: 'October’s the wettest month we’ve got. When the wind swings southeast and your ears pop, go home. Then go down to the beach after. That’s how you get the glass ones.' },
  { id: 'rut', from: 45, ask: 'Where are the bucks?', skill: 'hunt', say: 'High up till the weather pushes them down. Come November they’re thinking about one thing, and they’ll walk right in to a call. Get the wind in your face and sit still longer than you want to.' },
  { id: 'aunt2', from: 40, ask: 'Did she ever say why she stayed?', say: 'I asked her that once, on the porch, right there. She said it was the first place that didn’t want anything from her. Then she handed me a net to hold.' },
  { id: 'winter', from: 70, ask: 'What do I need for winter?', skill: 'wood', say: 'Twice the wood you think. Get it split and under a roof before the snow gets down this far. And stay out of the high country once it’s white. Nobody’s coming quick if you slip.' }
];
export const TRADES = [
  { give: '3 tins of beans', for: 'buoy', n: 1, food: ['beans', 3] }, { give: '4 cups of coffee', for: 'smoked', n: 4, food: ['coffee', 4] }, { give: '6 cedar boards', for: 'rope', n: 2, boards: 6 },
  { give: 'A set of rain gear', for: 'smoked', n: 8, gear: 'rain', note: '“They’re patched, but they’ll shed water. That’s all you want from them.” You’ll get wet much more slowly now.' }, { give: 'A wool jacket', for: 'buoy', n: 3, gear: 'wool', note: '“Halibut jacket. Mine shrank, or I didn’t.” It keeps you warm, even when it’s damp.' }, { give: '5 tins of beans', for: 'jerky', n: 5, food: ['beans', 5] }
];
