import { describe, it, expect } from 'vitest'
import { formation } from './formation'
import type { FrameworkElement, Alignment } from '../domain/types'

const disp = (id: string): FrameworkElement => ({
  id, frameworkId: 'tft', parentId: null, code: id, label: id, kind: 'disposition',
})
const std = (id: string): FrameworkElement => ({
  id, frameworkId: 'ccss', parentId: null, code: id, label: id, kind: 'standard',
})
const narrative = (id: string): FrameworkElement => ({
  id, frameworkId: 'tft', parentId: null, code: id, label: id, kind: 'narrative',
})

describe('formation', () => {
  it('lists units each disposition appears in', () => {
    const elements = [disp('d1'), disp('d2')]
    const alignments: Alignment[] = [
      { elementId: 'd1', unitId: 'u1' },
      { elementId: 'd1', unitId: 'u2' },
    ]
    const result = formation(elements, alignments)
    expect(result.used).toEqual([{ element: elements[0], unitIds: ['u1', 'u2'] }])
    expect(result.unused.map(e => e.id)).toEqual(['d2'])
  })

  it('ignores non-disposition elements', () => {
    const result = formation([std('e1')], [{ elementId: 'e1', unitId: 'u1' }])
    expect(result.used).toEqual([])
    expect(result.unused).toEqual([])
  })

  it('surfaces only dispositions when kinds are interleaved', () => {
    const elements = [std('s1'), disp('d1'), narrative('n1')]
    const alignments: Alignment[] = [{ elementId: 'd1', unitId: 'u1' }]
    const result = formation(elements, alignments)
    expect(result.used).toEqual([{ element: elements[1], unitIds: ['u1'] }])
    expect(result.unused).toEqual([])
    // standards and narratives must not appear anywhere
    const allIds = [...result.used.map(u => u.element.id), ...result.unused.map(e => e.id)]
    expect(allIds).not.toContain('s1')
    expect(allIds).not.toContain('n1')
  })
})
