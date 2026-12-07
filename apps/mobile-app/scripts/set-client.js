const path = require('path');
const { spawnSync } = require('child_process');

// Delegate to root unified set-client.js
const rootScript = path.resolve(__dirname, '..', '..', 'scripts', 'set-client.js');
const clientSlug = process.argv[2];

const res = spawnSync(process.execPath, [rootScript, ...(clientSlug ? [clientSlug] : [])], {
  stdio: 'inherit'
});

process.exit(res.status || 0);
