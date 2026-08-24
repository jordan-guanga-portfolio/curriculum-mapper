import type { FrameworkNode, FrameworkSpec } from '../types'
import { readCsv } from './csv'

interface C3Row {
  code: string
  statement: string
  orig_dimension: string
}

// D1.1.3-5      ->  dimension 1,           indicator 1,  band 3-5
// D2.Civ.1.K-2  ->  dimension 2, Civics,   indicator 1,  band K-2
const C3_CODE = /^D(\d)\.(?:([A-Za-z]{3})\.)?(\d+)\.(K-2|3-5|6-8|9-12)$/

const BAND_ORDER = ['K-2', '3-5', '6-8', '9-12']
const BAND_LABELS: Record<string, string> = {
  'K-2': 'Grades K–2',
  '3-5': 'Grades 3–5',
  '6-8': 'Grades 6–8',
  '9-12': 'Grades 9–12',
}

const DISCIPLINE_ORDER = ['Civ', 'Eco', 'Geo', 'His']
const DISCIPLINE_LABELS: Record<string, string> = {
  Civ: 'Civics',
  Eco: 'Economics',
  Geo: 'Geography',
  His: 'History',
}

export function buildC3(): FrameworkSpec {
  const rows = readCsv<C3Row>('formatted_c3SocialStudies.csv')
  const dimensions = new Map<string, FrameworkNode>()

  function child(parent: FrameworkNode, code: string, label: string): FrameworkNode {
    let node = parent.children!.find((c) => c.code === code)
    if (!node) {
      node = { code, label, children: [] }
      parent.children!.push(node)
    }
    return node
  }

  for (const row of rows) {
    const match = C3_CODE.exec(row.code)
    if (!match) throw new Error(`C3: unrecognised code ${row.code}`)
    const [, dimension, discipline, , band] = match

    const dimCode = `D${dimension}`
    let dimNode = dimensions.get(dimCode)
    if (!dimNode) {
      dimNode = { code: dimCode, label: row.orig_dimension, children: [] }
      dimensions.set(dimCode, dimNode)
    }

    const parent = discipline
      ? child(dimNode, `${dimCode}.${discipline}`, DISCIPLINE_LABELS[discipline])
      : dimNode
    const bandCode = discipline ? `${dimCode}.${discipline}.${band}` : `${dimCode}.${band}`
    child(parent, bandCode, BAND_LABELS[band])
      .children!.push({ code: row.code, label: row.statement })
  }

  const bandIndex = (code: string) => BAND_ORDER.indexOf(code.split('.').pop()!)
  const indicatorNumber = (code: string) => Number(code.split('.').at(-2))

  function sortBands(parent: FrameworkNode): void {
    parent.children!.sort((a, b) => bandIndex(a.code) - bandIndex(b.code))
    for (const bandNode of parent.children!) {
      bandNode.children!.sort((a, b) => indicatorNumber(a.code) - indicatorNumber(b.code))
    }
  }

  for (const dimNode of dimensions.values()) {
    // Only D2 has a discipline tier; every other dimension goes dimension →
    // band directly.
    const hasDisciplines = dimNode.children!.some((c) =>
      DISCIPLINE_ORDER.includes(c.code.split('.')[1]),
    )
    if (hasDisciplines) {
      dimNode.children!.sort(
        (a, b) =>
          DISCIPLINE_ORDER.indexOf(a.code.split('.')[1]) -
          DISCIPLINE_ORDER.indexOf(b.code.split('.')[1]),
      )
      for (const disc of dimNode.children!) sortBands(disc)
    } else {
      sortBands(dimNode)
    }
  }

  return {
    name: 'C3 Framework for Social Studies',
    source: 'c3',
    kind: 'standard',
    subject: 'Social Studies',
    roots: ['D1', 'D2', 'D3', 'D4'].map((code) => {
      const node = dimensions.get(code)
      if (!node) throw new Error(`C3: expected dimension ${code} to be present`)
      return node
    }),
  }
}
