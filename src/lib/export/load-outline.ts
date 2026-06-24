import type { SupabaseClient } from '@supabase/supabase-js'
import type { CourseOutline, OutlineTerm } from './outline'

/**
 * Load a complete course outline (course name → terms → units → assessments)
 * using three bulk queries instead of an N+1 loop.
 *
 * **Client requirement:** callers must pass an authorized client — either the
 * service-role client, or an authenticated client whose RLS permits reading
 * this course's rows. Under a client that RLS filters out, terms and units
 * will come back empty and the export will render as just the course name.
 *
 * Note: an empty `terms` array is also the legitimate result for a course that
 * has no terms yet — it is NOT an error and this function intentionally does
 * not throw on empty terms.
 */
export async function loadCourseOutline(
  client: SupabaseClient,
  courseId: string,
): Promise<CourseOutline> {
  // 1. Fetch course name
  const { data: course, error: courseErr } = await client
    .from('course').select('name').eq('id', courseId).maybeSingle()
  if (courseErr) throw new Error(courseErr.message)
  if (!course) throw new Error(`Course not found: ${courseId}`)

  // 2. Bulk-fetch terms ordered by sort
  const { data: termRows, error: termErr } = await client
    .from('term').select('id, label').eq('course_id', courseId).order('sort')
  if (termErr) throw new Error(termErr.message)

  const termList = termRows ?? []
  const termIds = termList.map((t) => t.id)

  // 3. Bulk-fetch units ordered by sort (empty guard avoids a useless .in() call)
  const unitList: { id: string; title: string; term_id: string }[] = []
  if (termIds.length > 0) {
    const { data: unitRows, error: unitErr } = await client
      .from('unit').select('id, title, term_id').in('term_id', termIds).order('sort')
    if (unitErr) throw new Error(unitErr.message)
    unitList.push(...(unitRows ?? []))
  }

  const unitIds = unitList.map((u) => u.id)

  // 4. Bulk-fetch assessments ordered by title
  const assessmentList: { title: string; unit_id: string }[] = []
  if (unitIds.length > 0) {
    const { data: asmtRows, error: asmtErr } = await client
      .from('assessment').select('title, unit_id').in('unit_id', unitIds).order('title')
    if (asmtErr) throw new Error(asmtErr.message)
    assessmentList.push(...(asmtRows ?? []))
  }

  // 5. Assemble in memory, preserving the sort orders returned by the queries
  const terms: OutlineTerm[] = termList.map((term) => {
    const units = unitList
      .filter((u) => u.term_id === term.id)
      .map((unit) => ({
        title: unit.title,
        assessments: assessmentList
          .filter((a) => a.unit_id === unit.id)
          .map((a) => ({ title: a.title })),
      }))
    return { label: term.label, units }
  })

  return { courseName: course.name, terms }
}
