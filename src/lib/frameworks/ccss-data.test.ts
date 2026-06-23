import { describe, it, expect } from 'vitest'
import data from '../../data/ccss.json'
import type { CcssFramework, CcssNode } from './ccss-types'

const frameworks = data as CcssFramework[]

function allCodes(nodes: CcssNode[]): string[] {
  return nodes.flatMap((n) => [n.code, ...allCodes(n.children ?? [])])
}

describe('ccss dataset', () => {
  it('has Math and ELA frameworks, all source=ccss kind=standard', () => {
    expect(frameworks.length).toBeGreaterThanOrEqual(2)
    for (const f of frameworks) {
      expect(f.source).toBe('ccss')
      expect(f.kind).toBe('standard')
      expect(['Math', 'ELA']).toContain(f.subject)
      expect(f.roots.length).toBeGreaterThan(0)
    }
  })

  it('has unique non-empty codes within each framework', () => {
    for (const f of frameworks) {
      const codes = allCodes(f.roots)
      expect(codes.every((c) => c.length > 0)).toBe(true)
      expect(new Set(codes).size).toBe(codes.length)
    }
  })
})
