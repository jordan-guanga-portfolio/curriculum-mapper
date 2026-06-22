import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap,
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

  const elementRows = await selectOrThrow(
    client.from('framework_element').select('id, framework_id, parent_id, code, label, kind'),
  )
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
    elements: elementRows.map(mapFrameworkElement),
    alignments: alignmentRows.map(mapAlignment),
    assessments: assessmentRows.map(mapAssessment),
    assessmentTypes: typeRows.map(mapAssessmentType),
    assessmentMaps: mapRows.map(mapAssessmentMap),
  }
}
