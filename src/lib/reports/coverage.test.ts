import { describe, it, expect } from 'vitest'
import { coverage } from './coverage'
import type { FrameworkElement, Alignment } from '../domain/types'

const std = (id: string): FrameworkElement => ({
  id, frameworkId: 'ccss', parentId: null, code: id, label: id, kind: 'standard',
})

describe('coverage', () => {
  it('splits standard elements into taught and untaught', () => {
    const elements = [std('e1'), std('e2'), std('e3')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const result = coverage(elements, alignments)
    expect(result.taught.map(e => e.id)).toEqual(['e1'])
    expect(result.untaught.map(e => e.id)).toEqual(['e2', 'e3'])
  })

  it('ignores non-standard elements', () => {
    const disposition: FrameworkElement = {
      id: 'd1', frameworkId: 'tft', parentId: null, code: 'JS', label: 'Justice Seeker', kind: 'disposition',
    }
    const result = coverage([disposition], [])
    expect(result.taught).toEqual([])
    expect(result.untaught).toEqual([])
  })

  it('counts an element taught if any alignment references it', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [
      { elementId: 'e1', unitId: 'u1' },
      { elementId: 'e1', unitId: 'u2' },
    ]
    expect(coverage(elements, alignments).taught.map(e => e.id)).toEqual(['e1'])
    expect(coverage(elements, alignments).untaught).toEqual([])
  })
})
