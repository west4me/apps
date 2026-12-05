# apps

Web tools hosted at https://williamcunningham.me/apps/

Each tool lives in its own top-level folder (e.g. `como-eats/`) and is served at
`williamcunningham.me/apps/<folder>/`. A cPanel cron job pulls this repo every
5 minutes and copies it into `~/public_html/williamcunningham/apps/`.

## CoMo Eats data

`como-eats/api.php` fetches OpenStreetMap places and local restaurant headlines
once a day and caches them in `como-eats/cache/` (created on the server, not in git).
`api.php?refresh=1` forces a refresh if the cache is more than an hour old.
