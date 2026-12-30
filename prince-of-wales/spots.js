// Where the buildings to visit and the old places stand. Used by world.js (flat ground), worker.js (no trees in the way) and places.js.
// The Whale House and El Capitan Cave are at their published coordinates. The totem parks are in the right towns, at a spot picked from the map.
// Every "old" place is invented: real kinds of remains, in made-up spots. The three sensitive kinds have no spot here at all (see SEEK in places.js).
// x, z, yaw: which way the front (+z) faces. y: floor height. pad: flat ground out to here. clear: no trees out to here. low: no brush out to here.
export const SPOTS2 = [
  { id: 'whale', x: 30330, z: 818, yaw: .5, y: 6.85, pad: 11, clear: 24, low: 10 },
  { id: 'klawock', x: -12376, z: -222, yaw: .6, clear: 19, low: 17 },
  { id: 'hydaburg', x: 4583, z: 38158, yaw: 4.9, clear: 31, low: 28 },
  { id: 'elcap', x: -26029, z: -68408, yaw: -.33, y: 44.7, pad: 4.5, clear: 9, low: 7 },
  { id: 'ranger', x: 23279, z: -15224, yaw: -2.47, y: 7.95, pad: 8, clear: 13, low: 9 },
  { id: 'mill', x: 23429, z: -15134, yaw: 2.49, y: 5.75, pad: 9, clear: 15, low: 10 },
  { id: 'loft', x: -15521, z: 7941, yaw: -1.47, y: 5.95, pad: 8, clear: 13, low: 9 },
  { id: 'freight', x: 15693, z: 7329, yaw: 1.68, y: 11.7, pad: 9, clear: 15, low: 10 },
  { id: 'camp', x: 7165, z: -16855, yaw: -.35, y: 103.6, pad: 6, clear: 8, low: 5, old: 1 },
  { id: 'donkey', x: 8100, z: -15900, yaw: -.7, y: 80.2, pad: 5, clear: 7, low: 4.5, old: 1 },
  { id: 'stumps', x: -2200, z: -8790, yaw: 1.9, clear: 9, low: 7.5, old: 1 },
  { id: 'trap', x: -2165, z: -7895, yaw: 2.2, clear: 9, low: 9, old: 1 },
  { id: 'cannery', x: 22625, z: -15612, yaw: 0, clear: 12, low: 9, old: 1 },
  { id: 'hull', x: 15525, z: 6887, yaw: .8, clear: 9, low: 7, old: 1 },
  { id: 'adit', x: 13062, z: 4650, yaw: -.18, y: 118.2, pad: 4.5, clear: 7, low: 6, old: 1 }
];
export const spotAt = (s, x, z) => { const a = x - s.x, b = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [a * c - b * n, a * n + b * c]; };
export const spotOut = (s, u, w) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + u * c + w * n, s.z - u * n + w * c]; };
// the ones that touch a square of the map
export const spotsIn = (x, z, size, m = 40) => SPOTS2.filter(s => s.x > x - m && s.x < x + size + m && s.z > z - m && s.z < z + size + m);
