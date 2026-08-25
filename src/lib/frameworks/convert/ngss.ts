import ExcelJS from 'exceljs'
import path from 'node:path'
import type { FrameworkNode, FrameworkSpec } from '../types'
import { SOURCE_DIR, compareCodes } from './csv'

// HS-PS1-2  ->  band HS, discipline PS, DCI group number 1, PE number 2
const NGSS_PE = /^(K-2|3-5|K|[1-5]|MS|HS)-(PS|LS|ESS|ETS)(\d)-(\d+)$/

const BAND_ORDER = ['K', '1', '2', 'K-2', '3', '4', '5', '3-5', 'MS', 'HS']

const BAND_LABELS: Record<string, string> = {
  K: 'Kindergarten',
  '1': 'Grade 1', '2': 'Grade 2', '3': 'Grade 3', '4': 'Grade 4', '5': 'Grade 5',
  'K-2': 'Grades K–2',
  '3-5': 'Grades 3–5',
  MS: 'Middle School',
  HS: 'High School',
}

// Official disciplinary core idea titles. Not present in the workbook.
const DCI_LABELS: Record<string, string> = {
  PS1: 'Matter and Its Interactions',
  PS2: 'Motion and Stability: Forces and Interactions',
  PS3: 'Energy',
  PS4: 'Waves and Their Applications in Technologies for Information Transfer',
  LS1: 'From Molecules to Organisms: Structures and Processes',
  LS2: 'Ecosystems: Interactions, Energy, and Dynamics',
  LS3: 'Heredity: Inheritance and Variation of Traits',
  LS4: 'Biological Evolution: Unity and Diversity',
  ESS1: "Earth's Place in the Universe",
  ESS2: "Earth's Systems",
  ESS3: 'Earth and Human Activity',
  ETS1: 'Engineering Design',
  ETS2: 'Links Among Engineering, Technology, Science, and Society',
}

interface Pe {
  code: string
  text: string
}

async function readPeSheet(): Promise<Pe[]> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(path.join(SOURCE_DIR, 'CodesForNGSSelements_TedWillard.xlsx'))
  const sheet = workbook.getWorksheet('PE Codes')
  if (!sheet) throw new Error('NGSS: "PE Codes" sheet not found')

  const out: Pe[] = []
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return // header: PE Code | PerformanceExpectation
    const code = String(row.getCell(1).text ?? '').trim()
    const text = String(row.getCell(2).text ?? '').trim()
    if (!code) return
    out.push({ code, text })
  })
  return out
}

export async function buildNgss(): Promise<FrameworkSpec> {
  const pes = await readPeSheet()
  const bands = new Map<string, FrameworkNode>()

  for (const pe of pes) {
    const match = NGSS_PE.exec(pe.code)
    if (!match) throw new Error(`NGSS: unrecognised PE code ${pe.code}`)
    const [, band, discipline, groupNumber] = match

    let bandNode = bands.get(band)
    if (!bandNode) {
      bandNode = { code: band, label: BAND_LABELS[band], children: [] }
      bands.set(band, bandNode)
    }

    const group = `${discipline}${groupNumber}`
    const dciCode = `${band}-${group}`
    let dciNode = bandNode.children!.find((d) => d.code === dciCode)
    if (!dciNode) {
      dciNode = { code: dciCode, label: `${group}: ${DCI_LABELS[group]}`, children: [] }
      bandNode.children!.push(dciNode)
    }

    dciNode.children!.push({ code: pe.code, label: pe.text })
  }

  for (const bandNode of bands.values()) {
    bandNode.children!.sort((a, b) => compareCodes(a.code, b.code))
    for (const dciNode of bandNode.children!) {
      dciNode.children!.sort((a, b) => compareCodes(a.code, b.code))
    }
  }

  return {
    name: 'Next Generation Science Standards',
    source: 'ngss',
    kind: 'standard',
    subject: 'Science',
    roots: BAND_ORDER.map((code) => {
      const node = bands.get(code)
      if (!node) throw new Error(`NGSS: expected band ${code} to be present`)
      return node
    }),
  }
}
