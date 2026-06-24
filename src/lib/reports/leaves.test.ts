import { describe, it, expect } from 'vitest'
import { leafElements } from './leaves'
import type { FrameworkElement } from '../domain/types'

const el = (id: string, parentId: string | null): FrameworkElement => ({
  id, frameworkId: 'f', parentId, code: id, label: id, kind: 'standard',
})

describe('leafElements', () => {
  it('returns only elements that are not a parent of any other', () => {
    // domain D has children C1, C2 (leaves); standalone S (leaf)
    const elements = [el('D', null), el('C1', 'D'), el('C2', 'D'), el('S', null)]
    expect(leafElements(elements).map((e) => e.id)).toEqual(['C1', 'C2', 'S'])
  })

  it('treats a flat list (no parents) as all leaves', () => {
    const elements = [el('A', null), el('B', null)]
    expect(leafElements(elements).map((e) => e.id)).toEqual(['A', 'B'])
  })

  it('returns empty for empty input', () => {
    expect(leafElements([])).toEqual([])
  })
})
