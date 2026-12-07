<?php
/**
 * Subaru Finder data feed.
 *
 * Searches live dealer inventory through the MarketCheck Inventory Search API for
 * used and certified Subarus near Columbia, MO with 100,000 miles or less, then
 * records which features each car has (heated seats, blind spot and more) for filtering.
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
const MAX_MILES      = 100000;       // the page shows 50,000 or less by default; users can raise it
const MAKE           = 'Subaru';
const CACHE_TTL      = 86400;        // re-search automatically once a day
const MANUAL_MIN_AGE = 1800;         // the "Search again" button works every 30 minutes
const MONTHLY_BUDGET = 450;          // stop calling the API before the free 500 runs out
const PAGE_ROWS      = 50;           // MarketCheck's maximum per call
const MAX_PAGES      = 4;
const KEY_FILE       = '.marketcheck-key';
const API_BASE       = 'https://api.marketcheck.com/v2/search/car/active';
const LISTING_BASE   = 'https://api.marketcheck.com/v2/listing/car/';   // + listing id: one car, with extra.features

if (!defined('MC_API_BASE')) define('MC_API_BASE', API_BASE);
if (!defined('MC_LISTING_BASE')) define('MC_LISTING_BASE', LISTING_BASE);
if (!defined('SF_HOME')) define('SF_HOME', preg_replace('#/public_html(/.*)?$#', '', __DIR__));
if (!defined('SF_CACHE')) define('SF_CACHE', __DIR__ . '/cache');

const DATA_VERSION      = 6;      // bump when the shape of results.json changes; forces a fresh search
const DETAILS_PER_RUN   = 30;     // cars whose equipment list is looked up per search (1 call each, once per car ever)
const FEATURE_RESERVE   = 40;     // stop looking up features when fewer calls than this are left this month

/**
 * Features you can filter by: [label, pattern]. Each pattern is matched against every
 * line of a car's equipment list. Order here is the order the buttons appear on the page.
 */
