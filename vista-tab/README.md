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
The initial layout follows the supplied screenshot: upper-left weather,
upper-right shortcuts, three-column central shortcuts, and Policy Center below.
The seven labels are provided; their URLs are deliberately blank because a
screenshot cannot reveal destinations. Click any unconfigured link to edit it.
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
coordinates to its forecast API. Weather refreshes every ten minutes while the
tab is open. If multiple cities match, the first match is used.
The chosen background provider receives ordinary webpage/image requests and can
use its own cookies and tracking. Vista itself has no analytics.

Permissions: `storage` for preferences, and the two Open-Meteo hosts for weather.
No broad browsing-history, tab, or all-sites access is requested.
Image upload limit is 4 MB. Uninstalling the extension removes local settings,
so export first. OneDrive file syncing does not back up browser extension storage.

## Development and verification

Requires Node.js for tests only. Run `npm install`, `npm test`, and
`npm run test:browser`. Browser tests use an isolated temporary Edge profile;
they never connect to your normal browser profile.
The browser suite tests both an HTTP preview and the actual unpacked extension.
The preview uses localStorage because the extension storage API is unavailable;
preview settings are separate from installed-extension settings.

This is not a complete Tabliss clone: there is no Unsplash/GIPHY integration,
automatic quote feed, custom CSS execution, or browser account sync.
