# apps

Web tools hosted at https://williamcunningham.me/apps/

Each tool lives in its own top-level folder (e.g. `como-eats/`) and is served at
`williamcunningham.me/apps/<folder>/`. A cPanel cron job pulls this repo every
5 minutes and copies it into `~/public_html/williamcunningham/apps/`.

## CoMo Eats data

`como-eats/api.php` fetches OpenStreetMap places and local restaurant headlines
once a day and caches them in `como-eats/cache/` (created on the server, not in git).
`api.php?refresh=1` forces a refresh if the cache is more than an hour old.

## CoMo Eats styles

`como-eats/app.css` is prebuilt from the Tailwind classes in `como-eats/index.html`.
After changing classes, rebuild from the `como-eats` folder:

    npx tailwindcss@3.4.17 -c tailwind.config.js -i tailwind.input.css -o app.css --minify

and bump the `?v=` number on the `app.css` link so browsers fetch the new file.

## Deploys

On every push, GitHub calls `https://williamcunningham.me/apps/deploy.php` (a signed webhook).
It downloads the repo zip and writes the files into `public_html/williamcunningham/apps/`.
The shared secret lives in `~/.apps-deploy-secret` on the server, outside the website.
An hourly cron job does the same copy as a backup. Each run writes `~/deploy.log`.

Webhook check: 2026-12-06 08:14
