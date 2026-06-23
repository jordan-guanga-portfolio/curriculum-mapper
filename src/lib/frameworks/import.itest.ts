import { describe, it, expect } from 'vitest'
import { createServiceClient } from '../db/client'
import { importAllCcss, importFramework } from './import'
import type { CcssFramework } from './ccss-types'

const client = createServiceClient()

describe('CCSS importer (integration)', () => {
  it('imports all bundled CCSS frameworks and is idempotent', async () => {
    const first = await importAllCcss(client)
    expect(first.frameworks).toBeGreaterThanOrEqual(2)
    expect(first.elements).toBeGreaterThan(0)

    // re-run: counts of rows in DB must not grow
    const { count: fwBefore } = await client.from('framework').select('*', { count: 'exact', head: true }).eq('source', 'ccss')
    const { data: ccssFrameworksBefore } = await client.from('framework').select('id').eq('source', 'ccss')
    const ccssIdsBefore = (ccssFrameworksBefore ?? []).map((r: { id: string }) => r.id)
    const { count: elBefore } = await client.from('framework_element').select('*', { count: 'exact', head: true }).in('framework_id', ccssIdsBefore)

    const second = await importAllCcss(client)

    const { count: fwAfter } = await client.from('framework').select('*', { count: 'exact', head: true }).eq('source', 'ccss')
    const { data: ccssFrameworksAfter } = await client.from('framework').select('id').eq('source', 'ccss')
    const ccssIdsAfter = (ccssFrameworksAfter ?? []).map((r: { id: string }) => r.id)
    const { count: elAfter } = await client.from('framework_element').select('*', { count: 'exact', head: true }).in('framework_id', ccssIdsAfter)

    expect(second.frameworks).toBe(first.frameworks)
    expect(fwAfter).toBe(fwBefore)
    expect(elAfter).toBe(elBefore)
  })

  it('wires parent_id from the tree (nested elements have a parent)', async () => {
    const fw: CcssFramework = {
      name: 'ITest Nest FW', source: 'ccss', kind: 'standard', subject: 'Math',
      roots: [{ code: 'ROOT-X', label: 'root', children: [{ code: 'CHILD-X', label: 'child' }] }],
    }
    const { frameworkId } = await importFramework(client, fw)
    const { data: root } = await client.from('framework_element')
      .select('id').eq('framework_id', frameworkId).eq('code', 'ROOT-X').single()
    const { data: child } = await client.from('framework_element')
      .select('parent_id').eq('framework_id', frameworkId).eq('code', 'CHILD-X').single()
    expect(child!.parent_id).toBe(root!.id)
  })
})
