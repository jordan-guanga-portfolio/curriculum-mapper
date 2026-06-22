#!/usr/bin/env node
// Retry users/me with fresh HMAC-SHA1 signing until it succeeds or N tries exhausted.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].trim();
}
const KEY = process.env.SCHOOLOGY_KEY, SECRET = process.env.SCHOOLOGY_SECRET;
const BASE = 'https://api.schoology.com/v1';
const enc = encodeURIComponent;

function header() {
  const url = `${BASE}/users/me`;
  const p = {
    oauth_consumer_key: KEY,
    oauth_nonce: crypto.randomBytes(24).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_version: '1.0',
  };
  const paramStr = Object.keys(p).sort().map(k => `${enc(k)}=${enc(p[k])}`).join('&');
  const base = ['GET', enc(url), enc(paramStr)].join('&');
  const sig = crypto.createHmac('sha1', `${enc(SECRET)}&`).update(base).digest('base64');
  const h = { ...p, oauth_signature: sig };
  return 'OAuth ' + Object.keys(h).map(k => `${enc(k)}="${enc(h[k])}"`).join(', ');
}

(async () => {
  for (let i = 1; i <= 20; i++) {
    const res = await fetch(`${BASE}/users/me`, { headers: { Authorization: header(), Accept: 'application/json' } });
    const text = await res.text();
    if (res.ok) {
      const u = JSON.parse(text);
      console.log(`\n✓ SUCCESS on attempt ${i}. Authenticated as: ${u.name_display || u.primary_email || u.uid}`);
      console.log(`   uid=${u.uid}`);
      process.exit(0);
    }
    const msg = text.replace(/\s+/g, ' ').slice(0, 80);
    process.stdout.write(`[${i}:${res.status}] `);
    if (!/Duplicate timestamp/.test(text)) { console.log(`\n  non-nonce error: ${msg}`); }
    await new Promise(r => setTimeout(r, 250));
  }
  console.log('\n✗ Exhausted 20 attempts — all rejected. Likely the secret is wrong/incomplete, not just nonce flakiness.');
})();
