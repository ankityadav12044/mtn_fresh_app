/**
 * EAS / GitHub Actions prebuild hook
 * Fetches google-services.json from the admin API (DB-stored)
 * and writes it to android/app/google-services.json before the native build.
 *
 * Required env vars:
 *   EXPO_PUBLIC_API_URL       — e.g. https://fruitmandi.fresh.mtechnova.in/dashboard/api/
 *   GOOGLE_SERVICES_SECRET    — secret key set in GitHub Secrets (default: mtnfresh_build_2026)
 */

const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');
const url   = require('url');

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const SECRET  = process.env.GOOGLE_SERVICES_SECRET || 'mtnfresh_build_2026';

if (!API_URL) {
    console.error('[fetch-google-services] ERROR: EXPO_PUBLIC_API_URL env var is not set.');
    process.exit(1);
}

// Use standalone endpoint — does not require admin login
const baseUrl  = API_URL.replace(/\/+$/, '');
const fetchUrl = baseUrl + '/app/get-google-services.php?secret=' + encodeURIComponent(SECRET);

// EAS prebuildCommand runs from apps/mobile-app/ directory
const OUTPUT_PATH = path.resolve(__dirname, '..', 'android', 'app', 'google-services.json');

console.log('[fetch-google-services] Fetching google-services.json...');

function fetchWithRedirects(fetchUrl, maxRedirects, callback) {
    if (maxRedirects < 0) return callback(new Error('Too many redirects'));

    const parsedUrl = url.parse(fetchUrl);
    const client = parsedUrl.protocol === 'https:' ? https : http;

    client.get(fetchUrl, (res) => {
        if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
            const redirectUrl = res.headers.location.startsWith('http')
                ? res.headers.location
                : parsedUrl.protocol + '//' + parsedUrl.host + res.headers.location;
            console.log('[fetch-google-services] Redirect', res.statusCode, '->', redirectUrl);
            res.resume();
            return fetchWithRedirects(redirectUrl, maxRedirects - 1, callback);
        }
        if (res.statusCode !== 200) {
            return callback(new Error('HTTP ' + res.statusCode));
        }
        let raw = '';
        res.on('data', chunk => { raw += chunk; });
        res.on('end', () => callback(null, raw));
    }).on('error', callback);
}

fetchWithRedirects(fetchUrl, 5, (err, raw) => {
    if (err) {
        console.error('[fetch-google-services] ERROR:', err.message);
        process.exit(1);
    }

    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch (e) {
        console.error('[fetch-google-services] ERROR: Response is not valid JSON.');
        console.error('  Response:', raw.substring(0, 300));
        process.exit(1);
    }

    if (!parsed.project_info || !parsed.client) {
        console.error('[fetch-google-services] ERROR: Response does not look like google-services.json');
        console.error('  Got keys:', Object.keys(parsed).join(', '));
        console.error('  Response:', JSON.stringify(parsed).substring(0, 300));
        process.exit(1);
    }

    const dir = path.dirname(OUTPUT_PATH);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(parsed, null, 2), 'utf8');
    console.log('[fetch-google-services] Saved to:', OUTPUT_PATH);
    console.log('[fetch-google-services] Project ID:', parsed.project_info.project_id);
});
