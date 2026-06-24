import type { SupabaseClient } from '@supabase/supabase-js'
import type { CourseOutline, OutlineTerm } from './outline'

export async function loadCourseOutline(
  client: SupabaseClient,
  courseId: string,
): Promise<CourseOutline> {
  const { data: course, error: courseErr } = await client
    .from('course').select('name').eq('id', courseId).maybeSingle()
  if (courseErr) throw new Error(courseErr.message)
  if (!course) throw new Error(`Course not found: ${courseId}`)

  const { data: termRows, error: termErr } = await client
    .from('term').select('id, label, sort').eq('course_id', courseId).order('sort')
  if (termErr) throw new Error(termErr.message)

  const terms: OutlineTerm[] = []
  for (const term of termRows ?? []) {
    const { data: unitRows, error: unitErr } = await client
      .from('unit').select('id, title, sort').eq('term_id', term.id).order('sort')
    if (unitErr) throw new Error(unitErr.message)

    const units = []
    for (const unit of unitRows ?? []) {
      const { data: asmtRows, error: asmtErr } = await client
        .from('assessment').select('title').eq('unit_id', unit.id).order('title')
      if (asmtErr) throw new Error(asmtErr.message)
      units.push({ title: unit.title, assessments: (asmtRows ?? []).map((a) => ({ title: a.title })) })
    }
    terms.push({ label: term.label, units })
  }

  return { courseName: course.name, terms }
}
