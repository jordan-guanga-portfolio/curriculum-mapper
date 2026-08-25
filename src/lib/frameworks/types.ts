export type FrameworkSource = 'ccss' | 'ngss' | 'c3' | 'tft' | 'ap' | 'custom'
export type FrameworkKind = 'standard' | 'disposition' | 'narrative'
export type FrameworkSubject = 'Math' | 'ELA' | 'Science' | 'Social Studies' | null

export interface FrameworkNode {
  code: string
  label: string
  children?: FrameworkNode[]
}

export interface FrameworkSpec {
  name: string
  source: FrameworkSource
  kind: FrameworkKind
  subject: FrameworkSubject
  roots: FrameworkNode[]
}
