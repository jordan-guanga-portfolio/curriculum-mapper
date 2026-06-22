#!/usr/bin/env node
/**
 * Prompts for your Schoology consumer key + secret and writes spike/.env.
 * What you type is NOT echoed back and NOT stored in shell history.
 * Run:  node spike/setcreds.js
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((res) => rl.question(q, (a) => res(a.trim())));

(async () => {
  const key = await ask('Paste CONSUMER KEY then Enter:    ');
  const secret = await ask('Paste CONSUMER SECRET then Enter: ');
  rl.close();

  if (!key || !secret) {
    console.error('\n✗ Both values are required. Nothing written.');
    process.exit(1);
  }
  // keep an existing SECTION_ID if .env already has one
  const envPath = path.join(__dirname, '.env');
  let sectionId = '';
  if (fs.existsSync(envPath)) {
    const m = fs.readFileSync(envPath, 'utf8').match(/^SECTION_ID=(.*)$/m);
    if (m && !m[1].includes('1234567890')) sectionId = m[1].trim();
  }
  const contents = `SCHOOLOGY_KEY=${key}\nSCHOOLOGY_SECRET=${secret}\nSECTION_ID=${sectionId}\n`;
  fs.writeFileSync(envPath, contents, { mode: 0o600 });
  console.log(`\n✓ Wrote ${envPath} (key length ${key.length}, secret length ${secret.length})`);
})();
