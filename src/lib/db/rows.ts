import type { FrameworkKind } from '../domain/types'

export interface FrameworkElementRow {
  id: string
  framework_id: string
  parent_id: string | null
  code: string
  label: string
  kind: FrameworkKind
}

export interface AlignmentRow {
  element_id: string
  unit_id: string
}

export interface AssessmentRow {
  id: string
  unit_id: string
  type_id: string
}

export interface AssessmentTypeRow {
  id: string
  label: string
  is_summative: boolean
}

export interface AssessmentMapRow {
  assessment_id: string
  element_id: string
}
