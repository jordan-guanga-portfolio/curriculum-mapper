import { describe, it, expect } from 'vitest'
import { readCsv, compareCodes } from './csv'

interface MathRow { code: string; statement: string; orig_dimension: string }

describe('readCsv', () => {
  it('reads the math source with headers and strips the BOM', () => {
    const rows = readCsv<MathRow>('formatted_CommonCoreMath.csv')
    expect(rows).toHaveLength(517)
    expect(rows[0].code).toBe('K.CC.A.1')
    expect(rows[0].orig_dimension).toBe('Counting & Cardinality')
  })

  it('keeps commas inside quoted statements intact', () => {
    const rows = readCsv<MathRow>('formatted_CommonCoreMath.csv')
    const withComma = rows.find((r) => r.statement.includes(','))
    expect(withComma).toBeDefined()
    expect(withComma!.statement.startsWith('"')).toBe(false)
  })
})

describe('compareCodes', () => {
  it('orders numeric segments numerically, not lexically', () => {
    const sorted = ['1.OA.A.10', '1.OA.A.2', '1.OA.A.1'].sort(compareCodes)
    expect(sorted).toEqual(['1.OA.A.1', '1.OA.A.2', '1.OA.A.10'])
  })

  it('orders lettered sub-standards after the bare standard', () => {
    const sorted = ['5.NF.B.3b', '5.NF.B.3', '5.NF.B.3a'].sort(compareCodes)
    expect(sorted).toEqual(['5.NF.B.3', '5.NF.B.3a', '5.NF.B.3b'])
  })
})
