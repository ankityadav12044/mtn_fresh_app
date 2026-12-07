/**
 * EAS prebuild hook — fetches google-services.json from the admin API (DB-stored)
 * and writes it to android/app/google-services.json before the native build starts.
 *
 * Required env var: EXPO_PUBLIC_API_URL
 * e.g. https://yourdomain.com/dashboard/api/
 */

const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

const API_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL) {
    console.error('[fetch-google-services] ERROR: EXPO_PUBLIC_API_URL env var is not set.');
    console.error('  Set it in eas.json under env, or pass it when running eas build.');
    process.exit(1);
}

const baseUrl  = API_URL.replace(/\/+$/, '');
const fetchUrl = baseUrl + '?type=getGoogleServicesJson';

// EAS prebuildCommand runs from apps/mobile-app/ directory
const OUTPUT_PATH = path.resolve(__dirname, '..', 'android', 'app', 'google-services.json');

console.log('[fetch-google-services] Fetching from:', fetchUrl);

const client = fetchUrl.startsWith('https') ? https : http;

client.get(fetchUrl, (res) => {
    if (res.statusCode !== 200) {
        console.error('[fetch-google-services] ERROR: HTTP', res.statusCode);
        process.exit(1);
    }

    let raw = '';
    res.on('data', chunk => { raw += chunk; });
    res.on('end', () => {
        // Validate it is a JSON file (not an error response)
        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (e) {
            console.error('[fetch-google-services] ERROR: Response is not valid JSON.');
            console.error('  Response:', raw.substring(0, 200));
            process.exit(1);
        }

        if (!parsed.project_info || !parsed.client) {
            console.error('[fetch-google-services] ERROR: Response does not look like google-services.json');
            console.error('  Got keys:', Object.keys(parsed).join(', '));
            process.exit(1);
        }

        // Ensure android/app directory exists (expo prebuild may not have run yet)
        const dir = path.dirname(OUTPUT_PATH);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(OUTPUT_PATH, JSON.stringify(parsed, null, 2), 'utf8');
        console.log('[fetch-google-services] Saved to:', OUTPUT_PATH);
        console.log('[fetch-google-services] Project ID:', parsed.project_info.project_id);
    });
}).on('error', (err) => {
    console.error('[fetch-google-services] ERROR: Network request failed:', err.message);
    process.exit(1);
});
