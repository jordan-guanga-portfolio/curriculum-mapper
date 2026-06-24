import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient } from '../db/client'
import { loadCourseOutline } from './load-outline'
import { renderOutline } from './outline'

describe('loadCourseOutline (integration)', () => {
  const client = createServiceClient()
  let courseId: string

  beforeAll(async () => {
    const { data: subj } = await client.from('subject').insert({ name: 'Outline Subj' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'Outline Course', year: '2026' }).select('id').single()
    courseId = course!.id
    const { data: t1 } = await client.from('term')
      .insert({ course_id: courseId, label: 'Quarter 1', kind: 'quarter', sort: 1 }).select('id').single()
    const { data: t2 } = await client.from('term')
      .insert({ course_id: courseId, label: 'Quarter 2', kind: 'quarter', sort: 2 }).select('id').single()
    const { data: u1 } = await client.from('unit')
      .insert({ term_id: t1!.id, title: 'Unit A', sort: 1 }).select('id').single()
    await client.from('unit').insert({ term_id: t2!.id, title: 'Unit B', sort: 1 })
    const { data: type } = await client.from('assessment_type')
      .insert({ label: 'Outline Test', is_summative: true }).select('id').single()
    await client.from('assessment').insert({ unit_id: u1!.id, title: 'A Test', type_id: type!.id })
  })

  it('assembles a CourseOutline ordered by term/unit sort, renderable to text', async () => {
    const outline = await loadCourseOutline(client, courseId)
    expect(outline.courseName).toBe('Outline Course')
    expect(outline.terms.map((t) => t.label)).toEqual(['Quarter 1', 'Quarter 2'])
    expect(outline.terms[0].units[0].title).toBe('Unit A')
    expect(outline.terms[0].units[0].assessments.map((a) => a.title)).toEqual(['A Test'])

    const text = renderOutline(outline, { format: 'plain', includeAssessments: true })
    expect(text).toContain('Outline Course')
    expect(text).toContain('    Unit A')
    expect(text).toContain('      [Assessment] A Test')
  })

  it('throws for a missing course', async () => {
    await expect(loadCourseOutline(client, '00000000-0000-0000-0000-000000000000'))
      .rejects.toThrow('Course not found')
  })
})
