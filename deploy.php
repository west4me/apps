<?php
/**
 * GitHub push webhook: updates williamcunningham.me/apps from the west4me/apps repo.
 *
 * GitHub calls this URL on every push. The call must be signed with the shared
 * secret stored in ~/.apps-deploy-secret (outside the website), or nothing happens.
 * It downloads the repo as a zip and writes its files into this folder. Files that
 * aren't in the repo (like como-eats/cache/) are left alone.
 */

const REPO        = 'west4me/apps';
const BRANCH      = 'main';
const SECRET_FILE = '.apps-deploy-secret';   // in the hosting account's home folder
const LOG_FILE    = 'deploy.log';            // in the home folder; rewritten on each deploy

// Retired apps: these folders (inside apps/) are deleted from the server on every deploy,
// because a deploy only adds files. Code for each is kept on an archive/<name> branch.
const RETIRED_PATHS = ['subaru-finder', 'deployment-test', 'obor-chalkboard'];
// Files in the hosting account's home folder that belonged to retired apps.
const RETIRED_HOME_FILES = ['marketcheck-key.txt', '.marketcheck-key'];

if (!defined('DEPLOY_ZIP_URL')) define('DEPLOY_ZIP_URL', 'https://codeload.github.com/' . REPO . '/zip/refs/heads/' . BRANCH);
if (!defined('DEPLOY_HOME')) define('DEPLOY_HOME', preg_replace('#/public_html(/.*)?$#', '', __DIR__));
if (!defined('DEPLOY_TARGET')) define('DEPLOY_TARGET', __DIR__);

function respond(int $code, string $message): void
{
    http_response_code($code);
    header('Content-Type: text/plain; charset=utf-8');
    echo $message, "\n";
    exit;
}

function write_log(string $text): void
{
    @file_put_contents(DEPLOY_HOME . '/' . LOG_FILE, $text);
}

function download(string $url): ?string
{
    if (!preg_match('#^https?://#', $url)) {                 // local file (tests only)
        $data = @file_get_contents($url);
        return $data === false ? null : $data;
    }
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => 60,
            CURLOPT_USERAGENT      => 'apps-deploy',
        ]);
        $body = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return ($body !== false && $code === 200) ? $body : null;
    }
    $body = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 60, 'user_agent' => 'apps-deploy']]));
    return $body === false ? null : $body;
}

/** Writes every file in the zip into $target. Returns the number of files written. */
function install_zip(string $zipPath, string $target): int
{
    $zip = new ZipArchive();
    if ($zip->open($zipPath) !== true) throw new RuntimeException('Could not open the downloaded zip');
    $written = 0;
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $name = $zip->getNameIndex($i);
        // GitHub zips put everything under "<repo>-<branch>/"; drop that first folder.
        $rel = preg_replace('#^[^/]+/#', '', $name);
        if ($rel === '' || substr($rel, -1) === '/') continue;                   // folders
        if (strpos($rel, '..') !== false || !preg_match('#^[A-Za-z0-9._/-]+$#', $rel)) continue;  // unsafe names
        if ($rel[0] === '.') continue;                                           // top-level dotfiles (.gitignore etc.)
        $dest = $target . '/' . $rel;
        if (!is_dir(dirname($dest)) && !mkdir(dirname($dest), 0755, true)) throw new RuntimeException("Could not create folder for $rel");
        $data = $zip->getFromIndex($i);
        if ($data === false) throw new RuntimeException("Could not read $rel from the zip");
        $tmp = $dest . '.deploy-tmp';
        if (file_put_contents($tmp, $data) === false || !rename($tmp, $dest)) throw new RuntimeException("Could not write $rel");
        $written++;
    }
    $zip->close();
    return $written;
}

/** Recursively deletes a file or folder. Does not follow symlinks. */
function remove_tree(string $path): void
{
    if (is_link($path) || is_file($path)) { @unlink($path); return; }
    if (!is_dir($path)) return;
    foreach (scandir($path) ?: [] as $item) {
        if ($item === '.' || $item === '..') continue;
        remove_tree($path . '/' . $item);
    }
    @rmdir($path);
}

/** Deletes retired app folders and their home-folder files. Returns what was removed. */
function remove_retired(string $target, string $home): array
{
    $removed = [];
    foreach (RETIRED_PATHS as $rel) {
        if ($rel === '' || strpos($rel, '..') !== false || !preg_match('#^[A-Za-z0-9._-]+$#', $rel)) continue;
        $path = $target . '/' . $rel;
        if (file_exists($path) || is_link($path)) { remove_tree($path); $removed[] = $rel; }
    }
    foreach (RETIRED_HOME_FILES as $name) {
        if (!preg_match('#^\.?[A-Za-z0-9_-]+(\.[A-Za-z0-9]+)?$#', $name)) continue;
        $path = $home . '/' . $name;
        if (is_file($path)) { @unlink($path); $removed[] = '~/' . $name; }
    }
    return $removed;
}

if (defined('DEPLOY_LIB_ONLY')) return;

// ---- Request handling ----
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respond(405, 'POST only.');

$secret = @file_get_contents(DEPLOY_HOME . '/' . SECRET_FILE);
$secret = $secret === false ? '' : trim($secret);
if (strlen($secret) < 32) respond(500, 'Deploy is not set up yet.');

$body = file_get_contents('php://input');
$sent = $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '';
if (!hash_equals('sha256=' . hash_hmac('sha256', $body, $secret), $sent)) respond(403, 'Signature does not match.');

$event = $_SERVER['HTTP_X_GITHUB_EVENT'] ?? '';
if ($event === 'ping') respond(200, 'pong');
if ($event !== 'push') respond(202, 'Ignored: not a push.');

$payload = json_decode($body, true);
if (($payload['ref'] ?? '') !== 'refs/heads/' . BRANCH || ($payload['repository']['full_name'] ?? '') !== REPO) {
    respond(202, 'Ignored: not the ' . BRANCH . ' branch of ' . REPO . '.');
}
$commit = substr($payload['after'] ?? '', 0, 7);

$lock = fopen(DEPLOY_HOME . '/.apps-deploy.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) respond(503, 'Busy, try again.');

set_time_limit(120);
$tmpZip = DEPLOY_HOME . '/.apps-deploy.zip';
try {
    if (!class_exists('ZipArchive')) throw new RuntimeException('PHP zip extension is not available');
    $data = download(DEPLOY_ZIP_URL);
    if ($data === null) throw new RuntimeException('Could not download the repo from GitHub');
    if (file_put_contents($tmpZip, $data) === false) throw new RuntimeException('Could not save the download');
    $count = install_zip($tmpZip, DEPLOY_TARGET);
    @unlink($tmpZip);
    $removed = remove_retired(DEPLOY_TARGET, DEPLOY_HOME);
    $note = $removed ? ' - removed ' . implode(', ', $removed) : '';
    write_log("deployed $commit (webhook) " . date('D M j g:i:s A T Y') . " - $count files$note\n");
    respond(200, "Deployed $commit ($count files)$note.");
} catch (Throwable $e) {
    @unlink($tmpZip);
    write_log("FAILED $commit (webhook) " . date('D M j g:i:s A T Y') . ': ' . $e->getMessage() . "\n");
    respond(500, 'Deploy failed: ' . $e->getMessage());
}
