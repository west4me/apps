// Coordinates describe an evolving volume. Sample its cross sections once per
// frame, then interpolate between them for each bird. No all-pairs flock search.
const { sin, cos, sqrt, min, max, PI } = Math;
const slices = 144;
const stride = 13;
const clamp = (x, low, high) => min(high, max(low, x));

function flightPath(table, t, aspect) {
    // Motion at the front propagates back through the flock. The two fronts
    // share a route but occasionally peel apart, fold over, and converge.
    const delay = 2.96 + .67 * sin(.41 * t) + .52 * cos(.183 * t);
    const breadth = clamp(1.5 / aspect, .58, 1.45);
    const height = clamp(aspect * .77, .73, 1.2);
    for (let j = 0; j <= slices; j++) {
        const u = 2 * j / slices - 1;
        const s = t + u * delay;
        const phase = .284 * s + .21 * sin(.49 * s);
        const curl = .91 * s - 1.88 * u;
        const sweep = .64 * s + 1.1 * u;
        const bend = 1.18 * s + 3.45 * u;
        const roll = 1.18 * sin(curl + 1.7 * u) + .67 * cos(.59 * s - .64 * u);
        const fold = .54 + .32 * sin(sweep + .9) + .14 * cos(bend);
        const split = max(0, sin(.415 * s - 1.9) - .32) ** 2;
        const width = (.191 + .089 * cos(sweep - 1) + .023 * sin(bend)) * breadth;
        const depth = .18 + .2 * fold;
        const x = .533 * sin(phase) + .082 * sin(.713 * s + 1.34)
            + .027 * cos(bend + .7) + .084 * u * cos(.73 * t);
        const y = .265 * sin(.382 * s + 1.3) + .208 * cos(.706 * s - .2)
            + .126 * sin(sweep + 2.8) + .036 * cos(bend) + .072 * u * sin(.6 * t);
        const z = .44 * cos(phase) + .19 * sin(.571 * s + 3 * u);
        const i = j * stride;
        table[i] = x;
        table[i + 1] = y;
        table[i + 2] = z;
        // Two spanning vectors of a banking, flexing sheet of starlings.
        table[i + 3] = width * (.68 * cos(roll) + .35 * sin(sweep));
        table[i + 4] = height * (.15 + .237 * fold) * sin(roll + .58);
        table[i + 5] = depth * cos(roll);
        table[i + 6] = breadth * (.10 + .074 * sin(curl)) * sin(roll - .53);
        table[i + 7] = height * (.078 + .12 * fold) * cos(roll);
        table[i + 8] = -.28 * sin(roll);
        table[i + 9] = split * .29 * cos(.71 * s);
        table[i + 10] = split * .59 * sin(.65 * s + .6);
        table[i + 11] = .067 * cos(bend - .5) + .12 * sin(sweep);
        table[i + 12] = .7 * sin(phase) + .35 * sin(bend + .2) + .15 * cos(curl);
    }
}

export function createFlight(count) {
    // Stable individual trajectories across resizes and renderer changes.
    let seed = 88383;
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    const normal = () => random() + random() + random() - 1.5;
    const position = new Float32Array(count * 3);
    const heading = new Float32Array(count * 4);
    const detail = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 7);
    const table = new Float32Array((slices + 1) * stride);
    let ready = false;
    for (let n = 0; n < count; n++) {
        // A softly feathered boundary with a few stragglers outside the core.
        const u = random() * 2 - 1;
        const angle = random() * 2 * PI;
        const fringe = random() < .035;
        const radius = sqrt(random()) * (fringe ? 1.19 + .44 * random() : 1 + .075 * normal());
        const v = cos(angle) * radius;
        const w = sin(angle) * radius;
        const wing = random() < .255 ? 1 : -.32;
        seeds.set([u, v, w, wing, random() * 2 * PI, .59 + random() * .38, normal()], n * 7);
        detail.set([random() * 2 * PI, 9.0 + normal() * 1.72, .94 + .17 * normal() + (fringe ? .10 : 0)], n * 3);
    }

    function update(t, dt, aspect) {
        flightPath(table, t, aspect);
        const relax = ready ? 1 - Math.exp(-dt * 12) : 1;
        const d = table;
        for (let n = 0, k = 0, p = 0, h = 0; n < count; n++, k += 7, p += 3, h += 4) {
            const a = seeds[k + 4] + t * seeds[k + 5];
            const f = sin(a), g = cos(a);
            const s = seeds[k], wing = seeds[k + 3];
            // Individuals exchange places slowly while the formation turns.
            const u = s * (.91 + .067 * s * s) + .038 * f + .009 * seeds[k + 6];
            const j = clamp((u + 1) * .5 * slices, 0, slices - .0001);
            const i = (j | 0) * stride, next = i + stride;
            const b = j - (j | 0), c = 1 - b;
            const r = sqrt(max(.03, 1 - .972 * u * u)) * (1 + .21 * u);
            const v = (seeds[k + 1] + .08 * g) * r;
            const w = (seeds[k + 2] + .11 * f) * r;
            const billow = (v * v - .26) * (d[i+11] * c + d[next+11] * b);
            const x = (d[i] + v * d[i+3] + w * d[i+6] + wing * d[i+9]) * c
                    + (d[next] + v * d[next+3] + w * d[next+6] + wing * d[next+9]) * b
                    + .46 * billow + .007 * sin(2.4 * a + v);
            const y = (d[i+1] + v * d[i+4] + w * d[i+7] + wing * d[i+10]) * c
                    + (d[next+1] + v * d[next+4] + w * d[next+7] + wing * d[next+10]) * b
                    + billow + .009 * cos(2.7 * a - w) + .013 * seeds[k+6];
            const z = (d[i+2] + v * d[i+5] + w * d[i+8]) * c
                    + (d[next+2] + v * d[next+5] + w * d[next+8]) * b
                    + .037 * g;
            // Leave headroom so even the thinnest edges stay above the horizon.
            const px = x * aspect * (1 - .115 * z - .117 * x * x);
            const py = y * (1 - .21 * z - .175 * y * y);
            if (ready) {
                heading[h] += ((px - position[p]) / dt - heading[h]) * relax;
                heading[h+1] += ((py - position[p+1]) / dt - heading[h+1]) * relax;
                heading[h+2] += ((z - position[p+2]) / dt - heading[h+2]) * relax;
            }
            heading[h+3] = d[i+12] * c + d[next+12] * b + .19 * v + .16 * f;
            position[p] = px;
            position[p+1] = py;
            position[p+2] = z;
        }
        ready = true;
    }
    return { position, heading, detail, update, reset() { ready = false; } };
}
