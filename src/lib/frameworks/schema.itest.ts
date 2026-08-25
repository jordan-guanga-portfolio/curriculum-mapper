import { describe, it, expect, afterAll } from 'vitest'
import { createServiceClient } from '../db/client'

const client = createServiceClient()
const NAME = 'ITest Schema FW'

afterAll(async () => {
  await client.from('framework').delete().eq('name', NAME)
})

describe('framework schema (integration)', () => {
  it('accepts ngss and c3 as sources', async () => {
    for (const source of ['ngss', 'c3'] as const) {
      const { data, error } = await client
        .from('framework')
        .insert({ name: `${NAME} ${source}`, kind: 'standard', source, subject: 'Science' })
        .select('id').single()
      expect(error).toBeNull()
      expect(data!.id).toBeTruthy()
      await client.from('framework').delete().eq('id', data!.id)
    }
  })

  it('rejects a duplicate (framework_id, code) element', async () => {
    const { data: fw } = await client.from('framework')
      .insert({ name: NAME, kind: 'standard', source: 'custom', subject: null })
      .select('id').single()
    const row = { framework_id: fw!.id, code: 'DUP-1', label: 'first' }
    const { error: firstErr } = await client.from('framework_element').insert(row)
    expect(firstErr).toBeNull()
    const { error: secondErr } = await client.from('framework_element').insert(row)
    expect(secondErr).not.toBeNull()
  })

  it('stores an alias against an element and cascades on delete', async () => {
    const { data: fw } = await client.from('framework')
      .insert({ name: `${NAME} alias`, kind: 'standard', source: 'ccss', subject: 'Math' })
      .select('id').single()
    const { data: el } = await client.from('framework_element')
      .insert({ framework_id: fw!.id, code: 'HSF-IF.B.4', label: 'x' })
      .select('id').single()
    const { error } = await client.from('framework_element_alias')
      .insert({ element_id: el!.id, alias: 'F-IF.4' })
    expect(error).toBeNull()

    await client.from('framework').delete().eq('id', fw!.id)
    const { count } = await client.from('framework_element_alias')
      .select('*', { count: 'exact', head: true }).eq('element_id', el!.id)
    expect(count).toBe(0)
  })
})
