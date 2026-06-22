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
  const url = urlPath.startsWith('http') ? urlPath : BASE + urlPath;
  const headers = {
    Authorization: authHeader(),
    Accept: 'application/json',
  };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let parsed;
  try { parsed = JSON.parse(text); } catch { parsed = text; }
  return { status: res.status, ok: res.ok, body: parsed };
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
  // As an admin, list sections you can see so we can locate the sandbox SECTION_ID.
  const r = await call('GET', '/users/me/sections');
  show('GET /users/me/sections (find your sandbox section id)', r);
  console.log('\nLook for your sandbox course; its "id" is the SECTION_ID to put in .env.');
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
