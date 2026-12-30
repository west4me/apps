// The calendar: dates, the sun's path, temperatures, weather odds, snow line and tides. Numbers only, no drawing.
// "cal" counts days from August 15 of the first year. A year is 365 days.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, D = Math.PI / 180;
const MON = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
export const LAST = 107;                                  // November 30, the last day the game can show for now
export const inYear = c => ((Math.floor(c) % 365) + 365) % 365, yearOf = c => Math.floor(c / 365) + 1;
export function dateOf(c) { let d = (inYear(c) + 226) % 365, m = 0; const doy = d + 1; while (d >= MON[m][1]) d -= MON[m++][1]; return { m, d: d + 1, doy, long: `${MON[m][0]} ${d + 1}`, short: `${MON[m][0].slice(0, 3)} ${d + 1}` }; }
// a straight line through [day, value] pairs
const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, u] = P[i - 1], [b, v] = P[i]; return u + (v - u) * (x - a) / (b - a); } return P[P.length - 1][1]; };
// Where the sun goes at 55.55 N, 132.9 W. Clocks go back in the first week of November.
export function sunOf(c) {
  const n = dateOf(c).doy, b = (n - 81) / 364 * 2 * Math.PI, dec = -23.44 * D * Math.cos(2 * Math.PI / 365 * (n + 10)), eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), noon = 12 - .14 - eot / 60 + (n < 307 && n > 66 ? 1 : 0), h = Math.acos(clamp((Math.sin(-.83 * D) - Math.sin(55.55 * D) * Math.sin(dec)) / (Math.cos(55.55 * D) * Math.cos(dec)), -1, 1)) / (2 * Math.PI) * 24;
  return { dec, noon, rise: noon - h, set: noon + h };
}
// air temperature at sea level in degrees F: monthly averages for the island, with the coolest hour before dawn
export const tempAt = (c, h) => { const d = inYear(c); return along([[0, 53.5], [31, 50.5], [61, 44.5], [92, 38.5], [107, 36.5]], d) + along([[0, 5.5], [31, 4.5], [61, 3.5], [92, 4.5]], d) * Math.cos((h - 15) / 24 * 2 * Math.PI); };
// what the sky does next. October is the wettest month.
export function skyNext(c, was, r = Math.random()) { const d = inYear(c), storm = was === 'storm' ? .4 : along([[0, .02], [31, .07], [61, .13], [107, .14]], d), wet = along([[0, .26], [31, .34], [61, .42], [92, .4]], d), dry = 1 - storm - wet; return r < storm ? 'storm' : r < storm + wet ? 'rain' : r < storm + wet + dry * .4 ? 'overcast' : r < storm + wet + dry * .75 ? 'broken' : 'clear'; }
export const fallOf = c => { const d = inYear(c); return d > LAST ? 1 : d / LAST; };                    // 0 in mid-August, 1 at the end of November
export const snowOf = c => along([[45, 1500], [61, 850], [78, 560], [92, 380], [107, 230]], inYear(c));   // metres above the sea where snow lies
// Tides, in metres above mean lower low water. The five biggest tidal rhythms, sized to give the average highs and
// lows NOAA measured at Craig, and timed so the biggest tides are low near 7 in the morning and evening, as they are there.
// Good enough to walk a beach in a game. It is not a tide table.
const T7 = -17, K = 15.0410686 * -1313 - 180, W = [[1.132, 28.9841042, 28.9841042 * T7 - 180], [.367, 30, 30], [.235, 28.4397295, 28.4397295 * T7 - 180], [.479, 15.0410686, K], [.286, 13.9430356, 28.9841042 * T7 - 180 - K + 120], [.153, 14.9589314, K]];
export const MHW = 2.842; export const tideAt = (c, h) => { const t = Math.floor(c) * 24 + h; let y = 1.625; for (const [a, w, p] of W) y += a * Math.cos((w * t - p) * D); return y; };
export const seaAt = (c, h) => clamp(tideAt(c, h) - MHW, -3.9, .32);                   // height of the sea in the game, where 0 is the usual high water mark
// the next low water, and whether the tide is on its way out
export function lowNext(c, h) { h = Math.ceil(h * 10) / 10; let a = tideAt(c, h), falling = tideAt(c, h + .1) < a; for (let i = 1; i < 150; i++) { const y = tideAt(c, h + i * .1), n = tideAt(c, h + i * .1 + .1); if (y < a && n >= y) return { h: (h + i * .1) % 24, in: i * .1, y, falling }; a = y; } return { h, in: 0, y: a, falling }; }
export const feet = m => { const f = m * 3.281; return `${f < -.05 ? '−' : ''}${Math.abs(f).toFixed(1)} ft`; };
export const season = c => ({ ...sunOf(c), fall: fallOf(c), snow: snowOf(c) });
