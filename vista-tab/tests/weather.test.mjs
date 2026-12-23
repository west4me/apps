import test from "node:test";
import assert from "node:assert/strict";
import { conditionFromNws, conditionFromWmo, moonPhase, pickCondition, previewWeather, PREVIEWS, screenWind, skyTime, weatherIcon } from "../weather-data.mjs";
import { defaults, validate } from "../model.mjs";

const nws = (textDescription, extra = {}) => conditionFromNws({ textDescription, presentWeather: [], cloudLayers: [], ...extra });

test("station reports map to the right scene", () => {
  for (const [text, kind] of [["Light Snow", "snow"], ["Heavy Rain", "rain"], ["Light Drizzle", "drizzle"], ["Thunderstorms and Rain", "storm"], ["Freezing Rain", "sleet"], ["Fog/Mist", "fog"], ["Cloudy", "overcast"], ["Mostly Cloudy", "cloudy"], ["Partly Cloudy", "partly"], ["Clear", "clear"], ["Snow and Fog", "snow"]]) {
    assert.equal(nws(text).kind, kind, text);
  }
  assert.ok(nws("Heavy Snow").intensity > nws("Light Snow").intensity);
});
test("weather in the vicinity isn't drawn as falling here", () => {
  assert.equal(nws("Thunderstorms in Vicinity", { presentWeather: [{ weather: "thunderstorms", inVicinity: true }], cloudLayers: [{ amount: "SCT" }] }).kind, "partly");
});
test("an empty report is ignored instead of guessed", () => assert.equal(nws(""), null));
test("cloud layers are used when there is no description", () => assert.equal(nws("", { cloudLayers: [{ amount: "FEW" }, { amount: "OVC" }] }).kind, "overcast"));

test("fresh station reports win, stale ones give way", () => {
  const now = 1e12, minutes = n => now - n * 60000, snow = conditionFromWmo(73), clear = conditionFromWmo(0), cloudy = conditionFromWmo(3);
  assert.equal(pickCondition(snow, minutes(30), clear, now).kind, "snow");
  assert.equal(pickCondition(snow, minutes(100), clear, now).kind, "clear");
  assert.equal(pickCondition(cloudy, minutes(45), snow, now).kind, "snow", "snow that started since the last report");
  assert.equal(pickCondition(cloudy, minutes(10), snow, now).kind, "overcast");
  assert.equal(pickCondition(null, undefined, snow, now).kind, "snow");
});
test("day, night and twilight", () => {
  const h = 3600000, sun = { sunrise: [7 * h, 31 * h], sunset: [17 * h, 41 * h] };
  assert.deepEqual([skyTime(sun, 12 * h).isDay, skyTime(sun, 12 * h).daylight, skyTime(sun, 12 * h).progress], [true, 1, 0.5]);
  assert.deepEqual([skyTime(sun, 24 * h).isDay, skyTime(sun, 24 * h).daylight], [false, 0]);
  assert.ok(skyTime(sun, 17 * h).glow > 0.8);
  assert.equal(skyTime({}, 12 * h, false).isDay, false);
});
test("wind blows the right way across the screen", () => {
  assert.ok(screenWind(20, 270) > 0); assert.ok(screenWind(20, 90) < 0); assert.equal(screenWind(0, 90) + 0, 0);
});
test("moon phase", () => {
  assert.ok(Math.abs(moonPhase(Date.UTC(2026, 11, 24, 1, 28)) - 0.5) < 0.03, "full moon on Dec 24, 2026");
});
test("every preview has a scene and an icon", () => {
  for (const key of Object.keys(PREVIEWS)) for (const night of [false, true]) {
    const weather = previewWeather(key, night);
    assert.equal(weather.sky.isDay, !night); assert.match(weatherIcon(weather, !night), /^<svg/);
  }
});
test("default settings are valid", () => assert.equal(validate(defaults()).version, 1));
