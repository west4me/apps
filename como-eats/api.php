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
    ['Visit Columbia',  'https://www.visitcolumbiamo.com/wp-json/wp/v2/posts?per_page=3&_fields=title,link,date'],
];
const KEEP_TAGS = [
    'name', 'cuisine', 'amenity', 'shop', 'addr:housenumber', 'addr:street', 'addr:postcode',
    'phone', 'contact:phone', 'website', 'contact:website', 'opening_hours',
    'delivery', 'drive_through', 'takeaway', 'description',
];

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
    $places = fetch_places();
    $placesOk = $places !== null;
    if ($placesOk) {
        $seenFile = "$dir/seen.json";
        $seen = is_file($seenFile) ? (json_decode(file_get_contents($seenFile), true) ?: []) : [];
        [$places, $seen] = stamp_first_seen($places, $seen, $today);
        write_atomic($seenFile, json_encode($seen));
    } else {
        $places = $previous['places'] ?? [];   // keep the last good list rather than emptying the page
    }
    $headlines = fetch_headlines();
    if (!$headlines && !empty($previous['headlines'])) $headlines = $previous['headlines'];

    $payload = json_encode([
        'updated'      => gmdate('c'),
        'placesOk'     => $placesOk,
        'placesUpdated'=> $placesOk ? gmdate('c') : ($previous['placesUpdated'] ?? null),
        'places'       => $places,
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
    set_time_limit(120);
    rebuild($dir, json_decode($cached, true));
    exit;
}

set_time_limit(120);
$fresh = rebuild($dir, $cached ? json_decode($cached, true) : null);
if ($fresh !== null) {
    echo $fresh;
} elseif ($cached) {
    echo $cached;
} else {
    http_response_code(503);
    echo json_encode(['error' => 'Data is being refreshed. Try again in a minute.']);
}
