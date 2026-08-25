import { describe, it, expect } from 'vitest'
import { ALL_FRAMEWORKS } from '@/data/frameworks'
import { flattenNodes } from './flatten'
import type { FrameworkNode } from './types'

function leaves(nodes: FrameworkNode[]): FrameworkNode[] {
  return nodes.flatMap((n) => (n.children?.length ? leaves(n.children) : [n]))
}

const EXPECTED_LEAVES: Record<string, number> = {
  'Common Core Math': 517,
  'Common Core ELA': 989,
  'Next Generation Science Standards': 208,
  'C3 Framework for Social Studies': 280,
  'TfT Throughlines': 11,
  'TfT Habits of Learning': 5,
  'AP Calculus AB/BC (CED)': 114,
  'AP Statistics (CED)': 59,
  'AP Biology (CED)': 64,
  'AP Comparative Government and Politics (CED)': 48,
}

describe('generated framework data', () => {
  it('ships all ten frameworks', () => {
    expect(ALL_FRAMEWORKS.map((f) => f.name)).toEqual([
      'Common Core Math', 'Common Core ELA', 'Next Generation Science Standards',
      'C3 Framework for Social Studies', 'TfT Throughlines', 'TfT Habits of Learning',
      'AP Calculus AB/BC (CED)', 'AP Statistics (CED)', 'AP Biology (CED)',
      'AP Comparative Government and Politics (CED)',
    ])
  })

  it('matches the leaf counts recorded in the spec', () => {
    for (const fw of ALL_FRAMEWORKS) {
      expect(`${fw.name}:${leaves(fw.roots).length}`).toBe(`${fw.name}:${EXPECTED_LEAVES[fw.name]}`)
    }
  })

  it('uses only sources and kinds the database accepts', () => {
    for (const fw of ALL_FRAMEWORKS) {
      expect(['ccss', 'ngss', 'c3', 'tft', 'ap', 'custom']).toContain(fw.source)
      expect(['standard', 'disposition', 'narrative']).toContain(fw.kind)
    }
  })

  it('has unique non-empty codes within each framework', () => {
    for (const fw of ALL_FRAMEWORKS) {
      const flat = flattenNodes(fw.roots)
      expect(`${fw.name}:${new Set(flat.map((e) => e.code)).size}`).toBe(`${fw.name}:${flat.length}`)
      expect(flat.every((e) => e.code.trim().length > 0 && e.label.trim().length > 0)).toBe(true)
    }
  })

  it('is regenerable — the committed JSON is what the converters produce', async () => {
    const { buildCcssMath } = await import('./convert/ccss-math')
    expect(JSON.parse(JSON.stringify(buildCcssMath()))).toEqual(ALL_FRAMEWORKS[0])
  })
})
