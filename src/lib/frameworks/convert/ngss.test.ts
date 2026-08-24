import { describe, it, expect } from 'vitest'
import { buildNgss } from './ngss'
import { flattenNodes } from '../flatten'
import type { FrameworkNode } from '../types'

function leaves(nodes: FrameworkNode[]): FrameworkNode[] {
  return nodes.flatMap((n) => (n.children?.length ? leaves(n.children) : [n]))
}

describe('buildNgss', () => {
  it('is an NGSS science standards framework', async () => {
    const fw = await buildNgss()
    expect(fw.name).toBe('Next Generation Science Standards')
    expect(fw.source).toBe('ngss')
    expect(fw.kind).toBe('standard')
    expect(fw.subject).toBe('Science')
  })

  it('has exactly 208 performance expectations', async () => {
    const fw = await buildNgss()
    expect(leaves(fw.roots)).toHaveLength(208)
  })

  it('includes HS-PS1-2, the PE missing from formatted_ngss.csv', async () => {
    const fw = await buildNgss()
    const pe = leaves(fw.roots).find((n) => n.code === 'HS-PS1-2')
    expect(pe).toBeDefined()
    expect(pe!.label.length).toBeGreaterThan(20)
  })

  it('orders bands from kindergarten to high school', async () => {
    const fw = await buildNgss()
    expect(fw.roots.map((r) => r.code)).toEqual([
      'K', '1', '2', 'K-2', '3', '4', '5', '3-5', 'MS', 'HS',
    ])
    expect(fw.roots.find((r) => r.code === 'MS')!.label).toBe('Middle School')
    expect(fw.roots.find((r) => r.code === 'K-2')!.label).toBe('Grades K–2')
  })

  it('nests band to DCI group to performance expectation', async () => {
    const fw = await buildNgss()
    const hs = fw.roots.find((r) => r.code === 'HS')!
    const ps1 = hs.children!.find((d) => d.code === 'HS-PS1')!
    expect(ps1.label).toBe('PS1: Matter and Its Interactions')
    expect(ps1.children!.map((c) => c.code).slice(0, 3)).toEqual(['HS-PS1-1', 'HS-PS1-2', 'HS-PS1-3'])
  })

  it('covers all twelve DCI groups that appear in the PEs', async () => {
    const fw = await buildNgss()
    const groups = new Set(
      fw.roots.flatMap((b) => b.children!.map((d) => d.code.split('-').pop()!)),
    )
    expect([...groups].sort()).toEqual([
      'ESS1', 'ESS2', 'ESS3', 'ETS1', 'LS1', 'LS2', 'LS3', 'LS4', 'PS1', 'PS2', 'PS3', 'PS4',
    ])
  })

  it('has unique non-empty codes and labels throughout', async () => {
    const fw = await buildNgss()
    const flat = flattenNodes(fw.roots)
    expect(new Set(flat.map((e) => e.code)).size).toBe(flat.length)
    expect(flat.every((e) => e.code.length > 0 && e.label.length > 0)).toBe(true)
  })
})
