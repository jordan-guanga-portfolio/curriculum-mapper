import { describe, it, expect } from 'vitest'
import { buildCcssEla } from './ccss-ela'
import { flattenNodes } from '../flatten'
import type { FrameworkNode } from '../types'

const fw = buildCcssEla()
const flat = flattenNodes(fw.roots)

function leaves(nodes: FrameworkNode[]): FrameworkNode[] {
  return nodes.flatMap((n) => (n.children?.length ? leaves(n.children) : [n]))
}

describe('buildCcssEla', () => {
  it('is a CCSS ELA standards framework', () => {
    expect(fw.name).toBe('Common Core ELA')
    expect(fw.source).toBe('ccss')
    expect(fw.kind).toBe('standard')
    expect(fw.subject).toBe('ELA')
  })

  it('has exactly 989 leaf standards', () => {
    expect(leaves(fw.roots)).toHaveLength(989)
  })

  it('orders roots with the anchor standards first', () => {
    expect(fw.roots.map((r) => r.code)).toEqual([
      'CCRA', 'RL', 'RI', 'RF', 'W', 'SL', 'L', 'RH', 'RST', 'WHST',
    ])
    expect(fw.roots[0].label).toBe('College & Career Readiness Anchor Standards')
  })

  it('groups the 32 anchor standards by strand', () => {
    const ccra = fw.roots[0]
    expect(leaves([ccra])).toHaveLength(32)
    expect(ccra.children!.map((c) => c.code)).toEqual(['CCRA.R', 'CCRA.W', 'CCRA.SL', 'CCRA.L'])
    expect(ccra.children![0].label).toBe('Reading')
    expect(ccra.children![0].children!).toHaveLength(10)
    expect(ccra.children![0].children![0].code).toBe('CCRA.R.1')
  })

  it('nests graded strands as strand to grade to standard', () => {
    const rl = fw.roots.find((r) => r.code === 'RL')!
    expect(rl.label).toBe('Reading: Literature')
    const grades = rl.children!.map((g) => g.code)
    expect(grades[0]).toBe('RL.K')
    expect(grades).toContain('RL.9-10')
    const hs = rl.children!.find((g) => g.code === 'RL.9-10')!
    expect(hs.label).toBe('Grades 9–10')
    expect(hs.children![0].code).toBe('RL.9-10.1')
  })

  it('labels single grades and bands distinctly', () => {
    const w = fw.roots.find((r) => r.code === 'W')!
    expect(w.children!.find((g) => g.code === 'W.K')!.label).toBe('Kindergarten')
    expect(w.children!.find((g) => g.code === 'W.3')!.label).toBe('Grade 3')
    expect(w.children!.find((g) => g.code === 'W.11-12')!.label).toBe('Grades 11–12')
  })

  it('keeps lettered sub-standards with their parent number in order', () => {
    const l = fw.roots.find((r) => r.code === 'L')!
    const g1 = l.children!.find((g) => g.code === 'L.1')!
    const codes = g1.children!.map((s) => s.code)
    expect(codes.indexOf('L.1.1')).toBeLessThan(codes.indexOf('L.1.1a'))
    expect(codes.indexOf('L.1.1a')).toBeLessThan(codes.indexOf('L.1.2'))
  })

  it('has unique non-empty codes and labels throughout', () => {
    expect(new Set(flat.map((e) => e.code)).size).toBe(flat.length)
    expect(flat.every((e) => e.code.length > 0 && e.label.length > 0)).toBe(true)
  })
})
