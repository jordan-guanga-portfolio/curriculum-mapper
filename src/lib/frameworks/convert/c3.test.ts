import { describe, it, expect } from 'vitest'
import { buildC3 } from './c3'
import { flattenNodes } from '../flatten'
import type { FrameworkNode } from '../types'

const fw = buildC3()

function leaves(nodes: FrameworkNode[]): FrameworkNode[] {
  return nodes.flatMap((n) => (n.children?.length ? leaves(n.children) : [n]))
}

describe('buildC3', () => {
  it('is a C3 social studies standards framework', () => {
    expect(fw.name).toBe('C3 Framework for Social Studies')
    expect(fw.source).toBe('c3')
    expect(fw.kind).toBe('standard')
    expect(fw.subject).toBe('Social Studies')
  })

  it('has exactly 280 leaf indicators', () => {
    expect(leaves(fw.roots)).toHaveLength(280)
  })

  it('has the four dimensions as roots', () => {
    expect(fw.roots.map((r) => r.code)).toEqual(['D1', 'D2', 'D3', 'D4'])
    expect(fw.roots[0].label).toBe('Developing Questions & Planning Inquiries')
  })

  it('nests D1 as dimension to grade band to indicator', () => {
    const d1 = fw.roots[0]
    expect(d1.children!.map((b) => b.code)).toEqual(['D1.K-2', 'D1.3-5', 'D1.6-8', 'D1.9-12'])
    expect(d1.children![0].label).toBe('Grades K–2')
    expect(d1.children![1].children!.some((i) => i.code === 'D1.1.3-5')).toBe(true)
  })

  it('gives D2 a discipline level above the grade band', () => {
    const d2 = fw.roots.find((r) => r.code === 'D2')!
    expect(d2.children!.map((c) => c.code)).toEqual(['D2.Civ', 'D2.Eco', 'D2.Geo', 'D2.His'])
    expect(d2.children![0].label).toBe('Civics')
    const civK2 = d2.children![0].children!.find((b) => b.code === 'D2.Civ.K-2')!
    expect(civK2.children!.length).toBeGreaterThan(0)
    expect(civK2.children!.every((i) => i.code.startsWith('D2.Civ.'))).toBe(true)
  })

  it('distributes indicators across all four bands', () => {
    const counts: Record<string, number> = {}
    for (const leaf of leaves(fw.roots)) {
      const band = leaf.code.split('.').pop()!
      counts[band] = (counts[band] ?? 0) + 1
    }
    expect(counts).toEqual({ 'K-2': 63, '3-5': 71, '6-8': 72, '9-12': 74 })
  })

  it('has unique non-empty codes and labels throughout', () => {
    const flat = flattenNodes(fw.roots)
    expect(new Set(flat.map((e) => e.code)).size).toBe(flat.length)
    expect(flat.every((e) => e.code.length > 0 && e.label.length > 0)).toBe(true)
  })
})
