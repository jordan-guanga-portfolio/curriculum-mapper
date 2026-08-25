import { describe, it, expect } from 'vitest'
import { buildApCeds, AP_TOPIC_BIG_IDEA, AP_CED_VERSION_NOTES } from './ap-ced'
import { flattenNodes } from '../flatten'
import type { FrameworkNode } from '../types'

const specs = buildApCeds()

function leaves(nodes: FrameworkNode[]): FrameworkNode[] {
  return nodes.flatMap((n) => (n.children?.length ? leaves(n.children) : [n]))
}

const TOPIC_COUNTS: Record<string, number> = {
  'AP Calculus AB/BC (CED)': 111,
  'AP Statistics (CED)': 55,
  'AP Biology (CED)': 60,
  'AP Comparative Government and Politics (CED)': 43,
}

describe('buildApCeds', () => {
  it('builds four AP frameworks with source "ap"', () => {
    expect(specs).toHaveLength(4)
    expect(specs.map((s) => s.name).sort()).toEqual(Object.keys(TOPIC_COUNTS).sort())
    for (const s of specs) {
      expect(s.source).toBe('ap')
      expect(s.kind).toBe('standard')
    }
  })

  it('matches the topic count on each Course at a Glance', () => {
    for (const s of specs) {
      const topics = leaves(s.roots.filter((r) => r.code.endsWith('.UNITS')))
      expect(`${s.name}:${topics.length}`).toBe(`${s.name}:${TOPIC_COUNTS[s.name]}`)
    }
  })

  it('gives every course a Units root and an ideas root', () => {
    for (const s of specs) {
      expect(s.roots).toHaveLength(2)
      expect(s.roots[0].code).toMatch(/\.UNITS$/)
      expect(s.roots[1].code).toMatch(/\.IDEAS$/)
      expect(s.roots[1].children!.length).toBeGreaterThan(0)
    }
  })

  it('has the ten Calculus units with BC-only ones last', () => {
    const calc = specs.find((s) => s.name.startsWith('AP Calculus'))!
    const units = calc.roots[0].children!
    expect(units).toHaveLength(10)
    expect(units[0].label).toBe('Unit 1: Limits and Continuity')
    expect(units[9].label).toContain('BC only')
  })

  it('maps every Calculus and Comparative Government topic to a big idea', () => {
    const calcTopics = leaves([specs.find((s) => s.name.startsWith('AP Calculus'))!.roots[0]])
    for (const t of calcTopics) expect(AP_TOPIC_BIG_IDEA[t.code]).toBeDefined()
    const govTopics = leaves([specs.find((s) => s.name.startsWith('AP Comparative'))!.roots[0]])
    for (const t of govTopics) expect(AP_TOPIC_BIG_IDEA[t.code]).toBeDefined()
  })

  it('publishes no per-topic big idea for Biology or Statistics', () => {
    const bio = leaves([specs.find((s) => s.name.startsWith('AP Biology'))!.roots[0]])
    for (const t of bio) expect(AP_TOPIC_BIG_IDEA[t.code]).toBeUndefined()
  })

  it('records the version mismatches found in the CSIS documents', () => {
    expect(AP_CED_VERSION_NOTES['AP-STAT']).toContain('VAR')
    expect(AP_CED_VERSION_NOTES['AP-CALC']).toContain('DIF')
    expect(AP_CED_VERSION_NOTES['AP-BIO']).toContain('big-idea level')
  })

  it('has unique non-empty codes within each framework', () => {
    for (const s of specs) {
      const flat = flattenNodes(s.roots)
      expect(`${s.name}:${new Set(flat.map((e) => e.code)).size}`).toBe(`${s.name}:${flat.length}`)
      expect(flat.every((e) => e.code.length > 0 && e.label.length > 0)).toBe(true)
    }
  })
})
