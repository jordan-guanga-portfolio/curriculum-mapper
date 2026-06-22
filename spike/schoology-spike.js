#!/usr/bin/env node
/**
 * Schoology API spike — throwaway verification script.
 *
 * Goal: prove the riskiest assumption in the design before building anything —
 *   (1) our OAuth credentials authenticate,
 *   (2) we can READ a course's folder tree,
 *   (3) we can CREATE a folder, and learn the exact request shape Schoology wants.
 *
 * Two-legged OAuth 1.0 over HTTPS, using the PLAINTEXT signature method
 * (signature = consumer_secret + "&", which is safe because every call is TLS).
 *
 * Usage:
 *   1. cp spike/.env.example spike/.env  and fill in your values
 *   2. node spike/schoology-spike.js verify     # confirm creds work
 *   3. node spike/schoology-spike.js courses     # list your courses -> find SECTION_ID
 *   4. node spike/schoology-spike.js read         # read sandbox folder tree
 *   5. node spike/schoology-spike.js create       # create ONE test folder in the sandbox
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// --- tiny .env loader (no dependency) ---
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) {
    fail(`No .env file found at ${envPath}\n  -> cp spike/.env.example spike/.env  and fill it in.`);
  }
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#')) process.env[m[1]] = m[2].trim();
  }
}

function fail(msg) {
  console.error('\n✗ ' + msg + '\n');
  process.exit(1);
}

const BASE = 'https://api.schoology.com/v1';

// --- OAuth 1.0 (PLAINTEXT) Authorization header for two-legged requests ---
function authHeader() {
  const key = process.env.SCHOOLOGY_KEY;
  const secret = process.env.SCHOOLOGY_SECRET;
  if (!key || !secret || key.startsWith('your_')) {
    fail('SCHOOLOGY_KEY / SCHOOLOGY_SECRET missing in spike/.env');
  }
  const nonce = crypto.randomBytes(16).toString('hex');
  const ts = Math.floor(Date.now() / 1000).toString();
  // PLAINTEXT signature = consumer_secret + "&" + token_secret (token_secret is empty)
  const signature = encodeURIComponent(secret + '&');
  return [
    'OAuth realm="Schoology API"',
    `oauth_consumer_key="${key}"`,
    `oauth_token=""`,
    `oauth_nonce="${nonce}"`,
    `oauth_timestamp="${ts}"`,
    `oauth_signature_method="PLAINTEXT"`,
    `oauth_version="1.0"`,
    `oauth_signature="${signature}"`,
  ].join(',');
}

async function call(method, urlPath, body) {
  let url = urlPath.startsWith('http') ? urlPath : BASE + urlPath;
  // Schoology endpoints like /users/me reply with a 3xx redirect. fetch's default
  // auto-follow re-sends the SAME OAuth nonce -> Schoology rejects it as a replay.
  // So we follow redirects manually, re-signing each hop with a fresh nonce.
  for (let hop = 0; hop < 4; hop++) {
    const headers = { Authorization: authHeader(), Accept: 'application/json' };
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'manual',
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = res.headers.get('location');
      continue; // re-issue to the redirect target with a fresh signature
    }
    const text = await res.text();
    let parsed;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: res.status, ok: res.ok, body: parsed };
  }
  return { status: 0, ok: false, body: 'too many redirects' };
}

function show(label, r) {
  console.log(`\n[${r.status}] ${label}`);
  console.log(typeof r.body === 'string' ? r.body : JSON.stringify(r.body, null, 2));
}

// --- commands ---
async function verify() {
  const r = await call('GET', '/users/me');
  show('GET /users/me (auth check)', r);
  if (r.ok) console.log('\n✓ Credentials work. You are authenticated as the user above.');
  else console.log('\n✗ Auth failed — double-check the key/secret and that your role has "Access Schoology API".');
}

async function courses() {
  // Resolve our real uid first (the "me" alias only works on the exact /users/me path).
  const meRes = await call('GET', '/users/me');
  const uid = meRes.body && meRes.body.uid;
  if (!uid) return show('could not resolve uid', meRes);
  const r = await call('GET', `/users/${uid}/sections`);
  if (Array.isArray(r.body && r.body.section)) {
    console.log(`\nYour sections (${r.body.section.length}):`);
    for (const s of r.body.section) {
      console.log(`  id=${s.id}  "${s.course_title || ''} — ${s.section_title || ''}"`);
    }
    console.log('\nCopy the sandbox course\'s id into SECTION_ID in spike/.env.');
  } else {
    show(`GET /users/${uid}/sections`, r);
  }
}

function requireSection() {
  const id = process.env.SECTION_ID;
  if (!id) fail('SECTION_ID is empty in spike/.env. Run `node spike/schoology-spike.js courses` to find it.');
  return id;
}

async function read() {
  const id = requireSection();
  // folder_id 0 = the course root folder
  const r = await call('GET', `/courses/${id}/folder/0`);
  show(`GET /courses/${id}/folder/0 (read root folder tree)`, r);
}

async function create() {
  const id = requireSection();
  // BEST-GUESS create payload — the whole point of the spike is to confirm/correct this.
  // We try the documented collection under the section's root folder.
  const body = { title: 'ZZZ Spike Test Folder (safe to delete)' };
  console.log('Attempting folder creation with body:', JSON.stringify(body));

  // Attempt 1: POST to the section folders collection
  let r = await call('POST', `/sections/${id}/folders`, body);
  show(`POST /sections/${id}/folders`, r);
  if (r.ok) return console.log('\n✓ Created via /sections/{id}/folders');

  // Attempt 2: POST under the course root folder
  r = await call('POST', `/courses/${id}/folder/0`, body);
  show(`POST /courses/${id}/folder/0`, r);
  if (r.ok) return console.log('\n✓ Created via /courses/{id}/folder/0');

  console.log('\n✗ Both guesses failed. The status + body above tell us the real shape — paste them back and we adjust.');
}

const cmd = process.argv[2];
const commands = { verify, courses, read, create };
loadEnv();
(commands[cmd] || (() => {
  console.log('Commands: verify | courses | read | create');
  console.log('Start with:  node spike/schoology-spike.js verify');
}))();
