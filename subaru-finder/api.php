<?php
/**
 * Subaru Finder data feed.
 *
 * Searches live dealer inventory through the MarketCheck Inventory Search API for
 * used and certified Subarus near Columbia, MO with 50,000 miles or less, then
 * marks which ones are confirmed to have heated seats and blind spot detection.
 * Results are cached in ./cache so the free plan (500 calls a month) lasts.
 *
 *   api.php            cached results (re-searched automatically when older than CACHE_TTL)
 *   api.php?refresh=1  search now, if the cache is older than MANUAL_MIN_AGE
 *   api.php?status=1   setup check: is the key file present, calls used this month
 *
 * The MarketCheck API key lives in ~/marketcheck-key.txt (or ~/.marketcheck-key) in the hosting account's
 * home folder (outside the website), the same way deploy.php keeps its secret.
 */

const ZIP            = '65201';      // Columbia, MO
const RADIUS         = 35;           // miles; covers Columbia plus Jefferson City
const MAX_MILES      = 50000;
const MAKE           = 'Subaru';
const CACHE_TTL      = 86400;        // re-search automatically once a day
const MANUAL_MIN_AGE = 1800;         // the "Search again" button works every 30 minutes
const MONTHLY_BUDGET = 450;          // stop calling the API before the free 500 runs out
const PAGE_ROWS      = 50;           // MarketCheck's maximum per call
const MAX_PAGES      = 4;
const KEY_FILE       = '.marketcheck-key';
const API_BASE       = 'https://api.marketcheck.com/v2/search/car/active';

if (!defined('MC_API_BASE')) define('MC_API_BASE', API_BASE);
if (!defined('SF_HOME')) define('SF_HOME', preg_replace('#/public_html(/.*)?$#', '', __DIR__));
if (!defined('SF_CACHE')) define('SF_CACHE', __DIR__ . '/cache');

/** The patterns that decide whether a listing's features include what Mom asked for. */
const WANT = [
    'heated' => '/heat(ed)?[\s-]*(front[\s-]*)?seat|seat[s]?[\s-]*heat/i',
    'blind'  => '/blind[\s-]*spot/i',
];

function sf_json(int $code, array $data): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function sf_key(): string
{
    $k = getenv('MARKETCHECK_API_KEY');
    foreach ([KEY_FILE, 'marketcheck-key.txt'] as $f) {
        if ($k) break;
        $k = @file_get_contents(SF_HOME . '/' . $f);
    }
    return $k ? trim((string)$k) : '';
}

function sf_read(string $name): ?array
{
    $raw = @file_get_contents(SF_CACHE . '/' . $name);
    $data = $raw === false ? null : json_decode($raw, true);
    return is_array($data) ? $data : null;
}

function sf_write(string $name, array $data): void
{
    if (!is_dir(SF_CACHE)) @mkdir(SF_CACHE, 0755, true);
    $tmp = SF_CACHE . '/' . $name . '.tmp';
    if (@file_put_contents($tmp, json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) !== false) {
        @rename($tmp, SF_CACHE . '/' . $name);
    }
}

/** Calls this month, so a bug or a busy day can't run past the free plan. */
function sf_usage(): array
{
    $u = sf_read('usage.json') ?? [];
    $month = date('Y-m');
    if (($u['month'] ?? '') !== $month) $u = ['month' => $month, 'calls' => 0];
    return $u;
}

function sf_count_call(): void
{
    $u = sf_usage();
    $u['calls']++;
    sf_write('usage.json', $u);
}

/** One MarketCheck call. Returns decoded JSON, or throws with a readable reason. */
function mc_get(array $params, string $key): array
{
    if (sf_usage()['calls'] >= MONTHLY_BUDGET) {
        throw new RuntimeException('Monthly search limit reached (' . MONTHLY_BUDGET . ' calls). Showing the last results until next month.');
    }
    $params['api_key'] = $key;
    $url = MC_API_BASE . (strpos(MC_API_BASE, '?') === false ? '?' : '&') . http_build_query($params);
    sf_count_call();

    if (!preg_match('#^https?://#', $url)) {                  // local file (tests only)
        $body = @file_get_contents(preg_replace('#\?.*$#', '', $url));
        $code = $body === false ? 0 : 200;
    } elseif (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 30,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_USERAGENT      => 'SubaruFinder/1.0 (+https://williamcunningham.me/apps/subaru-finder/)',
        ]);
        $body = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $body = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 30, 'ignore_errors' => true]]));
        $code = 200;
        foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+ (\d{3})#', $h, $m)) $code = (int)$m[1];
    }
    if ($body === false || $body === null) throw new RuntimeException('Could not reach MarketCheck.');
    $json = json_decode($body, true);
    if ($code === 401 || $code === 403) throw new RuntimeException('MarketCheck refused the API key. Check ~/' . KEY_FILE . '.');
    if ($code === 429) throw new RuntimeException('MarketCheck says too many requests. Try again later.');
    if ($code < 200 || $code >= 300 || !is_array($json)) {
        $why = is_array($json) ? ($json['message'] ?? $json['error'] ?? '') : '';
        throw new RuntimeException('MarketCheck error ' . $code . ($why ? ': ' . (is_string($why) ? $why : json_encode($why)) : ''));
    }
    return $json;
}

