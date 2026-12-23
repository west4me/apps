// Turns raw weather-provider data into one simple description of the sky.
// Pure functions only (no DOM, no network), so everything here is unit tested.

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

// kind: clear | partly | cloudy | overcast | fog | drizzle | rain | sleet | snow | storm
// intensity: 0-1 (how hard it is falling, or how thick the fog is)
// cover: 0-1 (how much of the sky is cloud)
const condition = (kind, intensity, cover, label) => ({ kind, intensity, cover, label });

const WMO = {
  0: condition("clear", 0, 0, "Clear"),
  1: condition("clear", 0, 0.18, "Mostly clear"),
  2: condition("partly", 0, 0.45, "Partly cloudy"),
  3: condition("overcast", 0, 1, "Overcast"),
  45: condition("fog", 0.65, 0.8, "Fog"),
  48: condition("fog", 0.8, 0.8, "Freezing fog"),
  51: condition("drizzle", 0.15, 0.9, "Light drizzle"),
  53: condition("drizzle", 0.25, 0.95, "Drizzle"),
  55: condition("drizzle", 0.4, 1, "Heavy drizzle"),
  56: condition("sleet", 0.2, 1, "Freezing drizzle"),
  57: condition("sleet", 0.4, 1, "Freezing drizzle"),
  61: condition("rain", 0.3, 0.95, "Light rain"),
  63: condition("rain", 0.6, 1, "Rain"),
  65: condition("rain", 1, 1, "Heavy rain"),
  66: condition("sleet", 0.4, 1, "Light freezing rain"),
  67: condition("sleet", 0.8, 1, "Freezing rain"),
  71: condition("snow", 0.3, 0.95, "Light snow"),
  73: condition("snow", 0.6, 1, "Snow"),
  75: condition("snow", 1, 1, "Heavy snow"),
  77: condition("snow", 0.2, 1, "Snow grains"),
  80: condition("rain", 0.35, 0.8, "Light showers"),
  81: condition("rain", 0.6, 0.85, "Showers"),
  82: condition("rain", 1, 0.95, "Heavy showers"),
  85: condition("snow", 0.4, 0.85, "Snow showers"),
  86: condition("snow", 0.9, 0.95, "Heavy snow showers"),
  95: condition("storm", 0.7, 1, "Thunderstorm"),
  96: condition("storm", 0.9, 1, "Thunderstorm with hail"),
  99: condition("storm", 1, 1, "Severe thunderstorm")
};

export function conditionFromWmo(code, cloudCover) {
  const found = { ...(WMO[code] || condition("overcast", 0, 0.8, "Cloudy")) };
  if (Number.isFinite(cloudCover)) {
    const cover = clamp(cloudCover / 100);
    if (["clear", "partly"].includes(found.kind)) found.cover = Math.min(found.cover + 0.1, Math.max(found.cover - 0.1, cover));
  }
  return found;
}

const LAYER_COVER = { CLR: 0, SKC: 0, FEW: 0.18, SCT: 0.45, BKN: 0.75, OVC: 1, VV: 1 };

