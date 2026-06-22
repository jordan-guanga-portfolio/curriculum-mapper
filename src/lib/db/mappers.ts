import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap,
} from '../domain/types'
import type {
  FrameworkElementRow, AlignmentRow, AssessmentRow, AssessmentTypeRow, AssessmentMapRow,
} from './rows'

export function mapFrameworkElement(row: FrameworkElementRow): FrameworkElement {
  return {
    id: row.id,
    frameworkId: row.framework_id,
    parentId: row.parent_id,
    code: row.code,
    label: row.label,
    kind: row.kind,
  }
}

export function mapAlignment(row: AlignmentRow): Alignment {
  return { elementId: row.element_id, unitId: row.unit_id }
}

export function mapAssessment(row: AssessmentRow): Assessment {
  return { id: row.id, unitId: row.unit_id, typeId: row.type_id }
}

export function mapAssessmentType(row: AssessmentTypeRow): AssessmentType {
  return { id: row.id, label: row.label, isSummative: row.is_summative }
}

export function mapAssessmentMap(row: AssessmentMapRow): AssessmentMap {
  return { assessmentId: row.assessment_id, elementId: row.element_id }
}
