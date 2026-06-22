#!/usr/bin/env node
// Probe several OAuth1 two-legged header formats to find the one Schoology accepts.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].trim();
}
const KEY = process.env.SCHOOLOGY_KEY;
const SECRET = process.env.SCHOOLOGY_SECRET;
const BASE = 'https://api.schoology.com/v1';

function nonce() { return crypto.randomBytes(16).toString('hex'); }
function ts() { return Math.floor(Date.now() / 1000).toString(); }

const variants = {
  'A: plaintext, realm + empty token': () =>
    `OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${nonce()}",oauth_timestamp="${ts()}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET + '&')}"`,

  'B: plaintext, no realm, no token': () =>
    `OAuth oauth_consumer_key="${KEY}",oauth_nonce="${nonce()}",oauth_timestamp="${ts()}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET + '&')}"`,

  'C: plaintext, spaces after commas': () =>
    `OAuth realm="Schoology%20API", oauth_consumer_key="${KEY}", oauth_signature_method="PLAINTEXT", oauth_timestamp="${ts()}", oauth_nonce="${nonce()}", oauth_version="1.0", oauth_signature="${encodeURIComponent(SECRET + '&')}"`,

  'D: HMAC-SHA1 signed': () => {
    const method = 'GET';
    const url = `${BASE}/users/me`;
    const params = {
      oauth_consumer_key: KEY,
      oauth_nonce: nonce(),
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: ts(),
      oauth_version: '1.0',
    };
    const enc = encodeURIComponent;
    const paramStr = Object.keys(params).sort().map(k => `${enc(k)}=${enc(params[k])}`).join('&');
    const base = [method, enc(url), enc(paramStr)].join('&');
    const signingKey = `${enc(SECRET)}&`;
    const sig = crypto.createHmac('sha1', signingKey).update(base).digest('base64');
    const header = { ...params, oauth_signature: sig };
    return 'OAuth ' + Object.keys(header).map(k => `${enc(k)}="${enc(header[k])}"`).join(', ');
  },
};

(async () => {
  for (const [label, build] of Object.entries(variants)) {
    try {
      const res = await fetch(`${BASE}/users/me`, {
        headers: { Authorization: build(), Accept: 'application/json' },
      });
      const text = (await res.text()).slice(0, 160).replace(/\s+/g, ' ');
      console.log(`[${res.status}] ${label}\n        -> ${text}\n`);
    } catch (e) {
      console.log(`[ERR] ${label}: ${e.message}\n`);
    }
    await new Promise(r => setTimeout(r, 400));
  }
})();