/** Reads a National Weather Service observation. Returns null when it doesn't describe the sky. */
export function conditionFromNws(properties) {
  // "In the vicinity" means it's nearby, not falling here, so don't draw it.
  const present = (properties.presentWeather || []).filter(item => item && item.weather && !item.inVicinity);
  const nearby = (properties.presentWeather || []).some(item => item?.inVicinity);
  const description = (properties.textDescription || "").trim();
  const details = present.map(item => `${item.intensity || ""} ${item.modifier || ""} ${item.weather}`).join(" ").replaceAll("_", " ");
  const text = `${nearby ? "" : description} ${details}`.toLowerCase();
  const layers = (properties.cloudLayers || []).map(layer => LAYER_COVER[layer.amount]).filter(Number.isFinite);
  const layerCover = layers.length ? Math.max(...layers) : null;
  if (!text.trim() && layerCover === null) return null;

  const strength = /heavy/.test(text) ? 1 : /light|flurr/.test(text) ? 0.3 : 0.6;
  const label = description || "Current conditions";
  if (/thunder|tornado|squall/.test(text)) return condition("storm", Math.max(0.6, strength), 1, label);
  if (/freezing (rain|drizzle)|ice pellets|sleet|hail/.test(text)) return condition("sleet", strength, 1, label);
  if (/snow|flurr|ice crystals/.test(text)) return condition("snow", strength, Math.max(0.85, layerCover ?? 0), label);
  if (/drizzle/.test(text)) return condition("drizzle", strength * 0.4, Math.max(0.85, layerCover ?? 0), label);
  if (/rain|shower|precip/.test(text)) return condition("rain", strength, Math.max(0.8, layerCover ?? 0), label);
  if (/fog|mist|haze|smoke|dust|sand|ash/.test(text)) {
    const meters = properties.visibility?.value;
    const thickness = Number.isFinite(meters) ? clamp(1 - meters / 9000, 0.25, 1) : 0.6;
    return condition("fog", thickness, layerCover ?? 0.6, label);
  }
  if (/overcast/.test(text)) return condition("overcast", 0, 1, label);
  if (/mostly cloudy/.test(text)) return condition("cloudy", 0, 0.75, label);
  if (/partly|scattered/.test(text)) return condition("partly", 0, 0.45, label);
  if (/mostly (clear|sunny)|few clouds/.test(text)) return condition("clear", 0, 0.18, label);
  if (/cloudy/.test(text)) return condition("overcast", 0, 1, label);
  if (/clear|sunny|fair/.test(text)) return condition("clear", 0, 0, label);
  if (layerCover === null) return null;
  const guessed = layerCover >= 0.95 ? ["overcast", "Overcast"] : layerCover >= 0.7 ? ["cloudy", "Mostly cloudy"] : layerCover >= 0.4 ? ["partly", "Partly cloudy"] : ["clear", layerCover ? "Mostly clear" : "Clear"];
  return condition(guessed[0], 0, layerCover, description || guessed[1]);
}

export const WET = ["drizzle", "rain", "sleet", "snow", "storm"];

/**
 * A nearby station sees what's really happening, but reports can be up to an hour old.
 * The model updates every 15 minutes. Trust the station while it's fresh, then the model.
 */
export function pickCondition(observed, observedAt, modeled, now = Date.now()) {
  if (!observed) return { ...modeled, source: "model" };
  const age = now - observedAt;
  const starting = WET.includes(modeled.kind) && !WET.includes(observed.kind);
  const limit = starting ? 25 * 60000 : 80 * 60000;
  return age <= limit ? { ...observed, source: "station" } : { ...modeled, source: "model" };
}

/**
 * Where we are in the day. sunTimes = { sunrise: [ms...], sunset: [ms...] } covering yesterday to tomorrow.
 * daylight: 0 night to 1 day, easing through dawn and dusk. glow: 0-1, strongest at sunrise/sunset.
 * progress: 0-1 across the current day (sun) or night (moon).
 */
export function skyTime(sunTimes, now = Date.now(), fallbackIsDay = true) {
  const rises = (sunTimes?.sunrise || []).filter(Number.isFinite);
  const sets = (sunTimes?.sunset || []).filter(Number.isFinite);
  const events = [...rises.map(at => ({ at, rise: true })), ...sets.map(at => ({ at, rise: false }))].sort((a, b) => a.at - b.at);
  const next = events.findIndex(event => event.at > now);
  if (next <= 0) return { isDay: fallbackIsDay, daylight: fallbackIsDay ? 1 : 0, glow: 0, progress: 0.35 };
  const last = events[next - 1], upcoming = events[next];
  const isDay = last.rise;
  const nearest = now - last.at < upcoming.at - now ? last : upcoming;
  const minutes = (now - nearest.at) / 60000 * (nearest.rise ? 1 : -1); // + is the day side
  return {
    isDay,
    daylight: clamp((minutes + 30) / 75),
    glow: clamp(1 - Math.abs(minutes - 5) / 50),
    progress: clamp((now - last.at) / (upcoming.at - last.at))
  };
}

/** Moon phase, 0 = new, 0.5 = full. */
export function moonPhase(now = Date.now()) {
  const synodic = 29.530588853 * 86400000;
  const newMoon = Date.UTC(2000, 0, 6, 18, 14);
  return (((now - newMoon) % synodic) + synodic) % synodic / synodic;
}

