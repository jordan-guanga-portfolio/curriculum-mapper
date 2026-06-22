import { describe, it, expect } from 'vitest'
import type { FrameworkElement, Assessment, AssessmentRule } from './types'

describe('domain types', () => {
  it('constructs well-formed domain objects', () => {
    const el: FrameworkElement = {
      id: 'e1', frameworkId: 'ccss-math', parentId: null,
      code: 'A-SSE.1', label: 'Interpret expressions', kind: 'standard',
    }
    const a: Assessment = { id: 'a1', unitId: 'u1', typeId: 't-quiz' }
    const rule: AssessmentRule = { requiresSummative: true }
    expect(el.kind).toBe('standard')
    expect(a.unitId).toBe('u1')
    expect(rule.requiresSummative).toBe(true)
  })
})
