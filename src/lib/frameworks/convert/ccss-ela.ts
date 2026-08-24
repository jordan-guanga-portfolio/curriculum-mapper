import type { FrameworkNode, FrameworkSpec } from '../types'
import { compareCodes, readCsv } from './csv'

interface ElaRow {
  code: string
  statement: string
  orig_dimension: string
}

// CCRA.R.1  ->  anchor standard, strand R, number 1
const ELA_ANCHOR = /^CCRA\.([A-Z]+)\.(\d+)$/
// RL.9-10.1a  ->  strand RL, grade token 9-10, number 1, suffix a
const ELA_GRADED = /^([A-Z]+)\.(K|\d+|\d+-\d+)\.(\d+)([a-z])?$/

const ANCHOR_STRAND_ORDER = ['R', 'W', 'SL', 'L']
const ANCHOR_STRAND_LABELS: Record<string, string> = {
  R: 'Reading',
  W: 'Writing',
  SL: 'Speaking & Listening',
  L: 'Language',
}

const ROOT_ORDER = ['CCRA', 'RL', 'RI', 'RF', 'W', 'SL', 'L', 'RH', 'RST', 'WHST']

// Explicit, because `compareCodes` would sort `RL.K` after `RL.1` — 'K' is a
// text chunk and loses to a numeric one. These are every grade token that
// appears in the dataset.
const GRADE_TOKEN_ORDER = [
  'K', '1', '2', '3', '4', '5', '6', '7', '8', '6-8', '9-10', '11-12',
]

// En dashes, not hyphens, in human-facing band labels.
function gradeLabel(token: string): string {
  if (token === 'K') return 'Kindergarten'
  if (token.includes('-')) {
    const [from, to] = token.split('-')
    return `Grades ${from}–${to}`
  }
  return `Grade ${token}`
}

export function buildCcssEla(): FrameworkSpec {
  const rows = readCsv<ElaRow>('formatted_CommonCoreELA.csv')

  const anchorRoot: FrameworkNode = {
    code: 'CCRA',
    label: 'College & Career Readiness Anchor Standards',
    children: [],
  }
  const strands = new Map<string, FrameworkNode>()

  function child(parent: FrameworkNode, code: string, label: string): FrameworkNode {
    let node = parent.children!.find((c) => c.code === code)
    if (!node) {
      node = { code, label, children: [] }
      parent.children!.push(node)
    }
    return node
  }

  for (const row of rows) {
    const anchor = ELA_ANCHOR.exec(row.code)
    if (anchor) {
      const strand = anchor[1]
      child(anchorRoot, `CCRA.${strand}`, ANCHOR_STRAND_LABELS[strand])
        .children!.push({ code: row.code, label: row.statement })
      continue
    }

    const graded = ELA_GRADED.exec(row.code)
    if (graded) {
      const [, strand, gradeToken] = graded
      let strandNode = strands.get(strand)
      if (!strandNode) {
        strandNode = { code: strand, label: row.orig_dimension, children: [] }
        strands.set(strand, strandNode)
      }
      child(strandNode, `${strand}.${gradeToken}`, gradeLabel(gradeToken))
        .children!.push({ code: row.code, label: row.statement })
      continue
    }

    throw new Error(`CCSS ELA: unrecognised code ${row.code}`)
  }

  anchorRoot.children!.sort(
    (a, b) =>
      ANCHOR_STRAND_ORDER.indexOf(a.code.slice('CCRA.'.length)) -
      ANCHOR_STRAND_ORDER.indexOf(b.code.slice('CCRA.'.length)),
  )
  for (const strandNode of anchorRoot.children!) {
    strandNode.children!.sort((a, b) => compareCodes(a.code, b.code))
  }
  const gradeIndex = (code: string) =>
    GRADE_TOKEN_ORDER.indexOf(code.slice(code.indexOf('.') + 1))

  for (const strandNode of strands.values()) {
    strandNode.children!.sort((a, b) => gradeIndex(a.code) - gradeIndex(b.code))
    for (const gradeNode of strandNode.children!) {
      gradeNode.children!.sort((a, b) => compareCodes(a.code, b.code))
    }
  }

  const byCode = new Map<string, FrameworkNode>([['CCRA', anchorRoot], ...strands])

  return {
    name: 'Common Core ELA',
    source: 'ccss',
    kind: 'standard',
    subject: 'ELA',
    roots: ROOT_ORDER.map((code) => {
      const node = byCode.get(code)
      if (!node) throw new Error(`CCSS ELA: expected root ${code} to be present`)
      return node
    }),
  }
}
