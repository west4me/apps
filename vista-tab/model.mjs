export const TYPES = ["links", "weather", "clock", "greeting", "text", "todo", "search"];
export const STORAGE_KEY = "vista-tab-v1";
export const FONTS = { system: '"Segoe UI", Arial, sans-serif', serif: 'Georgia, serif', mono: 'Consolas, monospace' };

export function webUrl(value, allowEmpty = false) {
  if (allowEmpty && value === "") return "";
  const parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error("Use an http:// or https:// URL without embedded credentials.");
  }
  return parsed.href;
}

export function newWidget(type) {
  if (!TYPES.includes(type)) throw new Error("Unknown widget type.");
  return {
    id: crypto.randomUUID(), type, title: "", x: 50, y: 50, size: 20,
    columns: 1, links: [], city: "", unit: "fahrenheit",
    name: "", text: "", hour12: true, seconds: false, showDate: true,
    engine: "google", tasks: []
  };
}

export function defaults() {
  const weather = { ...newWidget("weather"), x: 4, y: 6 };
  const top = { ...newWidget("links"), x: 72, y: 4, columns: 2,
    links: [{ label: "\u21e5 Test Environments", url: "" }, { label: "\u25eb QA Confluence", url: "" }] };
  const center = { ...newWidget("links"), x: 49, y: 47, columns: 3,
    links: ["Shelter Agent", "AmShield Agent", "Haulers Agent", "Shelter Agent UAT"].map(label => ({ label, url: "" })) };
  const policy = { ...newWidget("links"), x: 50, y: 56, links: [{ label: "Policy Center", url: "" }] };
  return {
    version: 1,
    background: { type: "clock", url: "", color: "#212121", color2: "#314b54", dim: 0, fit: "cover", imageData: "", clock: { style: "modern", numerals: "arabic", dialColor: "#f4f0e6", rimColor: "#252525", markColor: "#252525", handColor: "#202020", secondColor: "#b3261e", fontFamily: "Segoe UI", size: 78, rimWidth: 6, motion: "smooth", showSeconds: true, showDate: false, handShadow: true } },
    appearance: { color: "#ffffff", font: "system", shadow: true, visible: true, newTab: false, weatherEffects: true, weatherStrength: "subtle" },
    widgets: [weather, top, center, policy]
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function string(value, label, max = 2000) {
  assert(typeof value === "string" && value.length <= max, `${label} must be text, at most ${max} characters.`);
}
function number(value, min, max, label) {
  assert(Number.isFinite(value) && value >= min && value <= max, `${label} must be between ${min} and ${max}.`);
}

export function validate(state) {
  assert(state && typeof state === "object" && state.version === 1, "This is not a supported Vista Tab settings file.");
  const b = state.background;
  assert(b && ["clock", "webpage", "image", "color", "gradient"].includes(b.type), "Choose a supported background type.");
  if (!b.clock) b.clock = structuredClone(defaults().background.clock);
  if (b.type === "webpage" && b.url === "https://clockfaces.com/analog-clock/") { b.type = "clock"; b.url = ""; b.dim = 0; }
  string(b.url, "Background URL", 8000);
  if (b.url) webUrl(b.url);
  string(b.imageData, "Uploaded image", 6000000);
  if (b.type === "clock") {
    const c = b.clock;
    assert(c && ["classic", "wall", "modern", "minimal", "wooden", "shadow", "roman", "24hour", "kids", "station", "dive", "pilot", "chronograph", "pocket", "pendulum", "alarm", "gear", "ring", "spinning", "flip", "splitflap", "digital", "led", "dotmatrix", "nixie", "neon", "terminal", "world", "word", "text", "tape", "cute", "cat", "dog", "daynight"].includes(c.style), "Choose a valid clock style.");
    assert(["arabic", "quarters"].includes(c.numerals), "Choose valid clock markers.");
    for (const key of ["dialColor", "rimColor", "markColor", "handColor", "secondColor"]) assert(/^#[0-9a-f]{6}$/i.test(c[key]), `Invalid clock color: ${key}.`);
    if (c.fontFamily === undefined) c.fontFamily = "Segoe UI";
    string(c.fontFamily, "Clock font", 120);
    assert(c.fontFamily.trim() && !/[;{}<>]/.test(c.fontFamily), "Enter a valid installed font name.");
    number(c.size, 35, 95, "Clock size");
    number(c.rimWidth, 0, 16, "Clock rim width");
    assert(["smooth", "tick"].includes(c.motion), "Choose a valid second hand motion.");
    for (const key of ["showSeconds", "showDate", "handShadow"]) assert(typeof c[key] === "boolean", `Invalid clock setting: ${key}.`);
  }
  assert(!b.imageData || /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\r\n]+$/.test(b.imageData), "Unsupported uploaded image.");
  assert(b.type !== "webpage" || b.url, "Enter a webpage background URL.");
  assert(b.type !== "image" || b.url || b.imageData, "Enter an image URL or upload an image.");
  for (const value of [b.color, b.color2, state.appearance?.color]) assert(/^#[0-9a-f]{6}$/i.test(value), "Choose valid colors.");
  number(b.dim, 0, 90, "Background overlay");
  assert(["cover", "contain"].includes(b.fit), "Choose a valid image fit.");
  const a = state.appearance;
  assert(Object.hasOwn(FONTS, a.font), "Choose a supported font.");
  for (const key of ["shadow", "visible", "newTab"]) assert(typeof a[key] === "boolean", `Invalid appearance setting: ${key}.`);
  assert(Array.isArray(state.widgets) && state.widgets.length <= 50, "Use at most 50 widgets.");
  const ids = new Set();
  for (const w of state.widgets) {
    string(w.id, "Widget ID", 100);
    assert(w.id && !ids.has(w.id), "Widget IDs must be unique.");
    ids.add(w.id);
    assert(TYPES.includes(w.type), "Unsupported widget type.");
    string(w.title, "Widget title", 200);
    number(w.x, 0, 100, "Horizontal position");
    number(w.y, 0, 100, "Vertical position");
    number(w.size, 12, 72, "Text size");
    number(w.columns, 1, 6, "Link columns");
    assert(Number.isInteger(w.columns), "Link columns must be a whole number.");
    assert(Array.isArray(w.links) && w.links.length <= 100, "Use at most 100 links per widget.");
    for (const link of w.links) {
      string(link.label, "Link label", 200);
      string(link.url, "Link URL", 8000);
      if (link.url) webUrl(link.url);
    }
    string(w.city, "Weather city", 200);
    assert(["fahrenheit", "celsius"].includes(w.unit), "Choose a valid temperature unit.");
    string(w.name, "Greeting name", 100);
    string(w.text, "Custom text", 10000);
    for (const key of ["hour12", "seconds", "showDate"]) assert(typeof w[key] === "boolean", `Invalid clock setting: ${key}.`);
    assert(["google", "bing", "duckduckgo"].includes(w.engine), "Choose a supported search engine.");
    assert(Array.isArray(w.tasks) && w.tasks.length <= 200, "Use at most 200 tasks per widget.");
    const taskIds = new Set();
    for (const task of w.tasks) {
      string(task.id, "Task ID", 100);
      assert(task.id && !taskIds.has(task.id), "Task IDs must be unique.");
      taskIds.add(task.id);
      string(task.text, "Task text", 500);
      assert(typeof task.done === "boolean", "Invalid task status.");
    }
  }
  return state;
}

export function searchUrl(engine, query) {
  const bases = { google: "https://www.google.com/search?q=", bing: "https://www.bing.com/search?q=", duckduckgo: "https://duckduckgo.com/?q=" };
  if (!Object.hasOwn(bases, engine)) throw new Error("Unknown search engine.");
  return bases[engine] + encodeURIComponent(query);
}

export function weatherLabel(code) {
  if (code === 0) return ["\u2600", "Clear"];
  if ([1, 2, 3].includes(code)) return ["\u2601", "Cloudy"];
  if ([45, 48].includes(code)) return ["\u2261", "Fog"];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ["\u2744", "Snow"];
  if ([95, 96, 99].includes(code)) return ["\u26a1", "Thunderstorm"];
  return ["\u2602", "Rain"];
}
