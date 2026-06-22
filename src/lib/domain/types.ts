export type FrameworkKind = 'standard' | 'disposition' | 'narrative'

export interface FrameworkElement {
  id: string
  frameworkId: string
  parentId: string | null
  code: string
  label: string
  kind: FrameworkKind
}

export interface Unit {
  id: string
  termId: string
  title: string
}

export interface Alignment {
  elementId: string
  unitId: string
}

export interface AssessmentType {
  id: string
  label: string
  isSummative: boolean
}

export interface Assessment {
  id: string
  unitId: string
  typeId: string
}

export interface AssessmentMap {
  assessmentId: string
  elementId: string
}

export interface AssessmentRule {
  requiresSummative: boolean
}
