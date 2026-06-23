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
    const second = await importAllCcss(client)
    const { count: fwAfter } = await client.from('framework').select('*', { count: 'exact', head: true }).eq('source', 'ccss')
    expect(second.frameworks).toBe(first.frameworks)
    expect(fwAfter).toBe(fwBefore)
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
