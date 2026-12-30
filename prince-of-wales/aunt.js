// What the great-aunt left behind: her shorthand, the stakes she drove in, and the pages that go with them.
// Every spot was picked from the island's own map data (tree heights, creeks, roads, stand types), so each mark is true.
export const SIGNS = {
  ring: ['Berry patch', 'A ring', 'You’re standing in berries on every side. So that’s what a ring means.', 'Picking near one gets you an extra handful.'],
  hook: ['Trout water', 'A hook', 'Creek water runs into the lake here, and a fish rolls while you’re reading. A hook is trout water.', 'Fish bite sooner near one.'],
  notch: ['Deer trail', 'A notch', 'A narrow path is worn into the moss, with split hoofprints in the mud. A notch is a deer trail.', 'Go slowly here and you may see them.'],
  tall: ['Big tree', 'A barred line', 'The trunk beside you goes up and up. The barred line stands for the tallest trees around.', 'The rain hardly gets through beneath one.'],
  wave: ['Pink salmon creek', 'A wavy line', 'Dark backs hold in the current. A wavy line is where the pink salmon come in.', 'Fish bite sooner near one.'],
  star: ['Tide pools', 'A star', 'Below the drift logs the rocks go down in bands: gray, then white, then gold. A star is a sea star, and this is where to see them.', 'Come at low water, look all you like, and leave everything there.'],
  peak: ['Lookout', 'A peak with a dot', 'The trees drop away and you can see for miles. The dot over the peak is her, standing here.', 'Finding one teaches you a lot of country.'],
  line: ['Marten tree', 'A box with a dot', 'An old nail in the trunk at chest height, and a scrap of red cloth. A box with a dot is a tree on her trapline.', 'A trap box does better near one.']
};
// id, sign, x, z, title, what she wrote
export const MARKS = [
  ['b1', 'ring', 4816, -17009, 'Blueberries above the lake', 'Blue ones here, thick under the hemlocks. I eat one for every two I keep. That’s the rule and I made it.'],
  ['b2', 'ring', 2639, -16623, 'Salmonberries by the creek', 'Salmonberries. They’re the first to come and the first to go soft. Pick with your sleeves down or you’ll be sorry.'],
  ['b3', 'ring', 5200, -17648, 'Red huckleberries', 'Red huckleberries, growing right out of the old stumps. Sour enough to wake you up. Best with trout.'],
  ['h1', 'hook', 3458, -17274, 'Where the creek comes in', 'Sit still in the boat and let the fly swing out of the current. Most people cast right over the top of them.'],
  ['h2', 'hook', 1902, -15569, 'Control Lake', 'Good evening water. I lost the best fish of my life here and I’ve told nobody how big it was.'],
  ['n1', 'notch', 1552, -15345, 'Edge of the muskeg', 'They step out of the trees just before dark, does first. Stay downwind and stay put. I mostly come to look.'],
  ['n2', 'notch', 6288, -15728, 'The high muskeg', 'Wet feet the whole way, and worth it. The bucks are up here while the weather is kind.'],
  ['t1', 'tall', 2449, -16528, 'The big hemlock', 'It was old before anybody drew a map of this place. When the rain won’t quit I stand under it and wait. It hasn’t failed me yet.'],
  ['t2', 'tall', 209, -12976, 'The far giant', 'I measured around it with my arms and gave up. In a hard winter the deer bed under trees like this, where the snow is thin.'],
  ['w1', 'wave', 9928, -14934, 'Pinks, east side', 'You smell them before you see them. So do the bears. Make noise, and take only what you’ll eat.'],
  ['w2', 'wave', -262, -12024, 'Pinks, west side', 'The year I was too sick to come, I lay in the bunk and listened to the rain and knew they were in.'],
  ['s1', 'star', -2039, -8251, 'Pools, west side', 'Be here an hour before low water and keep one eye on the sea behind you. I don’t eat the clams. I’ve known people who did.'],
  ['s2', 'star', 22508, -15592, 'Pools, east side', 'The purple ones hold on like they’ve paid rent. After a blow, walk the high line first. The sea brings back what it’s done with.'],
  ['l1', 'line', 3203, -16817, 'First box', 'The first box, close enough to check before coffee. Big hemlocks and the creek right there. Marten can’t walk past a creek.'],
  ['l2', 'line', 4653, -17617, 'Box above the creek', 'Hang it chest high and tie a rag over it. They’re nosy. So was I, or I’d have gone home.'],
  ['l3', 'line', 4878, -17117, 'East box', 'Took four here one winter and left it be the next two. There has to be somebody left to come around.'],
  ['l4', 'line', 4778, -18292, 'End of the line', 'Long way out for one box. Some days I only went to see if my own tracks were still the only ones.'],
  ['p1', 'peak', 2701, -19236, 'Above the cabin', 'From up here the lake is a puddle and my smoke is a thread. Go up at least once a year to see how small the trouble is.'],
  ['p2', 'peak', 8221, -12276, 'The long way up', 'It took me all day and I had cold beans for supper. I’d do it again tomorrow if my knees would.']
].map(([id, sign, x, z, title, note]) => ({ id, sign, x, z, title, note }));
export const FIRST = ['Her journal', 'Whoever has this now, the roof leaks and the stove smokes when the wind is wrong. Everything I found worth finding is on my map. I never wrote down what the marks mean, because I knew. You’ll have to walk out and look, same as I did.'];

// draw one sign, centered on x, y, about r tall each way
export function sign(g, k, x, y, r, color, w) {
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = color; g.lineWidth = w || r * .3; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (k === 'ring') g.arc(0, 0, r * .72, 0, 7);
  if (k === 'hook') { g.moveTo(r * .35, -r * .9); g.lineTo(r * .35, r * .3); g.arc(-r * .1, r * .3, r * .45, 0, Math.PI); g.lineTo(-r * .25, r * .05); }
  if (k === 'notch') { g.moveTo(-r * .75, -r * .7); g.lineTo(0, r * .7); g.lineTo(r * .75, -r * .7); }
  if (k === 'tall') { g.moveTo(0, -r); g.lineTo(0, r); for (const [a, b] of [[-.5, .35], [0, .5], [.5, .65]]) { g.moveTo(-r * b, r * a); g.lineTo(r * b, r * a); } }
  if (k === 'wave') { g.moveTo(-r, r * .1); g.bezierCurveTo(-r * .6, -r * .9, -r * .35, -r * .9, 0, r * .1); g.bezierCurveTo(r * .35, r * 1.1, r * .6, r * 1.1, r, r * .1); }
  if (k === 'star') for (let i = 0; i < 5; i++) { const a = i * 1.2566 - Math.PI / 2; g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * .92, Math.sin(a) * r * .92); }
  if (k === 'line') { g.rect(-r * .55, -r * .8, r * 1.1, r * 1.6); g.moveTo(0, r * .05); g.lineTo(0, r * .1); }
  if (k === 'peak') { g.moveTo(-r * .85, r * .75); g.lineTo(0, -r * .3); g.lineTo(r * .85, r * .75); }
  g.stroke(); if (k === 'peak') { g.beginPath(); g.arc(0, -r * .8, r * .17, 0, 7); g.fill(); } g.restore();
}
