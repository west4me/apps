# Vista Tab

An original, local-first Edge new-tab extension inspired by the configurable
new-tab concept. It does not copy Tabliss code or automatically migrate its data.

## Install in Edge

1. Open `edge://extensions`.
2. Disable Tabliss (do not uninstall it; keep its settings).
3. Enable **Developer mode**, then choose **Load unpacked**.
4. Select this **Vista Tab** folder.
5. Open a new tab. If Edge asks whether to keep the changed new-tab page, keep it.

Keep this folder in place while the extension is installed. There is no build step.
Use **Reload** on the extension card after changing source files.
To return to Tabliss, disable Vista Tab and enable Tabliss.

## Customize

Click the gear in the upper left. Changes apply with **Save changes**.
Click a section heading to collapse it; Vista remembers which ones you closed.
The starting layout has weather in the upper left, two shortcuts in the upper
right, and a row of shortcuts below the clock. The links are placeholders with
no address yet. Click one to set it up.
Weather displays **Set weather** until a city is configured; it never invents a
temperature or requests your location.

- **Backgrounds:** built-in offline Modern and Flip clocks, live webpage URL, image URL, uploaded image, solid color, or gradient. The two built-in clocks are independently implemented from observable public behavior and appearance; no ClockFaces source code or site assets are bundled.
- The built-in clock makes no network requests. Existing settings that used the ClockFaces analog-clock URL are migrated automatically.
- Webpage backgrounds cannot be clicked, focused, or used to navigate the tab.
  Their scripts still run, including the clock. The frame is sandboxed without
  popups, forms, downloads, or top-level navigation permissions.
- Change text color, font, shadow, overlay darkness, and link-opening behavior.
- Add/remove quick links, weather, clock/date, greeting, custom text/quote,
  to-do lists, and search widgets. Set X/Y percentages, text size, link columns,
  and link ordering. Titles are optional.
- Press **W** outside a text field to hide/show widgets, or use the control
  beside the gear (visible on hover or keyboard focus).
- Use **Export settings** for a private JSON backup. **Import Vista settings**
  validates a backup before replacing your saved settings and tasks.
  Tabliss exports are not compatible.

## Live weather

Set a city in the weather widget and the page shows what it's doing outside,
behind the clock:

- **Sky:** the sun or moon crosses the screen between the real sunrise and sunset
  times, with dawn, dusk, stars and the current moon phase.
- **Clouds:** as much cloud as is reported, drifting with the wind.
- **Rain, drizzle, freezing rain:** heavier rain falls harder, wind slants it,
  and drops splash on top of the clock.
- **Snow:** drifts with the wind and settles on the clock and the bottom of the page.
- **Fog:** thicker when visibility is lower.
- **Thunderstorms:** flashes inside the clouds and an occasional bolt, 7 to 20 seconds apart.

Settings > Appearance turns it off, sets the strength, and has **Preview weather**
to try each condition by day or night. The preview ends when Settings closes.
With reduced motion turned on in the system, the page shows a still picture instead.
Over a webpage or image background the sky color is left out and only clouds, rain, snow and fog are drawn.

In the US, conditions come from the nearest National Weather Service station with
a recent report. Reports can be up to an hour old, so if Open-Meteo (updated every
15 minutes) shows rain or snow starting since the last report, that wins.
Elsewhere, Open-Meteo is used for everything.

How it's built: `weather-data.mjs` turns provider data into one description of the
sky, and `weather-scene.mjs` draws it (WebGL for the sky, or a simpler drawing
where WebGL is blocked, plus two canvases for rain and snow). Animation stops while the tab is hidden.

## Website background limitations

Not every URL can be embedded. Sites may block frames with CSP `frame-ancestors`
or `X-Frame-Options`, require login/third-party cookies, or behave differently
inside a frame. HTTP sites may be blocked as mixed content; prefer HTTPS.
Vista does not remove or bypass those protections. Browsers do not provide a
reliable cross-origin "this page rendered successfully" signal. If the background
is blank, use **Open background in a regular tab**, **Reload background**, or
choose another URL/image.

The embedded site's own controls/text remain part of its page; Vista cannot
restyle a cross-origin webpage. Because the background is noninteractive, its
customization controls cannot be used there. Settings made on the site in a
normal tab may not carry over due to browser storage partitioning.
Sounds, ads, or network activity from a chosen webpage are controlled by that
provider; choose trusted sites.

## Privacy and storage

Settings, uploaded images, and tasks are saved in `chrome.storage.local` on this
browser profile, not synced or sent to Vista servers. Closing Settings without
saving discards edits when it is next opened. Export includes saved settings only.
Weather requests send the entered city to Open-Meteo geocoding and the resulting
coordinates to its forecast API and, for US cities, the National Weather Service.
Weather refreshes every ten minutes while the tab is open, and the last reading is
kept on this device so new tabs show it right away. If multiple cities match, the first match is used.
The chosen background provider receives ordinary webpage/image requests and can
use its own cookies and tracking. Vista itself has no analytics.

Permissions: `storage` for preferences, `fontSettings` to list installed fonts for the clock, and the Open-Meteo and National Weather Service hosts for weather.
No broad browsing-history, tab, or all-sites access is requested.
Image upload limit is 4 MB. Uninstalling the extension removes local settings,
so export first. OneDrive file syncing does not back up browser extension storage.

## Development and verification

When releasing a new version, update the number in `manifest.json` and in the `?v=`
links in `newtab.html`, `app.mjs` and `weather-scene.mjs`, so the web copy never mixes
old and new files.

Requires Node.js for tests only. Run `npm install`, `npm test`, and
`npm run test:browser`. Browser tests use an isolated temporary Edge profile;
they never connect to your normal browser profile.
The browser suite tests both an HTTP preview and the actual unpacked extension.
The preview uses localStorage because the extension storage API is unavailable;
preview settings are separate from installed-extension settings.

This is not a complete Tabliss clone: there is no Unsplash/GIPHY integration,
automatic quote feed, custom CSS execution, or browser account sync.