function base_params(): array
{
    return [
        'make'        => MAKE,
        'zip'         => ZIP,
        'radius'      => RADIUS,
        'miles_range' => '0-' . MAX_MILES,
        'rows'        => PAGE_ROWS,
        'sort_by'     => 'price',
        'sort_order'  => 'asc',
    ];
}

/** Every listing for $params, following pages. Also returns facets from the first page. */
function mc_all(array $params, string $key): array
{
    $listings = [];
    $facets = [];
    $total = null;
    for ($page = 0; $page < MAX_PAGES; $page++) {
        $json = mc_get($params + ['start' => $page * PAGE_ROWS], $key);
        if ($page === 0) $facets = $json['facets'] ?? [];
        $total = (int)($json['num_found'] ?? 0);
        $rows = $json['listings'] ?? [];
        foreach ($rows as $l) if (is_array($l)) $listings[] = $l;
        if (count($rows) < PAGE_ROWS || count($listings) >= $total) break;
        unset($params['facets']);
    }
    return [$listings, $facets, $total];
}

/** Facet values that match each wanted feature, e.g. "Heated Front Seats". */
function pick_feature_names(array $facets): array
{
    $values = [];
    foreach (['high_value_features', 'features'] as $f) {
        foreach ($facets[$f] ?? [] as $row) {
            $v = is_array($row) ? ($row['item'] ?? $row['value'] ?? '') : (string)$row;
            if ($v !== '') $values[] = $v;
        }
    }
    $picked = [];
    foreach (WANT as $want => $re) {
        $picked[$want] = array_slice(array_values(array_filter($values, fn($v) => preg_match($re, $v))), 0, 2);
    }
    return $picked;
}

/** All text in a listing that could name a feature. */
function feature_text(array $l): string
{
    $bits = [];
    foreach (['extra', 'features', 'high_value_features', 'options', 'options_packages', 'seller_comments'] as $k) {
        if (isset($l[$k])) $bits[] = is_string($l[$k]) ? $l[$k] : json_encode($l[$k]);
    }
    return implode(' ', $bits);
}

function keep(?string $s): string
{
    return trim(preg_replace('/\s+/', ' ', (string)$s));
}

function https_or_empty(?string $u): string
{
    return (is_string($u) && preg_match('#^https://#i', $u)) ? $u : '';
}

function normalize(array $l, array $confirmed): ?array
{
    $b = $l['build'] ?? [];
    $d = $l['dealer'] ?? [];
    $type = strtolower((string)($l['inventory_type'] ?? $l['car_type'] ?? 'used'));
    if ($type === 'new') return null;
    $miles = (int)($l['miles'] ?? 0);
    if ($miles > MAX_MILES) return null;
    if (strcasecmp((string)($b['make'] ?? MAKE), MAKE) !== 0) return null;

    $id = (string)($l['id'] ?? $l['vin'] ?? '');
    $text = feature_text($l);
    $has = [];
    foreach (WANT as $want => $re) {
        $has[$want] = isset($confirmed[$want][$id]) || ($text !== '' && preg_match($re, $text) === 1);
    }
    $street = keep(($d['street'] ?? '') . ', ' . ($d['city'] ?? '') . ', ' . ($d['state'] ?? ''));
    return [
        'id'        => $id,
        'vin'       => preg_match('/^[A-HJ-NPR-Z0-9]{17}$/', strtoupper((string)($l['vin'] ?? ''))) ? strtoupper($l['vin']) : '',
        'year'      => (int)($b['year'] ?? 0),
        'model'     => keep($b['model'] ?? ''),
        'trim'      => keep($b['trim'] ?? ''),
        'title'     => keep($l['heading'] ?? ''),
        'price'     => isset($l['price']) ? (int)round((float)$l['price']) : null,
        'miles'     => $miles,
        'cityMpg'   => isset($b['city_mpg']) ? (int)$b['city_mpg'] : null,
        'hwyMpg'    => isset($b['highway_mpg']) ? (int)$b['highway_mpg'] : null,
        'certified' => $type === 'certified' || !empty($l['is_certified']),
        'dealer'    => keep($d['name'] ?? ''),
        'address'   => trim($street, ', '),
        'phone'     => keep($d['phone'] ?? ''),
        'distance'  => isset($l['dist']) ? round((float)$l['dist'], 1) : null,
        'url'       => https_or_empty($l['vdp_url'] ?? ''),
        'color'     => keep($l['exterior_color'] ?? ''),
        'daysListed'=> isset($l['dom']) ? (int)$l['dom'] : null,
        'heated'    => $has['heated'],
        'blind'     => $has['blind'],
    ];
}

