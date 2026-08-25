import { describe, it, expect } from 'vitest'
import { mathShorthandAliases } from './aliases'
import { buildCcssMath } from './convert/ccss-math'
import { flattenNodes } from './flatten'

describe('mathShorthandAliases', () => {
  it('drops the cluster letter and offers both HS prefix forms', () => {
    expect(mathShorthandAliases('HSF-IF.B.4')).toEqual(['F-IF.4', 'HSF-IF.4'])
  })

  it('drops the cluster letter for K-8 codes, keeping any sub-standard suffix', () => {
    expect(mathShorthandAliases('5.NF.B.3')).toEqual(['5.NF.3'])
    expect(mathShorthandAliases('5.MD.C.5a')).toEqual(['5.MD.5a'])
  })

  it('produces no aliases for the mathematical practices', () => {
    expect(mathShorthandAliases('CCSS.Math.Practice.MP1')).toEqual([])
  })

  it('produces no aliases for a non-math code', () => {
    expect(mathShorthandAliases('RL.9-10.1')).toEqual([])
    expect(mathShorthandAliases('HS-PS1-2')).toEqual([])
  })

  it('generates 701 aliases across all 517 math standards with zero collisions', () => {
    const codes = flattenNodes(buildCcssMath().roots).map((e) => e.code)
    const aliases = codes.flatMap(mathShorthandAliases)
    expect(aliases).toHaveLength(701)
    expect(new Set(aliases).size).toBe(701)
  })

  it('never produces an alias that collides with a canonical code', () => {
    const codes = flattenNodes(buildCcssMath().roots).map((e) => e.code)
    const canonical = new Set(codes)
    const collisions = codes.flatMap(mathShorthandAliases).filter((a) => canonical.has(a))
    expect(collisions).toEqual([])
  })
})
