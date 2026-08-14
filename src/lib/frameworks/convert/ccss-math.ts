import type { FrameworkNode, FrameworkSpec } from '../types'
import { compareCodes, readCsv } from './csv'

interface MathRow {
  code: string
  statement: string
  orig_dimension: string
}

// K.CC.A.1  ->  grade K, domain CC, cluster A, standard 1
export const MATH_K8 = /^(K|[1-8])\.([A-Z]+)\.([A-Z])\.(\d+)([a-z])?$/
// HSF-IF.B.4  ->  category F, domain IF, cluster B, standard 4
export const MATH_HS = /^HS([NAFGS])-([A-Z]+)\.([A-Z])\.(\d+)([a-z])?$/
export const MATH_PRACTICE = /^CCSS\.Math\.Practice\.(MP\d+)$/

const GRADE_LABELS: Record<string, string> = {
  K: 'Kindergarten',
  '1': 'Grade 1', '2': 'Grade 2', '3': 'Grade 3', '4': 'Grade 4',
  '5': 'Grade 5', '6': 'Grade 6', '7': 'Grade 7', '8': 'Grade 8',
}

const HS_CATEGORY_LABELS: Record<string, string> = {
  N: 'High School — Number & Quantity',
  A: 'High School — Algebra',
  F: 'High School — Functions',
  G: 'High School — Geometry',
  S: 'High School — Statistics & Probability',
}

const ROOT_ORDER = [
  'K', '1', '2', '3', '4', '5', '6', '7', '8',
  'HSN', 'HSA', 'HSF', 'HSG', 'HSS', 'MP',
]

export function buildCcssMath(): FrameworkSpec {
  const rows = readCsv<MathRow>('formatted_CommonCoreMath.csv')
  const roots = new Map<string, FrameworkNode>()

  function root(code: string, label: string): FrameworkNode {
    let node = roots.get(code)
    if (!node) {
      node = { code, label, children: [] }
      roots.set(code, node)
    }
    return node
  }

  function domain(parent: FrameworkNode, code: string, label: string): FrameworkNode {
    let node = parent.children!.find((c) => c.code === code)
    if (!node) {
      node = { code, label, children: [] }
      parent.children!.push(node)
    }
    return node
  }

  for (const row of rows) {
    const practice = MATH_PRACTICE.exec(row.code)
    if (practice) {
      root('MP', 'Standards for Mathematical Practice')
        .children!.push({ code: row.code, label: row.statement })
      continue
    }

    const k8 = MATH_K8.exec(row.code)
    if (k8) {
      const [, grade, domainCode] = k8
      const gradeNode = root(grade, GRADE_LABELS[grade])
      domain(gradeNode, `${grade}.${domainCode}`, row.orig_dimension)
        .children!.push({ code: row.code, label: row.statement })
      continue
    }

    const hs = MATH_HS.exec(row.code)
    if (hs) {
      const [, category, domainCode] = hs
      const categoryNode = root(`HS${category}`, HS_CATEGORY_LABELS[category])
      domain(categoryNode, `HS${category}-${domainCode}`, row.orig_dimension)
        .children!.push({ code: row.code, label: row.statement })
      continue
    }

    throw new Error(`CCSS Math: unrecognised code ${row.code}`)
  }

  for (const node of roots.values()) {
    node.children!.sort((a, b) => compareCodes(a.code, b.code))
    for (const child of node.children!) {
      child.children?.sort((a, b) => compareCodes(a.code, b.code))
    }
  }

  return {
    name: 'Common Core Math',
    source: 'ccss',
    kind: 'standard',
    subject: 'Math',
    roots: ROOT_ORDER.map((code) => {
      const node = roots.get(code)
      if (!node) throw new Error(`CCSS Math: expected root ${code} to be present`)
      return node
    }),
  }
}