/** Runs the searches and returns the payload the page reads. */
function search_now(string $key): array
{
    // 1. Every used/certified Subaru under the mileage cap, plus the list of feature names.
    $params = base_params() + ['facets' => 'high_value_features|0|200'];
    [$all, $facets, $total] = mc_all($params, $key);

    // 2. For each wanted feature, a second search filtered by that feature confirms which cars have it.
    $names = pick_feature_names($facets);
    $confirmed = ['heated' => [], 'blind' => []];
    $checked = [];
    foreach ($names as $want => $list) {
        if (!$list) continue;
        $checked[$want] = $list;
        foreach ($list as $name) {
            [$hits] = mc_all(base_params() + ['high_value_features' => $name], $key);
            foreach ($hits as $h) $confirmed[$want][(string)($h['id'] ?? $h['vin'] ?? '')] = true;
        }
    }

    $cars = [];
    $seen = [];
    foreach ($all as $l) {
        $c = normalize($l, $confirmed);
        if (!$c) continue;
        $dedupe = $c['vin'] ?: $c['id'];
        if (isset($seen[$dedupe])) continue;
        $seen[$dedupe] = true;
        $cars[] = $c;
    }
    usort($cars, fn($a, $b) => ($a['price'] ?? PHP_INT_MAX) <=> ($b['price'] ?? PHP_INT_MAX));

    return [
        'ok'          => true,
        'searchedAt'  => date('c'),
        'criteria'    => ['make' => MAKE, 'zip' => ZIP, 'radius' => RADIUS, 'maxMiles' => MAX_MILES],
        'featureNames'=> $checked,
        'totalFound'  => $total,
        'cars'        => $cars,
    ];
}

if (defined('SF_LIB_ONLY')) return;

// ---- Request handling ----
$key = sf_key();
$cache = sf_read('results.json');
$age = $cache ? time() - strtotime($cache['searchedAt'] ?? '1970-01-01') : PHP_INT_MAX;

if (isset($_GET['status'])) {
    sf_json(200, [
        'keyFile'     => $key !== '' ? 'found' : 'missing: create marketcheck-key.txt in your home folder (next to public_html) with your MarketCheck API key',
        'callsThisMonth' => sf_usage()['calls'],
        'monthlyBudget'  => MONTHLY_BUDGET,
        'lastSearch'  => $cache['searchedAt'] ?? null,
    ]);
}

if ($key === '') {
    sf_json(200, ($cache ?? ['cars' => []]) + ['ok' => false, 'setup' => true,
        'message' => 'Live search needs a free MarketCheck API key saved in marketcheck-key.txt in your home folder on the server.']);
}

$manual = isset($_GET['refresh']);
$stale  = $age > CACHE_TTL;
$canManual = $age > MANUAL_MIN_AGE;

if (!$stale && !($manual && $canManual)) {
    $note = $manual ? 'Searched ' . round($age / 60) . ' minutes ago. You can search again in ' . max(1, ceil((MANUAL_MIN_AGE - $age) / 60)) . ' minutes.' : null;
    sf_json(200, $cache + ['fromCache' => true, 'note' => $note]);
}

if (!is_dir(SF_CACHE)) @mkdir(SF_CACHE, 0755, true);
$lock = @fopen(SF_CACHE . '/search.lock', 'c') ?: @fopen(sys_get_temp_dir() . '/subaru-finder.lock', 'c');
if ($lock && !flock($lock, LOCK_EX | LOCK_NB)) {
    sf_json(200, ($cache ?? ['cars' => []]) + ['ok' => (bool)$cache, 'fromCache' => true, 'note' => 'A search is already running. Try again in a minute.']);
}

set_time_limit(120);
try {
    $fresh = search_now($key);
    sf_write('results.json', $fresh);
    sf_json(200, $fresh);
} catch (Throwable $e) {
    if ($cache) sf_json(200, $cache + ['fromCache' => true, 'note' => 'Live search failed, showing the last results. ' . $e->getMessage()]);
    sf_json(502, ['ok' => false, 'cars' => [], 'message' => $e->getMessage()]);
}