/** Wind as the screen shows it: + blows left to right. Roughly -1 to 1 (45 mph). */
export function screenWind(mph, fromDegrees) {
  const speed = clamp((mph || 0) / 45);
  if (!Number.isFinite(fromDegrees)) return speed * 0.6;
  const across = -Math.sin(fromDegrees * Math.PI / 180);
  return speed * (across < 0 ? -1 : 1) * (0.35 + 0.65 * Math.abs(across));
}

export const PREVIEWS = {
  clear: ["Clear", 0], partly: ["Partly cloudy", 2], overcast: ["Overcast", 3], fog: ["Fog", 45],
  drizzle: ["Drizzle", 53], rain: ["Rain", 63], downpour: ["Heavy rain", 65], storm: ["Thunderstorm", 95],
  sleet: ["Freezing rain", 66], flurries: ["Light snow", 71], snow: ["Snow", 73], blizzard: ["Heavy snow", 75]
};
export function previewWeather(key, night = false) {
  const [, code] = PREVIEWS[key];
  const windy = { storm: 24, downpour: 16, blizzard: 26 }[key] ?? 8;
  return { ...conditionFromWmo(code), windMph: windy, windFrom: 270, sky: { isDay: !night, daylight: night ? 0 : 1, glow: 0, progress: 0.35 } };
}

// Weather icons drawn with the widget's own text color.
const CLOUD = '<path d="M7 19h10.2a4.3 4.3 0 0 0 .6-8.56A6 6 0 0 0 6.3 11.6 3.75 3.75 0 0 0 7 19Z"/>';
const HIGH_CLOUD = '<path d="M7 15.5h10.2a4.3 4.3 0 0 0 .6-8.56A6 6 0 0 0 6.3 8.1 3.75 3.75 0 0 0 7 15.5Z"/>';
const SUN = '<circle cx="12" cy="12" r="4.2"/><path class="wx-turn" d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>';
const MOON = '<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z"/>';
const drops = (list, className) => list.map(([x, y, h], i) => `<path class="${className}" style="animation-delay:${-i * 0.37}s" d="M${x} ${y}l-${(h * 0.3).toFixed(2)} ${h}"/>`).join("");
const flakes = list => list.map(([x, y], i) => `<circle class="wx-flake" style="animation-delay:${-i * 0.9}s" cx="${x}" cy="${y}" r=".95" fill="currentColor" stroke="none"/>`).join("");
export function weatherIcon({ kind, intensity = 0 }, isDay = true) {
  const art = {
    clear: isDay ? SUN : MOON,
    partly: (isDay
      ? '<path d="M8.3 9.2a3.6 3.6 0 0 1 6.6-1.9M10.9 1.8v1.7M5.2 4.1l1.2 1.2M3 9.4h1.7M16.7 4.1l-1.2 1.2"/>'
      : '<path d="M8.6 9.4A5.4 5.4 0 0 1 11.7 2.6a4.6 4.6 0 0 0 5 5.6"/>') + CLOUD,
    cloudy: CLOUD, overcast: CLOUD,
    fog: '<path class="wx-drift" d="M5 7.5h12M3.5 12h15"/><path class="wx-drift wx-back" d="M7 16.5h13M5.5 21h9"/>',
    drizzle: HIGH_CLOUD + drops([[9, 18, 1.8], [13, 19.2, 1.8], [17, 18, 1.8]], "wx-drop"),
    rain: HIGH_CLOUD + drops(intensity > 0.8 ? [[7.5, 18, 4], [11, 18, 4], [14.5, 18, 4], [18, 18, 4]] : [[8.8, 18, 3.5], [13, 18, 3.5], [17.2, 18, 3.5]], "wx-drop"),
    sleet: HIGH_CLOUD + drops([[9, 18, 3.4], [17, 18, 3.4]], "wx-drop") + flakes([[12.6, 20]]),
    snow: HIGH_CLOUD + flakes([[8, 18.4], [12, 20.4], [16, 18.4]]),
    storm: HIGH_CLOUD + '<path class="wx-bolt" d="M12.8 13.2l-2.6 4.4h3.4l-2.2 4.2"/>'
  }[kind] || CLOUD;
  return `<svg class="wx-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
}
