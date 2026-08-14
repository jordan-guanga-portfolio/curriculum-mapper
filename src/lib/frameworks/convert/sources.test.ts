import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const DIR = path.resolve(process.cwd(), 'data/frameworks')
const checksums = JSON.parse(readFileSync(path.join(DIR, 'checksums.json'), 'utf8')) as Record<string, string>

describe('vendored framework sources', () => {
  it('lists all four upstream files', () => {
    expect(Object.keys(checksums).sort()).toEqual([
      'CodesForNGSSelements_TedWillard.xlsx',
      'formatted_CommonCoreELA.csv',
      'formatted_CommonCoreMath.csv',
      'formatted_c3SocialStudies.csv',
    ])
  })

  it('every vendored file matches its recorded sha256', () => {
    for (const [file, expected] of Object.entries(checksums)) {
      const actual = createHash('sha256').update(readFileSync(path.join(DIR, file))).digest('hex')
      expect(`${file}:${actual}`).toBe(`${file}:${expected}`)
    }
  })
})
