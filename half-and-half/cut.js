// Splits a closed triangle mesh with the upright plane nx*x + nz*z = d and weighs both sides.
// mesh: { pos, nor, col: Float32Array (3 per vertex), idx: Uint32Array }
export function cutMesh(mesh, nx, nz, d) {
  const { pos, nor, col, idx } = mesh, count = pos.length / 3;
  const dist = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const v = pos[i * 3] * nx + pos[i * 3 + 2] * nz - d;
    dist[i] = Math.abs(v) < 1e-7 ? 1e-7 : v;             // no vertex sits exactly on the blade
  }
  const sides = [side(), side()];                        // 0: behind the plane, 1: in front of it
  const edges = new Map();                               // cut edge -> rim point
  const links = [];                                      // pairs of rim points
  const rim = [];

  function side() { return { map: new Int32Array(count).fill(-1), pos: [], nor: [], col: [], idx: [], vol: 0 }; }
  function keep(s, i) {
    if (s.map[i] < 0) {
      s.map[i] = s.pos.length / 3;
      for (const [to, from] of [[s.pos, pos], [s.nor, nor], [s.col, col]]) to.push(from[i * 3], from[i * 3 + 1], from[i * 3 + 2]);
    }
    return s.map[i];
  }
  function cross(a, b) {
    const lo = Math.min(a, b), hi = Math.max(a, b), key = lo * count + hi;
    let e = edges.get(key);
    if (!e) {
      const t = dist[lo] / (dist[lo] - dist[hi]), at = [0, 0];
      const mix = (arr) => [0, 1, 2].map((k) => arr[lo * 3 + k] + (arr[hi * 3 + k] - arr[lo * 3 + k]) * t);
      const p = mix(pos), n = mix(nor), c = mix(col);
      sides.forEach((s, k) => { at[k] = s.pos.length / 3; s.pos.push(...p); s.nor.push(...n); s.col.push(...c); });
      e = { at, id: rim.length };
      rim.push(p);
      edges.set(key, e);
    }
    return e;
  }

  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]];
    const f = t.map((v) => dist[v] > 0);
    if (f[0] === f[1] && f[1] === f[2]) {
      const s = sides[f[0] ? 1 : 0];
      s.idx.push(keep(s, t[0]), keep(s, t[1]), keep(s, t[2]));
      continue;
    }
    // Turn the triangle so its first corner is the one alone on its side.
    const lone = f[0] === f[1] ? 2 : f[0] === f[2] ? 1 : 0;
    const a = t[lone], b = t[(lone + 1) % 3], c = t[(lone + 2) % 3];
    const k = f[lone] ? 1 : 0, o = 1 - k, ab = cross(a, b), ac = cross(a, c);
    sides[k].idx.push(keep(sides[k], a), ab.at[k], ac.at[k]);
    const B = keep(sides[o], b), C = keep(sides[o], c);
    sides[o].idx.push(ab.at[o], B, C, ab.at[o], C, ac.at[o]);
    links.push([ab.id, ac.id]);
  }

  // Volume from tetrahedra whose tip is on the blade, so the open cut face adds nothing.
  const ox = nx * d, oz = nz * d;
  for (const s of sides) {
    const p = s.pos;
    for (let i = 0; i < s.idx.length; i += 3) {
      const a = s.idx[i] * 3, b = s.idx[i + 1] * 3, c = s.idx[i + 2] * 3;
      const ax = p[a] - ox, ay = p[a + 1], az = p[a + 2] - oz;
      const bx = p[b] - ox, by = p[b + 1], bz = p[b + 2] - oz;
      const cx = p[c] - ox, cy = p[c + 1], cz = p[c + 2] - oz;
      s.vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
    }
    delete s.map;
  }
  return { sides, loops: chain(links, rim) };
}

// Joins the loose rim segments into closed outlines.
function chain(links, rim) {
  const next = new Map();
  const add = (a, b) => { if (!next.has(a)) next.set(a, []); next.get(a).push(b); };
  for (const [a, b] of links) { add(a, b); add(b, a); }
  const seen = new Set(), loops = [];
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    let at = start;
    while (at !== undefined && !seen.has(at)) {
      seen.add(at);
      loop.push(rim[at]);
      at = next.get(at).find((n) => !seen.has(n));
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}
