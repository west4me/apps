// Real time and real weather for Gamboa, Panama.
export const PLACE = { name: 'Gamboa, Panama', lat: 9.116, lon: -79.699, off: -5 }; // Panama stays on UTC-5 all year
const Q = new URLSearchParams(location.search), D2R = Math.PI / 180;
const shift = Q.has('at') ? Date.parse(new Date().toISOString().slice(0, 11) + Q.get('at') + ':00-05:00') - Date.now() : 0; // ?at=14:30 previews an hour of today
export const now = () => Date.now() + shift;
export const local = (t = now()) => new Date(t + PLACE.off * 3600e3); // read with getUTC*
export const hour = () => { const d = local(); return d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; };

// Sun and moon positions (low-precision almanac formulas, good to a fraction of a degree)
export function sky(t = now()) {
  const n = t / 864e5 + 2440587.5 - 2451545, lst = (280.46061837 + 360.98564736629 * n + PLACE.lon) * D2R, lat = PLACE.lat * D2R, ob = (23.439 - 4e-7 * n) * D2R;
  const place = (l, b) => { // ecliptic longitude/latitude -> direction here: x east, y up, z south
    const sd = Math.sin(b) * Math.cos(ob) + Math.cos(b) * Math.sin(ob) * Math.sin(l), dec = Math.asin(sd), ra = Math.atan2(Math.sin(l) * Math.cos(ob) - Math.tan(b) * Math.sin(ob), Math.cos(l)), H = lst - ra;
    const y = Math.sin(lat) * sd + Math.cos(lat) * Math.cos(dec) * Math.cos(H), x = -Math.cos(dec) * Math.sin(H), north = Math.cos(lat) * sd - Math.sin(lat) * Math.cos(dec) * Math.cos(H);
    return [x, y, -north];
  };
  const g = (357.528 + .9856003 * n) * D2R, sl = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D2R;
  const m = (134.963 + 13.064993 * n) * D2R, f = (93.272 + 13.22935 * n) * D2R, ml = (218.316 + 13.176396 * n + 6.289 * Math.sin(m)) * D2R, mb = 5.128 * Math.sin(f) * D2R;
  const sun = place(sl, 0), moon = place(ml, mb);
  return { sun, moon, lit: (1 - Math.cos(ml - sl) * Math.cos(mb)) / 2, waxing: Math.sin(ml - sl) > 0 };
}

const CODE = { 0: ['Clear', 0], 1: ['Mostly clear', 0], 2: ['Partly cloudy', 0], 3: ['Overcast', 0], 45: ['Fog', 0], 48: ['Fog', 0], 51: ['Light drizzle', .3], 53: ['Drizzle', .6], 55: ['Heavy drizzle', 1], 56: ['Drizzle', .5], 57: ['Drizzle', 1], 61: ['Light rain', 1], 63: ['Rain', 3.5], 65: ['Heavy rain', 9], 66: ['Rain', 2], 67: ['Rain', 5], 80: ['Light showers', 1.5], 81: ['Showers', 4.5], 82: ['Violent showers', 12], 95: ['Thunderstorm', 7], 96: ['Thunderstorm', 9], 99: ['Thunderstorm', 11] };
export const wx = { live: false, cached: false, at: 0, temp: 27, rh: 82, rain: 0, code: 2, cloud: 45, wind: 7, gust: 12, wet: .35, text: 'Partly cloudy' };
function take(c) {
  const k = CODE[c.weather_code] || ['Partly cloudy', 0];
  Object.assign(wx, { temp: c.temperature_2m, rh: c.relative_humidity_2m, code: c.weather_code, cloud: c.cloud_cover, wind: c.wind_speed_10m, gust: c.wind_gusts_10m, text: k[0], rain: Math.max(k[1], c.precipitation > 0 ? Math.min(12, c.precipitation * 4) : 0), wet: c.wet });
  if (!k[1] && c.precipitation > 0) wx.text = 'Light rain';
}
const typical = () => { const h = hour(), w = Math.max(0, Math.sin((h - 8) / 13 * Math.PI)); Object.assign(wx, { temp: 24 + 6.5 * (h > 8 && h < 21 ? w : 0), rh: 90 - 22 * w }); };
export async function refresh() {
  const t = Q.get('wx');
  if (t) { const [code, temp, cloud, wind] = t.split(',').map(Number); take({ temperature_2m: temp || 27, relative_humidity_2m: 85, weather_code: code, cloud_cover: cloud ?? 50, wind_speed_10m: wind || 8, wind_gusts_10m: (wind || 8) * 1.7, precipitation: 0, wet: code > 50 ? 1 : .3 }); wx.preview = true; return; }
  try {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12e3);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m&hourly=precipitation&past_hours=24&forecast_hours=1&timezone=America%2FPanama`, { signal: ctl.signal });
    clearTimeout(timer); if (!r.ok) throw Error('weather ' + r.status);
    const j = await r.json(), c = j.current; if (typeof c?.temperature_2m !== 'number') throw Error('weather shape');
    let w = 0; (j.hourly?.precipitation || []).forEach((p, i, a) => w += (p || 0) * Math.exp(-(a.length - 1 - i) / 9)); c.wet = Math.min(1, .15 + w / 8);
    take(c); wx.live = true; wx.cached = false; wx.at = Date.now();
    try { localStorage.setItem('antcolony.wx', JSON.stringify({ at: wx.at, c })); } catch { }
  } catch (e) {
    if (wx.live && Date.now() - wx.at < 2 * 3600e3) return; wx.live = false;
    try { const s = JSON.parse(localStorage.getItem('antcolony.wx')); if (s && Date.now() - s.at < 3 * 3600e3) { take(s.c); wx.cached = true; wx.at = s.at; return; } } catch { }
    wx.cached = false; typical();
  }
}
