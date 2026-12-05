# apps

Web tools hosted at https://williamcunningham.me/apps/

Each tool lives in its own top-level folder (e.g. `como-eats/`) and is served at
`williamcunningham.me/apps/<folder>/`. A cPanel cron job pulls this repo every
5 minutes and copies it into `~/public_html/williamcunningham/apps/`.
