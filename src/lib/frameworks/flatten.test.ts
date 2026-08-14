import { describe, it, expect } from 'vitest'
import { flattenNodes } from './flatten'
import type { FrameworkNode } from './types'

const tree: FrameworkNode[] = [
  {
    code: 'A-SSE', label: 'Structure', children: [
      { code: 'A-SSE.A.1', label: 'one' },
      { code: 'A-SSE.A.2', label: 'two' },
    ],
  },
  { code: 'A-APR', label: 'Arithmetic' },
]

describe('flattenNodes', () => {
  it('flattens depth-first with parentCode and sibling sort', () => {
    const flat = flattenNodes(tree)
    expect(flat).toEqual([
      { code: 'A-SSE', label: 'Structure', parentCode: null, sort: 0 },
      { code: 'A-SSE.A.1', label: 'one', parentCode: 'A-SSE', sort: 0 },
      { code: 'A-SSE.A.2', label: 'two', parentCode: 'A-SSE', sort: 1 },
      { code: 'A-APR', label: 'Arithmetic', parentCode: null, sort: 1 },
    ])
  })

  it('returns empty for empty input', () => {
    expect(flattenNodes([])).toEqual([])
  })
})
