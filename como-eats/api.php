<?php
/**
 * CoMo Eats data feed.
 *
 * Fetches every Columbia, MO food spot from OpenStreetMap plus recent local
 * restaurant headlines, at most once a day, and caches the result in ./cache.
 * The page reads this instead of calling those services from each visitor's
 * browser, so it loads fast and everyone sees the same "new" list.
 *
 *   api.php            cached data (refreshed in the background once a day)
 *   api.php?refresh=1  refresh now, if the cache is more than an hour old
 */

const CACHE_TTL      = 86400;   // refresh once a day
const MANUAL_MIN_AGE = 3600;    // the Refresh button can force a refresh at most hourly
const NEW_DAYS       = 60;      // a spot first seen on the map counts as "new" for this long
const BBOX           = '38.86,-92.44,39.03,-92.22';
const OVERPASS_MIRRORS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
];
const NEWS_FEEDS = [
    ['Inside Columbia', 'https://insidecolumbia.net/wp-json/wp/v2/posts?search=restaurant&per_page=4&_fields=title,link,date'],
    ['COMO Magazine',   'https://comomag.com/wp-json/wp/v2/posts?search=Foodie+News&per_page=3&_fields=title,link,date'],
];
// Visit Columbia's restaurant directory lists the newest additions first. (Their robots.txt
// blocks /wp-json, so this reads the public directory page instead.)
const VC_SECTION_URL = 'https://www.visitcolumbiamo.com/section/all-restaurants/';
const VC_MAX_DETAIL_FETCHES = 40;     // listing pages read per refresh (spreads the first full pass over a few days)
const VC_DETAIL_MAX_AGE     = 30;     // days before a listing page is read again
const VC_SITEMAP_MAX_AGE    = 7;      // days before the sitemap of all listings is read again
const VC_SITEMAP_INDEX      = 'https://www.visitcolumbiamo.com/wp-sitemap.xml';
const KEEP_TAGS = [
    'name', 'cuisine', 'amenity', 'shop', 'addr:housenumber', 'addr:street', 'addr:postcode',
    'phone', 'contact:phone', 'website', 'contact:website', 'opening_hours',
    'delivery', 'drive_through', 'takeaway', 'description',
    'diet:vegetarian', 'diet:vegan', 'diet:gluten_free', 'diet:dairy_free', 'diet:lactose_free',
    'diet:halal', 'diet:kosher',
];
// Restaurant websites are read for dietary words ("vegan", "gluten-free"), a batch per refresh.
const SITE_SCAN_PER_RUN  = 25;    // websites read per refresh
const SITE_SCAN_SECONDS  = 75;    // stop reading websites after this long, whatever the count
const SITE_SCAN_MAX_AGE  = 30;    // days before a website is read again
// Hosts that belong to many places at once (social pages, delivery apps, directories): never scanned.
const SITE_SCAN_SKIP = '#(^|\.)(facebook|instagram|twitter|x|tiktok|linktr|google|goo|yelp|doordash|ubereats|grubhub|mrdelivery|toasttab|clover|squareup|order\.online|visitcolumbiamo|insidecolumbia|comomag|discoverthedistrict|savorcolumbia|939theeagle|themaneater)\.#i';

function http_get(string $url, int $timeout, ?string $postBody = null): ?string
{
    $ua = 'CoMoEats/1.0 (+https://williamcunningham.me/apps/como-eats/)';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => $timeout,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_USERAGENT      => $ua,
        ]);
        if ($postBody !== null) {
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $postBody);
        }
        $body = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return ($body !== false && $code >= 200 && $code < 300) ? $body : null;
    }
    $opts = ['http' => ['timeout' => $timeout, 'user_agent' => $ua, 'ignore_errors' => false]];
    if ($postBody !== null) {
        $opts['http']['method']  = 'POST';
        $opts['http']['header']  = 'Content-Type: application/x-www-form-urlencoded';
        $opts['http']['content'] = $postBody;
    }
    $body = @file_get_contents($url, false, stream_context_create($opts));
    return $body === false ? null : $body;
}

