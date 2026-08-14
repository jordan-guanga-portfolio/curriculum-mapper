import type { FrameworkNode } from './types'

export interface FlatElement {
  code: string
  label: string
  parentCode: string | null
  sort: number
}

export function flattenNodes(roots: FrameworkNode[]): FlatElement[] {
  const out: FlatElement[] = []
  function walk(nodes: FrameworkNode[], parentCode: string | null): void {
    nodes.forEach((node, index) => {
      out.push({ code: node.code, label: node.label, parentCode, sort: index })
      if (node.children && node.children.length > 0) {
        walk(node.children, node.code)
      }
    })
  }
  walk(roots, null)
  return out
}
