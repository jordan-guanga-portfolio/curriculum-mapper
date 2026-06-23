export interface CcssNode {
  code: string
  label: string
  children?: CcssNode[]
}

export interface CcssFramework {
  name: string
  source: 'ccss'
  kind: 'standard'
  subject: 'Math' | 'ELA'
  roots: CcssNode[]
}