function overpass_query(): string
{
    $parts = [];
    foreach (['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'ice_cream'] as $amenity) {
        $parts[] = "nwr[\"amenity\"=\"$amenity\"](" . BBOX . ");";
    }
    $parts[] = 'nwr["shop"="bakery"](' . BBOX . ');';
    return '[out:json][timeout:25];(' . implode('', $parts) . ');out center tags;';
}

/** Raw OpenStreetMap elements, trimmed to the fields the page uses. Null if every mirror failed. */
function fetch_places(): ?array
{
    $body = 'data=' . rawurlencode(overpass_query());
    foreach (OVERPASS_MIRRORS as $url) {
        $raw = http_get($url, 30, $body);
        if ($raw === null) continue;
        $json = json_decode($raw, true);
        if (!is_array($json) || !isset($json['elements'])) continue;
        return normalize_places($json['elements']);
    }
    return null;
}

function normalize_places(array $elements): array
{
    $out = [];
    foreach ($elements as $el) {
        $tags = $el['tags'] ?? [];
        if (empty($tags['name'])) continue;
        $kept = [];
        foreach (KEEP_TAGS as $k) {
            if (isset($tags[$k]) && $tags[$k] !== '') $kept[$k] = $tags[$k];
        }
        $out[] = [
            'id'   => 'osm-' . $el['type'] . '-' . $el['id'],
            'lat'  => $el['lat'] ?? ($el['center']['lat'] ?? null),
            'lon'  => $el['lon'] ?? ($el['center']['lon'] ?? null),
            'tags' => $kept,
        ];
    }
    return $out;
}

function fetch_headlines(): array
{
    $items = [];
    foreach (NEWS_FEEDS as [$source, $url]) {
        $raw = http_get($url, 10);
        $posts = $raw ? json_decode($raw, true) : null;
        if (!is_array($posts)) continue;
        foreach (array_slice($posts, 0, 3) as $p) {
            $title = trim(html_entity_decode(strip_tags($p['title']['rendered'] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            $link  = $p['link'] ?? '';
            if ($title === '' || !preg_match('#^https://#', $link)) continue;
            $items[] = ['source' => $source, 'title' => $title, 'link' => $link, 'date' => substr($p['date'] ?? '', 0, 10)];
        }
    }
    return $items;
}

/**
 * Records the day each map listing first appeared. The very first run is a
 * baseline (nothing is "new" yet); after that, unseen IDs get today's date.
 */
function stamp_first_seen(array $places, array $seen, string $today): array
{
    $isBaseline = empty($seen['ids']);
    if ($isBaseline) $seen['baseline'] = $today;
    $ids = $seen['ids'] ?? [];
    foreach ($places as &$p) {
        if (!isset($ids[$p['id']])) $ids[$p['id']] = $isBaseline ? 'baseline' : $today;
        $first = $ids[$p['id']];
        $p['firstSeen'] = $first === 'baseline' ? null : $first;
        $p['isNew'] = $first !== 'baseline' && (strtotime($today) - strtotime($first)) <= NEW_DAYS * 86400;
    }
    unset($p);
    $seen['ids'] = $ids;
    return [$places, $seen];
}

/** Listings on the first page of Visit Columbia's restaurant directory (newest first). Null on failure. */
function fetch_visit_columbia(): ?array
{
    $html = http_get(VC_SECTION_URL, 20);
    return $html === null ? null : parse_vc_section($html);
}

function parse_vc_section(string $html): array
{
    if (!class_exists('DOMDocument')) return [];
    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="UTF-8">' . $html);
    libxml_clear_errors();
    $xp = new DOMXPath($doc);

    $found = [];
    foreach ($xp->query('//a[contains(@href, "/directory/")]') as $a) {
        if (!preg_match('#visitcolumbiamo\.com/directory/([a-z0-9-]+)/?$#', $a->getAttribute('href'), $m)
            && !preg_match('#^/directory/([a-z0-9-]+)/?$#', $a->getAttribute('href'), $m)) continue;
        $slug = $m[1];
        $text = trim(preg_replace('/\s+/', ' ', $a->textContent));
        if (!isset($found[$slug])) {
            if (count($found) >= 15) break;            // the page shows 15 listings; later links are extras
            $found[$slug] = ['slug' => $slug, 'name' => '', 'address' => '', 'card' => $a];
        }
        if ($found[$slug]['name'] === '' && $text !== '' && !preg_match('/learn more|save|to my trip/i', $text)) {
            $found[$slug]['name'] = $text;
        }
    }

    $out = [];
    foreach ($found as $slug => $item) {
        // Walk up from the link to the listing card: the largest ancestor that holds no other listing.
        $node = $item['card'];
        $card = null;
        for ($i = 0; $i < 6 && $node->parentNode; $i++) {
            $node = $node->parentNode;
            $otherListing = false;
            foreach ($xp->query('.//a[contains(@href, "/directory/")]', $node) as $other) {
                if (strpos($other->getAttribute('href'), "/directory/$slug") === false) { $otherListing = true; break; }
            }
            if ($otherListing) break;                  // went too far: this container holds other listings
            $card = $node;
        }
        if ($card) {
            $maps = $xp->query('.//a[contains(@href, "google.com/maps") or contains(@href, "maps.google")]', $card);
            if ($maps->length) $item['address'] = trim(preg_replace('/\s+/', ' ', $maps->item(0)->textContent));
            // The card's heading is the most reliable name; then an image's alt text.
            foreach ($xp->query('.//h1|.//h2|.//h3|.//h4|.//h5|.//*[contains(@class, "title")]', $card) as $h) {
                $t = trim(preg_replace('/\s+/', ' ', $h->textContent));
                if ($t !== '' && !preg_match('/learn more|to my trip/i', $t)) { $item['name'] = $t; break; }
            }
            if ($item['name'] === '') {
                foreach ($xp->query('.//img[@alt]', $card) as $img) {
                    $t = trim($img->getAttribute('alt'));
                    if ($t !== '') { $item['name'] = $t; break; }
                }
            }
        }
        if ($item['name'] === '') {
            $item['name'] = ucwords(str_replace('-', ' ', $slug));
        }
        $out[] = [
            'slug'    => $slug,
            'name'    => html_entity_decode($item['name'], ENT_QUOTES | ENT_HTML5, 'UTF-8'),
            'address' => $item['address'],
            'url'     => "https://www.visitcolumbiamo.com/directory/$slug/",
        ];
    }
    return $out;
}

/** The listing's own description, from its page's meta description. */
function fetch_vc_description(string $url): string
{
    $html = http_get($url, 15);
    if ($html === null) return '';
    foreach (['og:description', 'description'] as $key) {
        if (preg_match('#<meta[^>]+(?:property|name)=["\']' . preg_quote($key, '#') . '["\'][^>]+content=["\']([^"\']*)["\']#i', $html, $m)
            || preg_match('#<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']' . preg_quote($key, '#') . '["\']#i', $html, $m)) {
            $desc = trim(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if ($desc !== '') return $desc;
        }
    }
    return '';
}

/**
 * Keeps every Visit Columbia listing ever seen (the page only shows the newest 15), with the
 * day it first appeared. The first run is a baseline, so nothing is marked new on day one.
 */
function merge_vc_listings(?array $fresh, array $vcSeen, string $today, ?callable $describe = null): array
{
    $isBaseline = empty($vcSeen['items']);
    $items = $vcSeen['items'] ?? [];
    $fetches = 0;
    foreach ($fresh ?? [] as $l) {
        if (isset($items[$l['slug']])) {
            // Keep the newest name and address the page shows (earlier runs may have had less to go on).
            if ($l['name'] !== '') $items[$l['slug']]['name'] = $l['name'];
            if ($l['address'] !== '') $items[$l['slug']]['address'] = $l['address'];
            continue;
        }
        $desc = '';
        if (!$isBaseline && $describe && $fetches < VC_MAX_DETAIL_FETCHES) { $desc = $describe($l['url']); $fetches++; }
        $items[$l['slug']] = $l + ['first' => $isBaseline ? 'baseline' : $today, 'description' => $desc];
    }
    $vcSeen['items'] = $items;

    $listings = [];
    foreach ($items as $it) {
        $first = $it['first'];
        $listings[] = [
            'slug'        => $it['slug'],
            'name'        => $it['name'],
            'address'     => $it['address'],
            'url'         => $it['url'],
            'description' => $it['description'] ?? '',
            'firstSeen'   => $first === 'baseline' ? null : $first,
            'isNew'       => $first !== 'baseline' && (strtotime($today) - strtotime($first)) <= NEW_DAYS * 86400,
        ];
    }
    return [$listings, $vcSeen];
}

/**
 * Visit Columbia's listing slug for a restaurant name, the way WordPress builds it:
 * "50 Yard Line Sports Bar & Grill" -> "50-yard-line-sports-bar-grill".
 */
function vc_slug(string $name): string
{
    $s = html_entity_decode($name, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    if (function_exists('transliterator_transliterate')) $s = transliterator_transliterate('Any-Latin; Latin-ASCII', $s);
    elseif (function_exists('iconv')) $s = (string) @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
    $s = strtolower($s);
    $s = str_replace(["'", "\u{2019}", '&', '.'], '', $s);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    return trim($s, '-');
}

/** Slugs worth trying for a name: as written, and without a "(Downtown)"-style note. */
function vc_slug_candidates(string $name): array
{
    $c = [vc_slug($name)];
    $plain = trim(preg_replace('/\([^)]*\)/', ' ', $name));
    if ($plain !== $name) $c[] = vc_slug($plain);
    return array_values(array_unique(array_filter($c)));
}

/** Every listing slug in Visit Columbia's directory, from its public sitemap. Null on failure. */
function fetch_vc_slugs(): ?array
{
    $index = http_get(VC_SITEMAP_INDEX, 20);
    if ($index === null) return null;
    preg_match_all('#<loc>\s*([^<]*directory[^<]*sitemap[^<]*\.xml)\s*</loc>#i', $index, $m);
    $maps = $m[1] ?: ['https://www.visitcolumbiamo.com/directory-sitemap.xml'];
    $slugs = [];
    foreach ($maps as $url) {
        $xml = http_get(html_entity_decode($url), 30);
        if ($xml === null) continue;
        preg_match_all('#<loc>\s*https://www\.visitcolumbiamo\.com/directory/([a-z0-9-]+)/?\s*</loc>#i', $xml, $mm);
        foreach ($mm[1] as $slug) $slugs[strtolower($slug)] = true;
    }
    return $slugs ? array_keys($slugs) : null;
}

/** The restaurant's own website and description from its Visit Columbia listing page. */
function fetch_vc_detail(string $slug): ?array
{
    $url = "https://www.visitcolumbiamo.com/directory/$slug/";
    $html = http_get($url, 15);
    if ($html === null) return null;
    return parse_vc_detail($html) + ['url' => $url];
}

function parse_vc_detail(string $html): array
{
    $out = ['name' => '', 'website' => '', 'description' => ''];
    if (preg_match('#<h1[^>]*>(.*?)</h1>#is', $html, $m)) $out['name'] = trim(html_entity_decode(strip_tags($m[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    if (class_exists('DOMDocument')) {
        $doc = new DOMDocument();
        libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8">' . $html);
        libxml_clear_errors();
        foreach ((new DOMXPath($doc))->query('//a[@href]') as $a) {
            $text = trim(preg_replace('/\s+/', ' ', $a->textContent));
            $href = trim($a->getAttribute('href'));
            // The listing's own site is the "Check out <name>" button.
            if (preg_match('/^check\s+out\b/i', $text) && preg_match('#^https?://#i', $href)
                && !preg_match('#^https?://([^/]+\.)?visitcolumbiamo\.com#i', $href)) {
                $out['website'] = $href;
                break;
            }
        }
    }
    foreach (['og:description', 'description'] as $key) {
        if (preg_match('#<meta[^>]+(?:property|name)=["\']' . preg_quote($key, '#') . '["\'][^>]+content=["\']([^"\']*)["\']#i', $html, $m)
            || preg_match('#<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']' . preg_quote($key, '#') . '["\']#i', $html, $m)) {
            $d = trim(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if ($d !== '') { $out['description'] = $d; break; }
        }
    }
    return $out;
}

/**
 * Matches restaurant names to Visit Columbia listings and reads those listing pages,
 * a batch per refresh, re-reading each about once a month.
 */
function update_vc_details(array $names, array $seen, string $today, ?callable $fetchSlugs = null, ?callable $fetchDetail = null, array $listedSlugs = []): array
{
    $fetchSlugs  = $fetchSlugs  ?? 'fetch_vc_slugs';
    $fetchDetail = $fetchDetail ?? 'fetch_vc_detail';
    $age = function (?string $date) use ($today) { return $date ? (strtotime($today) - strtotime($date)) / 86400 : PHP_INT_MAX; };

    if ($age($seen['vcSlugsDate'] ?? null) >= VC_SITEMAP_MAX_AGE) {
        $slugs = $fetchSlugs();
        if ($slugs) { $seen['vcSlugs'] = $slugs; $seen['vcSlugsDate'] = $today; }
    }
    $known = array_flip($seen['vcSlugs'] ?? []);
    // Slugs read straight off their restaurant directory page are real even if the sitemap lags behind.
    foreach ($listedSlugs as $slug) $known[$slug] = true;
    $details = $seen['vcDetails'] ?? [];

    // $names maps a name to true when we have no website for it yet; those are read first.
    $queue = [];
    foreach ($names as $name => $needsWebsite) {
        foreach (vc_slug_candidates((string) $name) as $slug) {
            if (!isset($known[$slug])) continue;
            if ($age($details[$slug]['fetched'] ?? null) >= VC_DETAIL_MAX_AGE) {
                $key = ($needsWebsite ? '0' : '1') . ($details[$slug]['fetched'] ?? '0000-00-00');
                if (!isset($queue[$slug]) || $key < $queue[$slug]) $queue[$slug] = $key;
            }
            break;
        }
    }
    asort($queue);   // places without a website first, then never-read, then oldest
    $done = 0;
    foreach (array_keys($queue) as $slug) {
        if ($done >= VC_MAX_DETAIL_FETCHES) break;
        $d = $fetchDetail($slug);
        $done++;
        if ($d === null) continue;
        $details[$slug] = $d + ['fetched' => $today];
        if ($done < VC_MAX_DETAIL_FETCHES) usleep(250000);   // be polite to their server
    }
    $seen['vcDetails'] = $details;

    // A description that shows up on several listings is site boilerplate, not the restaurant's.
    $counts = array_count_values(array_filter(array_column($details, 'description')));
    $public = [];
    foreach ($details as $slug => $d) {
        $desc = ($d['description'] ?? '') !== '' && ($counts[$d['description']] ?? 0) < 3 ? $d['description'] : '';
        if (($d['website'] ?? '') === '' && $desc === '') continue;
        $public[$slug] = ['name' => $d['name'] ?? '', 'website' => $d['website'] ?? '', 'description' => $desc, 'url' => $d['url'] ?? "https://www.visitcolumbiamo.com/directory/$slug/"];
    }
    $seen['vcStats'] = ['sitemapSlugs' => count($seen['vcSlugs'] ?? []), 'pagesRead' => count($details), 'readThisRun' => $done, 'waiting' => max(0, count($queue) - $done)];
    return [$public, $seen];
}

/**
 * Dietary options a page's text mentions. Keep these patterns in step with DIET_WORDS in index.html.
 * Mentions right after "no", "not" or "non-" don't count ("no vegan options", "non-vegan").
 */
function diet_mentions(string $text): array
{
    $patterns = [
        'vegan'       => '/\bvegan\b|\bplant[\s-]based\b/i',
        'vegetarian'  => '/\bvegetarian\b|\bmeatless\b/i',
        'gluten_free' => '/\bgluten[\s-]?free\b/i',
        'dairy_free'  => '/\bdairy[\s-]?free\b|\bnon[\s-]?dairy\b|\blactose[\s-]?free\b/i',
        'halal'       => '/\bhalal\b/i',
        'kosher'      => '/\bkosher\b(?![\s-]+(?:salt|pickles?|dills?|style|hot\s*dogs?))/i',
    ];
    $found = [];
    foreach ($patterns as $tag => $re) {
        if (!preg_match_all($re, $text, $m, PREG_OFFSET_CAPTURE)) continue;
        foreach ($m[0] as [$word, $pos]) {
            $before = substr($text, max(0, $pos - 24), min(24, $pos));
            if (preg_match('/\b(no|not|non|without)[\s-]+(?:\w+\s+)?$/i', $before) && !preg_match('/^non[\s-]?dairy/i', $word)) continue;
            $found[] = $tag;
            break;
        }
    }
    if (in_array('vegan', $found, true) && !in_array('vegetarian', $found, true)) $found[] = 'vegetarian';   // vegan food is vegetarian
    return $found;
}

/** Visible text of an HTML page (meta description included), without scripts or styles. */
function page_text(string $html): string
{
    $meta = '';
    if (preg_match_all('#<meta[^>]+(?:name|property)=["\'](?:og:)?description["\'][^>]*>#i', $html, $mm)) {
        foreach ($mm[0] as $tag) if (preg_match('#content=["\']([^"\']*)#i', $tag, $c)) $meta .= ' ' . $c[1];
    }
    $html = preg_replace('#<(script|style|noscript|svg|template)\b.*?</\1>#is', ' ', $html);
    $text = html_entity_decode(strip_tags(preg_replace('#<(br|p|div|li|h\d)\b#i', ' <$1', (string) $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return preg_replace('/\s+/u', ' ', $meta . ' ' . $text);
}

/** The site's menu page, if the home page links to one on the same site. */
function menu_link(string $html, string $base): ?string
{
    if (!preg_match_all('#<a\b[^>]*href=["\']([^"\'\#]+)["\'][^>]*>(.*?)</a>#is', $html, $m, PREG_SET_ORDER)) return null;
    $baseHost = strtolower((string) parse_url($base, PHP_URL_HOST));
    foreach ($m as [, $href, $label]) {
        $label = trim(strip_tags($label));
        if (!preg_match('/\bmenus?\b/i', $label . ' ' . $href) || preg_match('/\.(pdf|jpe?g|png)(\?|$)/i', $href)) continue;
        $href = html_entity_decode($href);
        if (preg_match('#^https?://#i', $href)) $url = $href;
        elseif (strpos($href, '//') === 0) $url = 'https:' . $href;
        elseif (strpos($href, '/') === 0) $url = preg_replace('#^(https?://[^/]+).*$#i', '$1', $base) . $href;
        elseif (!preg_match('#^[a-z]+:#i', $href)) {
            $path = (string) (parse_url($base, PHP_URL_PATH) ?: '/');
            $url = preg_replace('#^(https?://[^/]+).*$#i', '$1', $base) . substr($path, 0, strrpos($path, '/') + 1) . $href;
        }
        else continue;   // mailto:, tel: and the like
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        if ($host === $baseHost || preg_replace('/^www\./', '', $host) === preg_replace('/^www\./', '', $baseHost)) return $url;
    }
    return null;
}

/** Host used as the key for a website ("www.example.com" -> "example.com"); '' when it shouldn't be scanned. */
function site_key(string $url): string
{
    if (!preg_match('#^https?://#i', $url)) return '';
    $host = preg_replace('/^www\./', '', strtolower((string) parse_url($url, PHP_URL_HOST)));
    return ($host === '' || preg_match(SITE_SCAN_SKIP, $host . '.')) ? '' : $host;
}

/** Reads one restaurant website (home page plus its menu page) for dietary words. Null if unreachable. */
function scan_site(string $url): ?array
{
    $home = http_get($url, 8);
    if ($home === null) return null;
    $text = page_text($home);
    $menu = menu_link($home, $url);
    if ($menu && $menu !== $url) {
        $page = http_get($menu, 8);
        if ($page !== null) $text .= ' ' . page_text($page);
    }
    return diet_mentions($text);
}

/**
 * Reads restaurant websites for dietary words, a batch per refresh, each about once a month.
 * $sites maps a host to a URL on it. Returns [host => [tags]] for hosts that mention any, and $seen.
 */
function update_site_diet(array $sites, array $seen, string $today, ?callable $scan = null): array
{
    $scan = $scan ?? 'scan_site';
    $scanned = $seen['siteDiet'] ?? [];
    $age = function (?string $date) use ($today) { return $date ? (strtotime($today) - strtotime($date)) / 86400 : PHP_INT_MAX; };
    $queue = [];
    foreach ($sites as $host => $url) {
        if ($age($scanned[$host]['checked'] ?? null) >= SITE_SCAN_MAX_AGE) $queue[$host] = $scanned[$host]['checked'] ?? '0000-00-00';
    }
    asort($queue);   // never-read first, then oldest
    $start = microtime(true);
    $done = 0;
    foreach (array_keys($queue) as $host) {
        if ($done >= SITE_SCAN_PER_RUN || microtime(true) - $start > SITE_SCAN_SECONDS) break;
        $tags = $scan($sites[$host]);
        $done++;
        // An unreachable site is tried again next month rather than every day.
        $scanned[$host] = ['checked' => $today, 'tags' => $tags ?? ($scanned[$host]['tags'] ?? [])];
    }
    $seen['siteDiet'] = $scanned;
    $public = [];
    foreach ($scanned as $host => $s) if (!empty($s['tags']) && isset($sites[$host])) $public[$host] = $s['tags'];
    $seen['siteDietStats'] = ['sites' => count($sites), 'read' => count(array_intersect_key($scanned, $sites)), 'readThisRun' => $done];
    return [$public, $seen];
}

function write_atomic(string $file, string $data): void
{
    $tmp = $file . '.tmp' . getmypid();
    if (file_put_contents($tmp, $data) !== false) rename($tmp, $file);
}

function rebuild(string $dir, ?array $previous): ?string
{
    $lock = fopen("$dir/refresh.lock", 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return null; // another request is already refreshing

    $today  = date('Y-m-d');
    $seenFile = "$dir/seen.json";
    $seen = is_file($seenFile) ? (json_decode(file_get_contents($seenFile), true) ?: []) : [];

    $places = fetch_places();
    $placesOk = $places !== null;
    if ($placesOk) {
        $osmSeen = ['baseline' => $seen['baseline'] ?? null, 'ids' => $seen['ids'] ?? []];
        [$places, $osmSeen] = stamp_first_seen($places, $osmSeen, $today);
        $seen['baseline'] = $osmSeen['baseline'];
        $seen['ids'] = $osmSeen['ids'];
    } else {
        $places = $previous['places'] ?? [];   // keep the last good list rather than emptying the page
    }

    $vcFresh = fetch_visit_columbia();
    [$vcListings, $seen['vc']] = merge_vc_listings($vcFresh, $seen['vc'] ?? [], $today);

    // Every name we know, to look up on Visit Columbia: the curated list, the map, and their newest listings.
    $names = [];   // name => true when we have no real website for it yet
    $realSite = function ($url) { return $url && !preg_match('#(google\.|insidecolumbia|comomag|visitcolumbiamo|discoverthedistrict|939theeagle|themaneater)#i', $url); };
    $curated = @json_decode((string) @file_get_contents(__DIR__ . '/curated.json'), true);
    foreach (is_array($curated) ? $curated : [] as $r) {
        if (($r['status'] ?? '') !== 'closed' && !empty($r['name'])) $names[$r['name']] = !$realSite($r['website'] ?? '');
    }
    foreach ($places as $p) {
        $n = $p['tags']['name'] ?? '';
        if ($n !== '' && !isset($names[$n])) $names[$n] = !$realSite($p['tags']['website'] ?? $p['tags']['contact:website'] ?? '');
    }
    foreach ($vcListings as $l) $names[$l['slug']] = true;
    [$vcDetails, $seen] = update_vc_details($names, $seen, $today, null, null, array_column($vcListings, 'slug'));

    // Every restaurant website we know, to read for dietary words.
    $sites = [];
    $addSite = function ($url) use (&$sites) { $k = site_key((string) $url); if ($k !== '' && !isset($sites[$k])) $sites[$k] = $url; };
    foreach (is_array($curated) ? $curated : [] as $r) if (($r['status'] ?? '') !== 'closed') $addSite($r['website'] ?? '');
    foreach ($places as $p) $addSite($p['tags']['website'] ?? $p['tags']['contact:website'] ?? '');
    foreach ($vcDetails as $d) $addSite($d['website'] ?? '');
    [$siteDiet, $seen] = update_site_diet($sites, $seen, $today);
    write_atomic($seenFile, json_encode($seen, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    $headlines = fetch_headlines();
    if (!$headlines && !empty($previous['headlines'])) $headlines = $previous['headlines'];

    $payload = json_encode([
        'updated'      => gmdate('c'),
        'placesOk'     => $placesOk,
        'placesUpdated'=> $placesOk ? gmdate('c') : ($previous['placesUpdated'] ?? null),
        'places'       => $places,
        'vcOk'         => $vcFresh !== null && count($vcFresh) > 0,
        'visitColumbia'=> $vcListings,
        'vcDetails'    => (object) $vcDetails,
        'vcStats'      => $seen['vcStats'] ?? null,
        'siteDiet'     => (object) $siteDiet,
        'siteDietStats'=> $seen['siteDietStats'] ?? null,
        'headlines'    => $headlines,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    write_atomic("$dir/data.json", $payload);
    // If the map fetch failed, mark the cache as nearly expired so it retries in about an hour.
    if (!$placesOk) @touch("$dir/data.json", time() - CACHE_TTL + 3600);
    flock($lock, LOCK_UN);
    fclose($lock);
    return $payload;
}

if (defined('COMO_LIB_ONLY')) return;

// ---- Request handling ----
date_default_timezone_set('America/Chicago');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');

$dir = __DIR__ . '/cache';
if (!is_dir($dir)) @mkdir($dir, 0755, true);
if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n");

$cacheFile = "$dir/data.json";
$cached    = is_file($cacheFile) ? file_get_contents($cacheFile) : null;
$age       = $cached ? time() - filemtime($cacheFile) : PHP_INT_MAX;
$manual    = isset($_GET['refresh']) && $age > MANUAL_MIN_AGE;

if ($cached && $age <= CACHE_TTL && !$manual) {
    if (isset($_GET['refresh'])) {
        // Asked to refresh too soon: say so, and when it will be allowed.
        $data = json_decode($cached, true) ?: [];
        $data = ['refreshNote' => 'Not refreshed: the last refresh was ' . round($age / 60) . ' minutes ago. Try again after '
            . date('g:i A', filemtime($cacheFile) + MANUAL_MIN_AGE + 60) . ' (Central).'] + $data;
        echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo $cached;
    exit;
}

if ($cached && !$manual) {
    // Stale: answer right away with yesterday's data, then refresh after the response is sent.
    ignore_user_abort(true);
    echo $cached;
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
    else { @ob_end_flush(); flush(); }
    set_time_limit(300);
    rebuild($dir, json_decode($cached, true));
    exit;
}

set_time_limit(300);
$fresh = rebuild($dir, $cached ? json_decode($cached, true) : null);
if ($fresh !== null) {
    echo $fresh;
} elseif ($cached) {
    echo $cached;
} else {
    http_response_code(503);
    echo json_encode(['error' => 'Data is being refreshed. Try again in a minute.']);
}
