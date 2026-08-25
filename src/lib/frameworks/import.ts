import type { SupabaseClient } from '@supabase/supabase-js'
import { ALL_FRAMEWORKS } from '../../data/frameworks'
import type { FrameworkSpec } from './types'
import { flattenNodes, type FlatElement } from './flatten'
import { mathShorthandAliases } from './aliases'

const CHUNK = 500

async function findOrCreateFramework(client: SupabaseClient, fw: FrameworkSpec): Promise<string> {
  const { data: existing, error: selErr } = await client
    .from('framework').select('id').eq('name', fw.name).eq('source', fw.source).maybeSingle()
  if (selErr) throw new Error(selErr.message)
  if (existing) {
    const { error: updErr } = await client
      .from('framework').update({ kind: fw.kind, subject: fw.subject }).eq('id', existing.id)
    if (updErr) throw new Error(updErr.message)
    return existing.id
  }
  const { data: created, error: insErr } = await client
    .from('framework')
    .insert({ name: fw.name, kind: fw.kind, source: fw.source, subject: fw.subject })
    .select('id').single()
  if (insErr) throw new Error(insErr.message)
  return created.id
}

// Group elements by tree depth. flattenNodes emits depth-first, so a parent
// always precedes its children, but upserts happen a level at a time so every
// parent_id is resolvable before the level that needs it is written.
function byDepth(flat: FlatElement[]): FlatElement[][] {
  const depth = new Map<string, number>()
  const levels: FlatElement[][] = []
  for (const el of flat) {
    const d = el.parentCode === null ? 0 : (depth.get(el.parentCode) ?? 0) + 1
    depth.set(el.code, d)
    ;(levels[d] ??= []).push(el)
  }
  return levels
}

function chunked<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

async function upsertAliases(
  client: SupabaseClient,
  idByCode: Map<string, string>,
): Promise<void> {
  const rows: { element_id: string; alias: string }[] = []
  for (const [code, elementId] of idByCode) {
    for (const alias of mathShorthandAliases(code)) {
      rows.push({ element_id: elementId, alias })
    }
  }
  for (const batch of chunked(rows, CHUNK)) {
    const { error } = await client
      .from('framework_element_alias')
      .upsert(batch, { onConflict: 'element_id,alias', ignoreDuplicates: true })
    if (error) throw new Error(`aliases: ${error.message}`)
  }
}

export async function importFramework(
  client: SupabaseClient,
  fw: FrameworkSpec,
): Promise<{ frameworkId: string; elementCount: number }> {
  const frameworkId = await findOrCreateFramework(client, fw)
  const flat = flattenNodes(fw.roots)
  const idByCode = new Map<string, string>()

  for (const level of byDepth(flat)) {
    for (const batch of chunked(level, CHUNK)) {
      const rows = batch.map((el) => ({
        framework_id: frameworkId,
        parent_id: el.parentCode ? idByCode.get(el.parentCode) ?? null : null,
        code: el.code,
        label: el.label,
        sort: el.sort,
      }))
      const { data, error } = await client
        .from('framework_element')
        .upsert(rows, { onConflict: 'framework_id,code' })
        .select('id, code')
      if (error) throw new Error(`${fw.name}: ${error.message}`)
      for (const row of data as { id: string; code: string }[]) {
        idByCode.set(row.code, row.id)
      }
    }
  }

  await upsertAliases(client, idByCode)

  return { frameworkId, elementCount: flat.length }
}

export async function importAllFrameworks(
  client: SupabaseClient,
): Promise<{ frameworks: number; elements: number }> {
  let elements = 0
  for (const fw of ALL_FRAMEWORKS) {
    const res = await importFramework(client, fw)
    elements += res.elementCount
  }
  return { frameworks: ALL_FRAMEWORKS.length, elements }
}
