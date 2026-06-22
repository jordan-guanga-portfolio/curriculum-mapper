import { describe, it, expect } from 'vitest'
import {
  mapFrameworkElement, mapAlignment, mapAssessment, mapAssessmentType, mapAssessmentMap,
} from './mappers'

describe('mappers', () => {
  it('maps a framework_element row to a domain FrameworkElement', () => {
    expect(mapFrameworkElement({
      id: 'e1', framework_id: 'f1', parent_id: null,
      code: 'A-SSE.1', label: 'Interpret', kind: 'standard',
    })).toEqual({
      id: 'e1', frameworkId: 'f1', parentId: null,
      code: 'A-SSE.1', label: 'Interpret', kind: 'standard',
    })
  })

  it('preserves a non-null parent_id', () => {
    expect(mapFrameworkElement({
      id: 'e2', framework_id: 'f1', parent_id: 'e1',
      code: 'c', label: 'l', kind: 'disposition',
    }).parentId).toBe('e1')
  })

  it('maps an alignment row', () => {
    expect(mapAlignment({ element_id: 'e1', unit_id: 'u1' }))
      .toEqual({ elementId: 'e1', unitId: 'u1' })
  })

  it('maps an assessment row', () => {
    expect(mapAssessment({ id: 'a1', unit_id: 'u1', type_id: 't1' }))
      .toEqual({ id: 'a1', unitId: 'u1', typeId: 't1' })
  })

  it('maps an assessment_type row (is_summative -> isSummative)', () => {
    expect(mapAssessmentType({ id: 't1', label: 'Test', is_summative: true }))
      .toEqual({ id: 't1', label: 'Test', isSummative: true })
  })

  it('maps an assessment_map row', () => {
    expect(mapAssessmentMap({ assessment_id: 'a1', element_id: 'e1' }))
      .toEqual({ assessmentId: 'a1', elementId: 'e1' })
  })
})
