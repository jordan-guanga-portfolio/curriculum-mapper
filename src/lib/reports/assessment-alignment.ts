import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap, AssessmentRule,
} from '../domain/types'
import { coverage } from './coverage'

export interface AssessmentAlignmentResult {
  assessed: FrameworkElement[]
  taughtButUnassessed: FrameworkElement[]
}

export function assessmentAlignment(input: {
  elements: FrameworkElement[]
  alignments: Alignment[]
  assessments: Assessment[]
  assessmentTypes: AssessmentType[]
  assessmentMaps: AssessmentMap[]
  rule: AssessmentRule
}): AssessmentAlignmentResult {
  const { elements, alignments, assessments, assessmentTypes, assessmentMaps, rule } = input
  const taught = coverage(elements, alignments).taught

  const summativeTypeIds = new Set(
    assessmentTypes.filter(t => t.isSummative).map(t => t.id),
  )
  const assessmentById = new Map(assessments.map(a => [a.id, a]))

  // element id -> does it have a qualifying assessment?
  // An element is assessed if any qualifying AssessmentMap references it, independent of
  // which unit the assessment belongs to (assessment_map is a direct element link per the spec;
  // cross-unit assessment is intentional and allowed).
  const qualifies = (elementId: string): boolean => {
    const maps = assessmentMaps.filter(m => m.elementId === elementId)
    for (const m of maps) {
      const a = assessmentById.get(m.assessmentId)
      if (!a) continue
      if (!rule.requiresSummative) return true
      if (summativeTypeIds.has(a.typeId)) return true
    }
    return false
  }

  const assessed: FrameworkElement[] = []
  const taughtButUnassessed: FrameworkElement[] = []
  for (const el of taught) {
    if (qualifies(el.id)) assessed.push(el)
    else taughtButUnassessed.push(el)
  }
  return { assessed, taughtButUnassessed }
}
