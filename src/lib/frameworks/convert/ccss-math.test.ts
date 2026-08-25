import { describe, it, expect } from 'vitest'
import { buildCcssMath } from './ccss-math'
import { flattenNodes } from '../flatten'
import type { FrameworkNode } from '../types'

const fw = buildCcssMath()
const flat = flattenNodes(fw.roots)

function leaves(nodes: FrameworkNode[]): FrameworkNode[] {
  return nodes.flatMap((n) => (n.children?.length ? leaves(n.children) : [n]))
}

describe('buildCcssMath', () => {
  it('is a CCSS Math standards framework', () => {
    expect(fw.name).toBe('Common Core Math')
    expect(fw.source).toBe('ccss')
    expect(fw.kind).toBe('standard')
    expect(fw.subject).toBe('Math')
  })

  it('has exactly 517 leaf standards', () => {
    expect(leaves(fw.roots)).toHaveLength(517)
  })

  it('has 14 roots in grade then HS-category then practice order', () => {
    expect(fw.roots.map((r) => r.code)).toEqual([
      'K', '1', '2', '3', '4', '5', '6', '7', '8',
      'HSN', 'HSA', 'HSF', 'HSG', 'HSS', 'MP',
    ])
    expect(fw.roots.find((r) => r.code === 'HSA')!.label).toBe('High School — Algebra')
  })

  it('splits 317 K-8, 192 high school and 8 practice standards', () => {
    const under = (code: string) =>
      leaves(fw.roots.filter((r) => r.code === code)).length
    const k8 = ['K', '1', '2', '3', '4', '5', '6', '7', '8'].reduce((n, c) => n + under(c), 0)
    const hs = ['HSN', 'HSA', 'HSF', 'HSG', 'HSS'].reduce((n, c) => n + under(c), 0)
    expect(k8).toBe(317)
    expect(hs).toBe(192)
    expect(under('MP')).toBe(8)
  })

  it('nests grade to domain to standard, labelling the domain', () => {
    const k = fw.roots.find((r) => r.code === 'K')!
    expect(k.label).toBe('Kindergarten')
    const cc = k.children!.find((d) => d.code === 'K.CC')!
    expect(cc.label).toBe('Counting & Cardinality')
    const first = cc.children![0]
    expect(first.code).toBe('K.CC.A.1')
    expect(first.label).toBe('Count to 100 by ones and by tens.')
  })

  it('nests high school as category to domain to standard', () => {
    const hsf = fw.roots.find((r) => r.code === 'HSF')!
    const interpreting = hsf.children!.find((d) => d.code === 'HSF-IF')!
    expect(interpreting.label).toBe('Interpreting Functions')
    expect(interpreting.children!.some((s) => s.code === 'HSF-IF.B.4')).toBe(true)
  })

  it('holds the practices directly under MP', () => {
    const mp = fw.roots.find((r) => r.code === 'MP')!
    expect(mp.label).toBe('Standards for Mathematical Practice')
    expect(mp.children!.map((c) => c.code)).toEqual([
      'CCSS.Math.Practice.MP1', 'CCSS.Math.Practice.MP2', 'CCSS.Math.Practice.MP3',
      'CCSS.Math.Practice.MP4', 'CCSS.Math.Practice.MP5', 'CCSS.Math.Practice.MP6',
      'CCSS.Math.Practice.MP7', 'CCSS.Math.Practice.MP8',
    ])
  })

  it('has unique non-empty codes and labels throughout', () => {
    expect(new Set(flat.map((e) => e.code)).size).toBe(flat.length)
    expect(flat.every((e) => e.code.length > 0 && e.label.length > 0)).toBe(true)
  })

  it('sorts standards numerically within a domain', () => {
    const g1 = fw.roots.find((r) => r.code === '1')!
    const oa = g1.children!.find((d) => d.code === '1.OA')!
    const nums = oa.children!.map((s) => Number(s.code.split('.')[3].replace(/[a-z]$/, '')))
    expect(nums).toEqual([...nums].sort((a, b) => a - b))
  })
})