const FEATURES = [
    'heated'      => ['Heated seats',            '/heat(ed)?[\s-]*(front[\s-]*)?seat|seat[s]?[\s-]*heat/i', 2],
    'blind'       => ['Blind spot',              '/blind[\s-]*spot/i', 2],
    'crossTraffic'=> ['Rear cross-traffic alert','/cross[\s-]*traffic/i', 1],
    'parking'     => ['Parking sensors / reverse braking', '/park(ing)?[\s-]*(sensor|assist|aid|distance)|reverse[\s-]*(auto(matic)?[\s-]*)?brak/i', 2],
    'adaptive'    => ['Adaptive cruise',         '/adaptive[\s-]*cruise/i', 1],
    'lane'        => ['Lane keep assist',        '/lane[\s-]*(keep|depart|center)/i', 1],
    'powerSeat'   => ['Power driver seat',       '/power[\s-]*(adjustable[\s-]*)?(driver|front)?[\s-]*seat/i', 1],
    'memorySeat'  => ['Memory seat',             '/memory[\s-]*seat|seat[\s-]*memory/i', 1],
    'heatedWheel' => ['Heated steering wheel',   '/heated[\s-]*steering/i', 1],
    'camera'      => ['Backup camera',           '/back[\s-]*up[\s-]*camera|rear[\s-]*(view|vision)[\s-]*camera/i', 1],
    'surround'    => ['360° camera',             '/surround[\s-]*view|360[\s-]*(°|deg|view|camera|parking)|bird.?s[\s-]*eye/i', 1],
    'carplay'     => ['Apple CarPlay / Android Auto', '/car[\s-]*play|android[\s-]*auto/i', 1],
    'navigation'  => ['Navigation',              '/navigation/i', 1],
    'sunroof'     => ['Sunroof / moonroof',      '/sun[\s-]*roof|moon[\s-]*roof|panoram/i', 1],
    'leather'     => ['Leather / leatherette seats',           '/leather/i', 1],
    'liftgate'    => ['Power liftgate',          '/power[\s-]*(lift|tail|rear)[\s-]*gate|hands[\s-]*free[\s-]*(lift|tail)gate/i', 1],
    'keyless'     => ['Keyless / remote start',  '/keyless|push[\s-]*button[\s-]*start|proximity[\s-]*key|remote[\s-]*(engine[\s-]*)?start/i', 1],
    'thirdRow'    => ['Third-row seats',         '/third[\s-]*row|3rd[\s-]*row/i', 1],
    'audio'       => ['Premium audio',           '/harman|premium[\s-]*(audio|sound)/i', 1],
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
function mc_get(array $params, string $key, string $base = ''): array
{
    if (sf_usage()['calls'] >= MONTHLY_BUDGET) {
        throw new RuntimeException('Monthly search limit reached (' . MONTHLY_BUDGET . ' calls). Showing the last results until next month.');
    }
    $params['api_key'] = $key;
    $base = $base ?: MC_API_BASE;
    $url = $base . (strpos($base, '?') === false ? '?' : '&') . http_build_query($params);
    sf_count_call();

    if (!preg_match('#^https?://#', $url)) {                  // local file (tests only)
        $body = defined('MC_TEST_HANDLER') ? call_user_func(MC_TEST_HANDLER, $params, $base) : @file_get_contents(preg_replace('#\?.*$#', '', $url));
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
    if ($code === 401 || $code === 403) throw new RuntimeException('MarketCheck refused the API key. Check marketcheck-key.txt in your home folder.');
    if ($code === 429) throw new RuntimeException('MarketCheck says too many requests. Try again later.');
    if ($code < 200 || $code >= 300 || !is_array($json)) {
        $why = is_array($json) ? ($json['message'] ?? $json['error'] ?? '') : '';
        throw new RuntimeException('MarketCheck error ' . $code . ($why ? ': ' . (is_string($why) ? $why : json_encode($why)) : ''));
    }
    return $json;
}

/** Used (including certified) Subarus near Columbia under the mileage cap. */
function base_params(): array
{
    return [
        'make'        => MAKE,
        'car_type'    => 'used',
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

/** Feature keys (from FEATURES) found in a list of equipment lines. */
function match_features(array $lines, string $model = ''): array
{
    $found = [];
    foreach ($lines as $v) {
        if (!is_string($v) || $v === '') continue;
        // "Third row seat: none", "Navigation not available" and the like don't count.
        if (preg_match('/:\s*(none|no|n\/a|not available)\b|\bnot (available|equipped|included)\b|\bwithout\b|\bdelete\b/i', $v)) continue;
        foreach (FEATURES as $key => [$label, $re]) {
            if ($key === 'heated' && preg_match('/steering|rear[\s-]*seat|second[\s-]*row/i', $v)) continue;
            if ($key === 'powerSeat' && preg_match('/memory|passenger/i', $v)) continue;
            if (preg_match($re, $v)) $found[$key] = true;
        }
    }
    // Only the Ascent (and the old Tribeca) has a third row; other "3rd row" lines are about something else.
    if ($model !== '' && !preg_match('/ascent|tribeca/i', $model)) unset($found['thirdRow']);
    return array_keys($found);
}

/** A car's equipment lines from the single-listing endpoint (extra.features and friends). Null if none listed. */
function fetch_equipment(string $listingId, string $key): ?array
{
    $json = mc_get([], $key, MC_LISTING_BASE . rawurlencode($listingId));
    $x = $json['extra'] ?? [];
    $lines = [];
    foreach (['features', 'high_value_features', 'options', 'options_packages'] as $k) {
        $v = $x[$k] ?? $json[$k] ?? null;
        if (is_string($v)) $v = preg_split('/[|,;]/', $v);
        if (is_array($v)) foreach ($v as $item) $lines[] = is_array($item) ? implode(' ', array_filter($item, 'is_string')) : (string)$item;
    }
    return $lines ? $lines : null;
}

function keep(?string $s): string
{
    return trim(preg_replace('/\s+/', ' ', (string)$s));
}

function https_or_empty(?string $u): string
{
    return (is_string($u) && preg_match('#^https://#i', $u)) ? $u : '';
}

function car_key(array $l): string
{
    $vin = strtoupper((string)($l['vin'] ?? ''));
    return preg_match('/^[A-HJ-NPR-Z0-9]{17}$/', $vin) ? $vin : (string)($l['id'] ?? '');
}

function normalize(array $l): ?array
{
    $b = $l['build'] ?? [];
    $d = $l['dealer'] ?? [];
    $type = strtolower((string)($l['inventory_type'] ?? $l['car_type'] ?? 'used'));
    if ($type === 'new') return null;
    $miles = (int)($l['miles'] ?? 0);
    if ($miles > MAX_MILES) return null;
    if (strcasecmp((string)($b['make'] ?? MAKE), MAKE) !== 0) return null;

    $key = car_key($l);
    $street = keep(($d['street'] ?? '') . ', ' . ($d['city'] ?? '') . ', ' . ($d['state'] ?? ''));
    return [
        'id'        => $key,
        'vin'       => strlen($key) === 17 ? $key : '',
        'year'      => (int)($b['year'] ?? 0),
        'model'     => preg_match('/^[A-Z]{4,}$/', keep($b['model'] ?? '')) ? ucfirst(strtolower(keep($b['model']))) : keep($b['model'] ?? ''),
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
    ];
}

/** Runs the searches and returns the payload the page reads. */
function search_now(string $key, bool $manual): array
{
    [$all, , $total] = mc_all(base_params(), $key);

    $cars = [];
    $listingIds = [];
    foreach ($all as $l) {
        $c = normalize($l);
        if ($c && !isset($cars[$c['id']])) { $cars[$c['id']] = $c; $listingIds[$c['id']] = (string)($l['id'] ?? ''); }
    }

    // Features: each car's equipment list is looked up once and saved by VIN (equipment never
    // changes). Lower-mileage and cheaper cars go first, a limited number per search.
    $fs = sf_read('features.json') ?? [];
    // cars:  id => equipment lines (so pattern fixes never need another lookup)
    // older: id => feature keys from earlier methods, used until the car is looked up again
    $isNew = ($fs['source'] ?? '') === 'lines';
    $saved = $isNew ? ($fs['cars'] ?? []) : [];
    $older = $isNew ? ($fs['older'] ?? []) : ($fs['cars'] ?? []) + ($fs['older'] ?? []);
    $todo = array_values(array_filter(array_keys($cars), fn($id) => !isset($saved[$id]) && $listingIds[$id] !== ''));
    usort($todo, fn($a, $b) => [($cars[$a]['miles'] > 50000), $cars[$a]['price'] ?? PHP_INT_MAX] <=> [($cars[$b]['miles'] > 50000), $cars[$b]['price'] ?? PHP_INT_MAX]);
    $featureNote = null;
    $looked = 0;
    foreach ($todo as $id) {
        if ($looked >= DETAILS_PER_RUN) break;
        if (MONTHLY_BUDGET - sf_usage()['calls'] < FEATURE_RESERVE) { $featureNote = 'Paused feature lookups to save this month\'s free searches.'; break; }
        try {
            $lines = fetch_equipment($listingIds[$id], $key);
        } catch (Throwable $e) {
            $featureNote = 'Couldn\'t look up features for some cars: ' . $e->getMessage();
            break;
        }
        $saved[$id] = $lines === null ? [] : array_values(array_unique(array_map(fn($x) => mb_substr(trim($x), 0, 200), $lines)));
        $looked++;
    }
    $saved = array_intersect_key($saved, $cars);           // forget cars no longer for sale
    $older = array_diff_key(array_intersect_key($older, $cars), $saved);
    sf_write('features.json', ['source' => 'lines', 'updatedAt' => date('c'), 'cars' => $saved] + ($older ? ['older' => $older] : []));
    $left = count(array_filter(array_keys($cars), fn($id) => !isset($saved[$id])));
    if ($left && !$featureNote) $featureNote = $left . ' cars still need their features checked; that happens over the next searches.';

    foreach ($cars as $id => &$c) {
        if (isset($saved[$id])) {
            $keys = match_features($saved[$id], $c['model']);
        } elseif (isset($older[$id])) {                         // until it's looked up again, use the older result
            $keys = $older[$id];
            if (!preg_match('/ascent|tribeca/i', $c['model'])) $keys = array_diff($keys, ['thirdRow']);
        } else {
            $keys = null;
        }
        $known = $keys !== null;
        $c['featuresChecked'] = $known;
        $c['features'] = $known ? array_values(array_intersect($keys, array_keys(FEATURES))) : [];
        $c['heated'] = in_array('heated', $c['features'], true);
        $c['blind']  = in_array('blind', $c['features'], true);
    }
    unset($c);
    $cars = array_values($cars);
    usort($cars, fn($a, $b) => ($a['price'] ?? PHP_INT_MAX) <=> ($b['price'] ?? PHP_INT_MAX));

    $count = [];
    foreach ($cars as $c) foreach ($c['features'] as $f) $count[$f] = ($count[$f] ?? 0) + 1;
    $list = [];
    foreach (FEATURES as $k => [$label]) {
        if (!empty($count[$k])) $list[] = ['key' => $k, 'label' => $label, 'count' => $count[$k]];
    }

    return [
        'ok'             => true,
        'version'        => DATA_VERSION,
        'searchedAt'     => date('c'),
        'criteria'       => ['make' => MAKE, 'zip' => ZIP, 'radius' => RADIUS, 'maxMiles' => MAX_MILES],
        'features'       => $list,
        'featureNote'    => $featureNote,
        'totalFound'     => $total,
        'cars'           => $cars,
    ];
}

if (defined('SF_LIB_ONLY')) return;

// ---- Request handling ----
$key = sf_key();
$cache = sf_read('results.json');
$age = ($cache && ($cache['version'] ?? 0) === DATA_VERSION) ? time() - strtotime($cache['searchedAt'] ?? '1970-01-01') : PHP_INT_MAX;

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
    $fresh = search_now($key, $manual);
    sf_write('results.json', $fresh);
    sf_json(200, $fresh);
} catch (Throwable $e) {
    if ($cache) sf_json(200, $cache + ['fromCache' => true, 'note' => 'Live search failed, showing the last results. ' . $e->getMessage()]);
    sf_json(502, ['ok' => false, 'cars' => [], 'message' => $e->getMessage()]);
}
