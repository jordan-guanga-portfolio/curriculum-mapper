import { describe, it, expect } from 'vitest'
import { assessmentAlignment } from './assessment-alignment'
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap,
} from '../domain/types'

const std = (id: string): FrameworkElement => ({
  id, frameworkId: 'ccss', parentId: null, code: id, label: id, kind: 'standard',
})
const types: AssessmentType[] = [
  { id: 't-quiz', label: 'Quiz', isSummative: false },
  { id: 't-test', label: 'Unit Test', isSummative: true },
]

describe('assessmentAlignment', () => {
  it('flags taught skills with no assessment as unassessed', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments: [], assessmentTypes: types,
      assessmentMaps: [], rule: { requiresSummative: true },
    })
    expect(result.assessed).toEqual([])
    expect(result.taughtButUnassessed.map(e => e.id)).toEqual(['e1'])
  })

  it('requires a summative assessment when requiresSummative is true', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u1', typeId: 't-quiz' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: true },
    })
    // only a non-summative quiz maps -> still unassessed under the rule
    expect(result.taughtButUnassessed.map(e => e.id)).toEqual(['e1'])
  })

  it('counts a summative assessment as properly assessed', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u1', typeId: 't-test' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: true },
    })
    expect(result.assessed.map(e => e.id)).toEqual(['e1'])
    expect(result.taughtButUnassessed).toEqual([])
  })

  it('accepts any assessment when requiresSummative is false', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u1', typeId: 't-quiz' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: false },
    })
    expect(result.assessed.map(e => e.id)).toEqual(['e1'])
    expect(result.taughtButUnassessed).toEqual([])
  })

  it('counts a cross-unit assessment (element taught in u1, summative assessment in u2)', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u2', typeId: 't-test' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: true },
    })
    expect(result.assessed.map(e => e.id)).toEqual(['e1'])
    expect(result.taughtButUnassessed).toEqual([])
  })

  it('never flags an untaught skill (only taught skills are evaluated)', () => {
    const elements = [std('e1'), std('e2')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments: [], assessmentTypes: types,
      assessmentMaps: [], rule: { requiresSummative: true },
    })
    // e2 is untaught, so it must NOT appear in taughtButUnassessed
    expect(result.taughtButUnassessed.map(e => e.id)).toEqual(['e1'])
  })
})
