import { describe, it, expect } from 'vitest'
import { createServiceClient } from '../db/client'
import { importAllFrameworks, importFramework } from './import'
import { ALL_FRAMEWORKS } from '@/data/frameworks'
import type { FrameworkSpec } from './types'
import { flattenNodes } from './flatten'
import { mathShorthandAliases } from './aliases'

const client = createServiceClient()

async function countElements(name: string): Promise<number> {
  const { data: fw } = await client.from('framework').select('id').eq('name', name).single()
  const { count } = await client.from('framework_element')
    .select('*', { count: 'exact', head: true }).eq('framework_id', fw!.id)
  return count ?? 0
}

describe('framework importer (integration)', () => {
  it('imports all ten frameworks with the expected element counts', async () => {
    const res = await importAllFrameworks(client)
    expect(res.frameworks).toBe(10)

    const expectedTotal = ALL_FRAMEWORKS.reduce((n, fw) => n + flattenNodes(fw.roots).length, 0)
    expect(res.elements).toBe(expectedTotal)

    for (const fw of ALL_FRAMEWORKS) {
      expect(`${fw.name}:${await countElements(fw.name)}`)
        .toBe(`${fw.name}:${flattenNodes(fw.roots).length}`)
    }
  }, 120_000)

  it('is idempotent — a second run adds no rows', async () => {
    await importAllFrameworks(client)
    const { count: before } = await client.from('framework_element').select('*', { count: 'exact', head: true })
    await importAllFrameworks(client)
    const { count: after } = await client.from('framework_element').select('*', { count: 'exact', head: true })
    expect(after).toBe(before)
  }, 120_000)

  it('wires parent_id from the tree at every depth', async () => {
    const fw: FrameworkSpec = {
      name: 'ITest Nest FW', source: 'custom', kind: 'standard', subject: null,
      roots: [{
        code: 'ROOT-X', label: 'root',
        children: [{ code: 'MID-X', label: 'mid', children: [{ code: 'LEAF-X', label: 'leaf' }] }],
      }],
    }
    const { frameworkId } = await importFramework(client, fw)
    const { data: rows } = await client.from('framework_element')
      .select('id, code, parent_id').eq('framework_id', frameworkId)
    const byCode = new Map(rows!.map((r) => [r.code, r]))
    expect(byCode.get('ROOT-X')!.parent_id).toBeNull()
    expect(byCode.get('MID-X')!.parent_id).toBe(byCode.get('ROOT-X')!.id)
    expect(byCode.get('LEAF-X')!.parent_id).toBe(byCode.get('MID-X')!.id)
    await client.from('framework').delete().eq('id', frameworkId)
  })

  it('re-labels an element whose label changed upstream', async () => {
    const base: FrameworkSpec = {
      name: 'ITest Relabel FW', source: 'custom', kind: 'standard', subject: null,
      roots: [{ code: 'RL-1', label: 'original' }],
    }
    const { frameworkId } = await importFramework(client, base)
    await importFramework(client, { ...base, roots: [{ code: 'RL-1', label: 'updated' }] })
    const { data } = await client.from('framework_element')
      .select('label').eq('framework_id', frameworkId).eq('code', 'RL-1').single()
    expect(data!.label).toBe('updated')
    await client.from('framework').delete().eq('id', frameworkId)
  })

  it('writes math shorthand aliases and stays idempotent', async () => {
    await importAllFrameworks(client)
    const { data: fw } = await client.from('framework')
      .select('id').eq('name', 'Common Core Math').single()
    const { data: el } = await client.from('framework_element')
      .select('id').eq('framework_id', fw!.id).eq('code', 'HSF-IF.B.4').single()
    const { data: aliases } = await client.from('framework_element_alias')
      .select('alias').eq('element_id', el!.id)
    expect((aliases ?? []).map((a: { alias: string }) => a.alias).sort())
      .toEqual(['F-IF.4', 'HSF-IF.4'])

    const { count: before } = await client.from('framework_element_alias')
      .select('*', { count: 'exact', head: true })
    await importAllFrameworks(client)
    const { count: after } = await client.from('framework_element_alias')
      .select('*', { count: 'exact', head: true })
    expect(after).toBe(before)
    expect(before).toBe(701)
  }, 120_000)

  // Counted through an inner join rather than `.in(element_id, [...])`: NGSS has
  // 279 elements, and that many UUIDs in a query string returns HTTP 414.
  async function aliasCount(frameworkName: string): Promise<number | null> {
    const { data: fw } = await client.from('framework')
      .select('id').eq('name', frameworkName).single()
    const { count, error } = await client.from('framework_element_alias')
      .select('element_id, framework_element!inner(framework_id)', { count: 'exact', head: true })
      .eq('framework_element.framework_id', fw!.id)
    if (error) throw new Error(error.message)
    return count
  }

  it('writes no aliases for non-math frameworks', async () => {
    expect(await aliasCount('Next Generation Science Standards')).toBe(0)
    expect(await aliasCount('Common Core ELA')).toBe(0)
    expect(mathShorthandAliases('HS-PS1-2')).toEqual([])
  }, 120_000)

  it('accounts for every alias against Common Core Math', async () => {
    expect(await aliasCount('Common Core Math')).toBe(701)
  }, 120_000)
})
