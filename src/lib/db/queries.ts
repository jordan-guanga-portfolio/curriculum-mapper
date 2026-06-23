import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap, FrameworkKind,
} from '../domain/types'
import {
  mapFrameworkElement, mapAlignment, mapAssessment, mapAssessmentType, mapAssessmentMap,
} from './mappers'

export interface ReportInputs {
  elements: FrameworkElement[]
  alignments: Alignment[]
  assessments: Assessment[]
  assessmentTypes: AssessmentType[]
  assessmentMaps: AssessmentMap[]
}

async function selectOrThrow<T>(promise: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await promise
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function loadCourseReportInputs(
  client: SupabaseClient,
  courseId: string,
): Promise<ReportInputs> {
  const terms = await selectOrThrow(client.from('term').select('id').eq('course_id', courseId))
  const termIds = terms.map((t: { id: string }) => t.id)

  const unitRows = termIds.length
    ? await selectOrThrow(client.from('unit').select('id').in('term_id', termIds))
    : []
  const unitIds = unitRows.map((u: { id: string }) => u.id)

  // Which frameworks does this course align to? If none are explicitly
  // associated, fall back to all frameworks (preserves single-course behavior).
  const courseFrameworks = await selectOrThrow<{ framework_id: string }>(
    client.from('course_framework').select('framework_id').eq('course_id', courseId),
  )
  const frameworkIds = courseFrameworks.map((r) => r.framework_id)

  const baseElementQuery = client
    .from('framework_element')
    .select('id, framework_id, parent_id, code, label, framework(kind)')
  const elementQuery = frameworkIds.length > 0
    ? baseElementQuery.in('framework_id', frameworkIds) as typeof baseElementQuery
    : baseElementQuery
  type ElementJoinRow = {
    id: string
    framework_id: string
    parent_id: string | null
    code: string
    label: string
    framework: { kind: FrameworkKind } | null
  }
  const elementJoinRows = (await selectOrThrow(elementQuery)) as unknown as ElementJoinRow[]
  const elements = elementJoinRows.map((r) => {
    const kind = r.framework?.kind
    if (!kind) {
      throw new Error(`framework_element ${r.id} has no resolvable framework.kind (orphaned or RLS-hidden framework)`)
    }
    return mapFrameworkElement({
      id: r.id,
      framework_id: r.framework_id,
      parent_id: r.parent_id,
      code: r.code,
      label: r.label,
      kind,
    })
  })
  const typeRows = await selectOrThrow(
    client.from('assessment_type').select('id, label, is_summative'),
  )
  const alignmentRows = unitIds.length
    ? await selectOrThrow(client.from('alignment').select('element_id, unit_id').in('unit_id', unitIds))
    : []
  const assessmentRows = unitIds.length
    ? await selectOrThrow(client.from('assessment').select('id, unit_id, type_id').in('unit_id', unitIds))
    : []
  const assessmentIds = assessmentRows.map((a: { id: string }) => a.id)
  const mapRows = assessmentIds.length
    ? await selectOrThrow(client.from('assessment_map').select('assessment_id, element_id').in('assessment_id', assessmentIds))
    : []

  return {
    elements,
    alignments: alignmentRows.map(mapAlignment),
    assessments: assessmentRows.map(mapAssessment),
    assessmentTypes: typeRows.map(mapAssessmentType),
    assessmentMaps: mapRows.map(mapAssessmentMap),
  }
}
