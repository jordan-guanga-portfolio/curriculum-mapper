import type { SupabaseClient } from '@supabase/supabase-js'
import ccss from '../../data/ccss.json'
import type { FrameworkSpec } from './types'
import { flattenNodes } from './flatten'

async function findOrCreateFramework(client: SupabaseClient, fw: FrameworkSpec): Promise<string> {
  const { data: existing, error: selErr } = await client
    .from('framework').select('id').eq('name', fw.name).eq('source', fw.source).maybeSingle()
  if (selErr) throw new Error(selErr.message)
  if (existing) {
    const { error: updErr } = await client
      .from('framework').update({ subject: fw.subject }).eq('id', existing.id)
    if (updErr) throw new Error(updErr.message)
    return existing.id
  }
  const { data: created, error: insErr } = await client
    .from('framework').insert({ name: fw.name, kind: fw.kind, source: fw.source, subject: fw.subject }).select('id').single()
  if (insErr) throw new Error(insErr.message)
  return created.id
}

export async function importFramework(
  client: SupabaseClient,
  fw: FrameworkSpec,
): Promise<{ frameworkId: string; elementCount: number }> {
  const frameworkId = await findOrCreateFramework(client, fw)
  const flat = flattenNodes(fw.roots)

  // Map code -> element id, creating rows that don't exist yet. Parents come
  // before children (depth-first order), so parentCode is always resolvable.
  const idByCode = new Map<string, string>()
  for (const el of flat) {
    const { data: existing, error: selErr } = await client
      .from('framework_element').select('id')
      .eq('framework_id', frameworkId).eq('code', el.code).maybeSingle()
    if (selErr) throw new Error(selErr.message)
    const parentId = el.parentCode ? idByCode.get(el.parentCode) ?? null : null
    if (existing) {
      idByCode.set(el.code, existing.id)
      const { error: updErr } = await client.from('framework_element')
        .update({ label: el.label, parent_id: parentId, sort: el.sort }).eq('id', existing.id)
      if (updErr) throw new Error(updErr.message)
    } else {
      const { data: created, error: insErr } = await client.from('framework_element')
        .insert({ framework_id: frameworkId, parent_id: parentId, code: el.code, label: el.label, sort: el.sort })
        .select('id').single()
      if (insErr) throw new Error(insErr.message)
      idByCode.set(el.code, created.id)
    }
  }
  return { frameworkId, elementCount: flat.length }
}

export async function importAllCcss(
  client: SupabaseClient,
): Promise<{ frameworks: number; elements: number }> {
  const frameworks = ccss as unknown as FrameworkSpec[]
  let elements = 0
  for (const fw of frameworks) {
    const res = await importFramework(client, fw)
    elements += res.elementCount
  }
  return { frameworks: frameworks.length, elements }
}
