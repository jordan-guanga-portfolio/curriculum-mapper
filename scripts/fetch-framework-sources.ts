import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

// Pinned so the counts in the spec stay reproducible. Repo:
// https://github.com/galacticpolymath/standardX
const COMMIT = 'cbf6666109ffedb564692d796cc447711de4fe0c'
const BASE = `https://raw.githubusercontent.com/galacticpolymath/standardX/${COMMIT}/data`
const DIR = path.resolve(process.cwd(), 'data/frameworks')

const FILES: Record<string, string> = {
  'formatted_CommonCoreELA.csv': 'b229bd01aa0071f38ce1ea68361eb5138ec41a2cbb5523e2260324b3cc8bfe88',
  'formatted_CommonCoreMath.csv': '4354d0d1928ad4f61761cd8becfbdb6af337cdf7b45f38397edd5a28341aa9b0',
  'formatted_c3SocialStudies.csv': '877ee327dda52341aa816ab39f77c5577ec498bc1e4f6f4d30b8d1015882b957',
  'CodesForNGSSelements_TedWillard.xlsx': 'c31fc62108d7c42182f8fb1302af5788a6b889e73737346c67e4b5431f1b631b',
}

async function main() {
  mkdirSync(DIR, { recursive: true })
  for (const [file, expected] of Object.entries(FILES)) {
    const res = await fetch(`${BASE}/${encodeURIComponent(file)}`)
    if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    const actual = createHash('sha256').update(buf).digest('hex')
    if (actual !== expected) {
      throw new Error(`${file}: sha256 mismatch\n  expected ${expected}\n  actual   ${actual}`)
    }
    writeFileSync(path.join(DIR, file), buf)
    console.log(`ok ${file} (${buf.length} bytes)`)
  }
  writeFileSync(path.join(DIR, 'checksums.json'), JSON.stringify(FILES, null, 2) + '\n')
  console.log('wrote checksums.json')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
