import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { FrameworkSpec } from '../src/lib/frameworks/types'
import { buildCcssMath } from '../src/lib/frameworks/convert/ccss-math'
import { buildCcssEla } from '../src/lib/frameworks/convert/ccss-ela'
import { buildNgss } from '../src/lib/frameworks/convert/ngss'
import { buildC3 } from '../src/lib/frameworks/convert/c3'
import { buildTftThroughlines, buildTftHabits } from '../src/lib/frameworks/convert/tft'
import { buildApCeds } from '../src/lib/frameworks/convert/ap-ced'
import { flattenNodes } from '../src/lib/frameworks/flatten'

const OUT = path.resolve(process.cwd(), 'src/data/frameworks')

const AP_SLUGS = ['ap-calculus', 'ap-statistics', 'ap-biology', 'ap-comparative-government']

async function main() {
  const built: [string, FrameworkSpec][] = [
    ['ccss-math', buildCcssMath()],
    ['ccss-ela', buildCcssEla()],
    ['ngss', await buildNgss()],
    ['c3', buildC3()],
    ['tft-throughlines', buildTftThroughlines()],
    ['tft-habits', buildTftHabits()],
  ]

  const apSpecs = buildApCeds()
  if (apSpecs.length !== AP_SLUGS.length) {
    throw new Error(`AP slug list (${AP_SLUGS.length}) does not match buildApCeds() (${apSpecs.length})`)
  }
  apSpecs.forEach((fw, i) => built.push([AP_SLUGS[i], fw]))

  mkdirSync(OUT, { recursive: true })
  for (const [slug, fw] of built) {
    writeFileSync(path.join(OUT, `${slug}.json`), JSON.stringify(fw, null, 2) + '\n')
    console.log(`${slug}: ${flattenNodes(fw.roots).length} elements`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
