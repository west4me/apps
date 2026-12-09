<?php
/**
 * CoMo Eats: visitors' reports of dietary options ("Has vegan options? Yes / No").
 *
 *   GET  diet.php    {"reports": {"<place id>": {"vegan": [yes, no], ...}}}
 *   POST diet.php    JSON body {"id": "...", "tag": "vegan", "vote": "yes" | "no" | "clear"}
 *                    answers with {"id": "...", "counts": {"vegan": [yes, no], ...}}
 *
 * One vote per network (IP address) per place and option; voting again replaces it.
 * IP addresses are never stored, only a salted one-way hash of them. Data lives in
 * ./cache, which the web server refuses to serve.
 */

const DIET_TAGS        = ['vegetarian', 'vegan', 'gluten_free', 'dairy_free', 'halal', 'kosher'];
const DAILY_VOTE_LIMIT = 40;       // votes one network can cast per day
const MAX_BODY         = 2048;

date_default_timezone_set('America/Chicago');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$dir = __DIR__ . '/cache';
if (!is_dir($dir)) @mkdir($dir, 0755, true);
if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n");
$file = "$dir/diet-reports.json";

function respond(int $code, array $data): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/** Yes/no totals per option for one place's votes. */
function tally(array $placeVotes): array
{
    $out = [];
    foreach ($placeVotes as $tag => $voters) {
        $yes = 0; $no = 0;
        foreach ($voters as $v) { if ($v > 0) $yes++; elseif ($v < 0) $no++; }
        if ($yes || $no) $out[$tag] = [$yes, $no];
    }
    return $out;
}

function read_store(string $file): array
{
    $raw = is_file($file) ? file_get_contents($file) : '';
    $data = $raw ? json_decode($raw, true) : null;
    return is_array($data) ? $data + ['votes' => [], 'daily' => []] : ['votes' => [], 'daily' => []];
}

/** Place ids the app actually shows: the starting list, the map and Visit Columbia listings. */
function known_ids(string $dir): array
{
    $ids = [];
    $curated = json_decode((string) @file_get_contents(__DIR__ . '/curated.json'), true);
    foreach (is_array($curated) ? $curated : [] as $r) if (!empty($r['id'])) $ids[$r['id']] = true;
    $feed = json_decode((string) @file_get_contents("$dir/data.json"), true);
    foreach ($feed['places'] ?? [] as $p) if (!empty($p['id'])) $ids[$p['id']] = true;
    foreach ($feed['visitColumbia'] ?? [] as $l) if (!empty($l['slug'])) $ids['vc-' . $l['slug']] = true;
    return $ids;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $store = read_store($file);
    $reports = [];
    foreach ($store['votes'] as $id => $placeVotes) {
        $t = tally($placeVotes);
        if ($t) $reports[$id] = $t;
    }
    respond(200, ['reports' => (object) $reports]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['error' => 'Use GET or POST.']);

// A JSON body means a cross-site form can't post here: browsers won't send one without our permission.
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) respond(415, ['error' => 'Send JSON.']);
$body = file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
if ($body === false || strlen($body) > MAX_BODY) respond(413, ['error' => 'Too large.']);
$in = json_decode($body, true);
$id   = is_array($in) ? (string) ($in['id'] ?? '') : '';
$tag  = is_array($in) ? (string) ($in['tag'] ?? '') : '';
$vote = is_array($in) ? (string) ($in['vote'] ?? '') : '';

if (!preg_match('/^[a-z0-9_-]{1,100}$/', $id) || !in_array($tag, DIET_TAGS, true) || !in_array($vote, ['yes', 'no', 'clear'], true)) {
    respond(400, ['error' => 'Bad request.']);
}
if (!isset(known_ids($dir)[$id])) respond(404, ['error' => 'Unknown place.']);

// A random salt kept on the server, so the stored hashes can't be turned back into IP addresses.
$saltFile = "$dir/diet-salt.txt";
$salt = is_file($saltFile) ? trim((string) file_get_contents($saltFile)) : '';
if ($salt === '') {
    $salt = bin2hex(random_bytes(32));
    if (@file_put_contents($saltFile, $salt) === false) respond(500, ['error' => 'Could not save.']);
}
$voter = substr(hash('sha256', $salt . '|' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 20);

$fh = fopen($file, 'c+');
if (!$fh || !flock($fh, LOCK_EX)) respond(500, ['error' => 'Could not save.']);
$raw = stream_get_contents($fh);
$store = $raw ? (json_decode($raw, true) ?: []) : [];
$store += ['votes' => [], 'daily' => []];

$today = date('Y-m-d');
$store['daily'] = array_intersect_key($store['daily'], [$today => true]);   // only today's counts matter
$used = $store['daily'][$today][$voter] ?? 0;
if ($used >= DAILY_VOTE_LIMIT) {
    flock($fh, LOCK_UN); fclose($fh);
    respond(429, ['error' => "That's a lot of votes for one day. Try again tomorrow."]);
}
$store['daily'][$today][$voter] = $used + 1;

if ($vote === 'clear') {
    unset($store['votes'][$id][$tag][$voter]);
    if (empty($store['votes'][$id][$tag])) unset($store['votes'][$id][$tag]);
    if (empty($store['votes'][$id])) unset($store['votes'][$id]);
} else {
    $store['votes'][$id][$tag][$voter] = $vote === 'yes' ? 1 : -1;
}

$json = json_encode($store, JSON_UNESCAPED_SLASHES);
ftruncate($fh, 0);
rewind($fh);
fwrite($fh, $json);
fflush($fh);
flock($fh, LOCK_UN);
fclose($fh);

respond(200, ['id' => $id, 'counts' => (object) tally($store['votes'][$id] ?? [])]);
