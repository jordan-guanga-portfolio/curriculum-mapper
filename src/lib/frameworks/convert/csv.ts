import { parse } from 'csv-parse/sync'
import { readFileSync } from 'node:fs'
import path from 'node:path'

export const SOURCE_DIR = path.resolve(process.cwd(), 'data/frameworks')

export function readCsv<T>(filename: string): T[] {
  const text = readFileSync(path.join(SOURCE_DIR, filename), 'utf8')
  return parse(text, { columns: true, bom: true, skip_empty_lines: true }) as T[]
}

// Split a code into alternating text and number chunks so `X.9` sorts before
// `X.10`. Standards codes are dotted and sometimes carry a trailing letter.
function chunks(code: string): (string | number)[] {
  return code
    .split(/(\d+)/)
    .filter((part) => part !== '')
    .map((part) => (/^\d+$/.test(part) ? Number(part) : part))
}

export function compareCodes(a: string, b: string): number {
  const ca = chunks(a)
  const cb = chunks(b)
  for (let i = 0; i < Math.max(ca.length, cb.length); i++) {
    const x = ca[i]
    const y = cb[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    if (typeof x === 'number' && typeof y === 'number') return x - y
    return String(x) < String(y) ? -1 : 1
  }
  return 0
}
