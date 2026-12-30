// The calendar: dates, the sun's path, temperatures, weather odds, snow line and tides. Numbers only, no drawing.
// "cal" counts days from August 15 of the first year. A year is 365 days.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, D = Math.PI / 180;
const MON = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
export const inYear = c => ((Math.floor(c) % 365) + 365) % 365, yearOf = c => Math.floor(c / 365) + 1;
export function dateOf(c) { let d = (inYear(c) + 226) % 365, m = 0; const doy = d + 1; while (d >= MON[m][1]) d -= MON[m++][1]; return { m, d: d + 1, doy, long: `${MON[m][0]} ${d + 1}`, short: `${MON[m][0].slice(0, 3)} ${d + 1}` }; }
// a straight line through [day, value] pairs
const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, u] = P[i - 1], [b, v] = P[i]; return u + (v - u) * (x - a) / (b - a); } return P[P.length - 1][1]; };
// Where the sun goes at 55.55 N, 132.9 W. Clocks go back in the first week of November.
export function sunOf(c) {
  const n = dateOf(c).doy, b = (n - 81) / 364 * 2 * Math.PI, dec = -23.44 * D * Math.cos(2 * Math.PI / 365 * (n + 10)), eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), noon = 12 - .14 - eot / 60 + (n < 307 && n > 66 ? 1 : 0), h = Math.acos(clamp((Math.sin(-.83 * D) - Math.sin(55.55 * D) * Math.sin(dec)) / (Math.cos(55.55 * D) * Math.cos(dec)), -1, 1)) / (2 * Math.PI) * 24;
  return { dec, noon, rise: noon - h, set: noon + h };
}
// Average air temperature at sea level in degrees F, from the monthly normals for Craig and Klawock, with the coolest hour before dawn.
export const tempAt = (c, h) => { const d = inYear(c); return along([[0, 53.5], [31, 50.5], [61, 44.5], [92, 38.5], [122, 35.5], [153, 35], [184, 35.3], [212, 37.5], [243, 42.5], [273, 49], [304, 53], [334, 56], [365, 53.5]], d) + along([[0, 5.5], [31, 4.5], [61, 3.5], [92, 4.5], [122, 3.5], [184, 5], [243, 7.5], [273, 7.5], [365, 5.5]], d) * Math.cos((h - 15) / 24 * 2 * Math.PI); };
// how deep into winter it is: 0 through summer and early fall, 1 from December to mid-March
export const coldOf = c => { const d = inYear(c); return sm(70, 110, d) * (1 - sm(208, 250, d)); };
// clear winter skies bring cold air down off the mainland, and storms bring mild air in from the sea
export const airAt = (c, h, sky, chill = 0) => tempAt(c, h) + coldOf(c) * (({ clear: -4.5, broken: -2, drizzle: .7, rain: 1.2, storm: 2.6 })[sky] || 0) + chill * (.35 + .65 * coldOf(c));
// what the sky does next. October is the wettest month, and June and July are the driest.
// This is a rainforest: some kind of rain falls a bit over half the time in August and about four fifths of the time in October, and much of it is drizzle.
export function skyNext(c, was, r = Math.random()) { const d = inYear(c), storm = was === 'storm' ? .4 : along([[0, .02], [31, .07], [61, .13], [107, .14], [153, .12], [212, .07], [273, .025], [320, .01], [365, .02]], d), rain = along([[0, .27], [31, .34], [61, .42], [92, .4], [153, .36], [243, .33], [304, .24], [365, .27]], d), wet = rain + along([[0, .27], [31, .26], [61, .22], [153, .2], [243, .26], [304, .24], [365, .27]], d), dry = Math.max(0, 1 - storm - wet); return r < storm ? 'storm' : r < storm + rain ? 'rain' : r < storm + wet ? 'drizzle' : r < storm + wet + dry * .5 ? 'overcast' : r < storm + wet + dry * .85 ? 'broken' : 'clear'; }
// fall colour: 0 in mid-August, 1 from the end of November, then back to 0 as the new leaves come out in May
export const fallOf = c => { const d = inYear(c); return d <= 107 ? d / 107 : d < 236 ? 1 : 1 - sm(236, 292, d); };
export const freshOf = c => { const d = inYear(c); return d > 180 ? sm(225, 245, d) * (1 - sm(318, 350, d)) : 0; };   // 1 while the leaves are new and bright
export const snowOf = c => along([[0, 1500], [45, 1500], [61, 850], [78, 560], [92, 380], [107, 250], [122, 160], [150, 60], [190, 70], [212, 200], [243, 420], [273, 640], [304, 950], [334, 1500]], inYear(c));   // metres above the sea where snow lies
export const iceOf = c => { const d = inYear(c); return sm(118, 145, d) * (1 - sm(200, 222, d)); };
// animals and fish through the year. Bears den from early November to mid-April; pinks run from mid-July into September.
export const bearsOf = c => { const d = inYear(c); return Math.max(1 - sm(78, 94, d), sm(230, 262, d)); }, pinksOf = c => { const d = inYear(c); return Math.max(1 - sm(18, 40, d), sm(330, 350, d)); };
// Tides, in metres above mean lower low water. The five biggest tidal rhythms, sized to give the average highs and
// lows NOAA measured at Craig, and timed so the biggest tides are low near 7 in the morning and evening, as they are there.
// Good enough to walk a beach in a game. It is not a tide table.
const T7 = -17, K = 15.0410686 * -1313 - 180, W = [[1.132, 28.9841042, 28.9841042 * T7 - 180], [.367, 30, 30], [.235, 28.4397295, 28.4397295 * T7 - 180], [.479, 15.0410686, K], [.286, 13.9430356, 28.9841042 * T7 - 180 - K + 120], [.153, 14.9589314, K]];
export const MHW = 2.842; export const tideAt = (c, h) => { const t = Math.floor(c) * 24 + h; let y = 1.625; for (const [a, w, p] of W) y += a * Math.cos((w * t - p) * D); return y; };
export const seaAt = (c, h) => clamp(tideAt(c, h) - MHW, -3.9, .32);                   // height of the sea in the game, where 0 is the usual high water mark
// the next low water, and whether the tide is on its way out
export function lowNext(c, h) { h = Math.ceil(h * 10) / 10; let a = tideAt(c, h), falling = tideAt(c, h + .1) < a; for (let i = 1; i < 150; i++) { const y = tideAt(c, h + i * .1), n = tideAt(c, h + i * .1 + .1); if (y < a && n >= y) return { h: (h + i * .1) % 24, in: i * .1, y, falling }; a = y; } return { h, in: 0, y: a, falling }; }
export const feet = m => { const f = m * 3.281; return `${f < -.05 ? '−' : ''}${Math.abs(f).toFixed(1)} ft`; };
export const season = c => ({ ...sunOf(c), fall: fallOf(c), fresh: freshOf(c), snow: snowOf(c), ice: iceOf(c) });
