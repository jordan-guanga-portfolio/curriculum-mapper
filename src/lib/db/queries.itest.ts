import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient } from './client'
import { loadCourseReportInputs } from './queries'

describe('loadCourseReportInputs (integration)', () => {
  const client = createServiceClient()
  let courseId: string

  beforeAll(async () => {
    // Build a tiny isolated course graph for this test.
    const { data: subj } = await client.from('subject').insert({ name: 'ITest Subject' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'ITest Course', year: '2026' }).select('id').single()
    courseId = course!.id
    const { data: term } = await client.from('term')
      .insert({ course_id: courseId, label: 'Q1', kind: 'quarter', sort: 1 }).select('id').single()
    const { data: unit } = await client.from('unit')
      .insert({ term_id: term!.id, title: 'Unit 1', sort: 1 }).select('id').single()
    const { data: fw } = await client.from('framework')
      .insert({ name: 'ITest CCSS', kind: 'standard', source: 'ccss' }).select('id').single()
    const { data: el } = await client.from('framework_element')
      .insert({ framework_id: fw!.id, parent_id: null, code: 'X.1', label: 'Skill X', kind: 'standard', sort: 1 })
      .select('id').single()
    await client.from('alignment').insert({ element_id: el!.id, unit_id: unit!.id })
    const { data: type } = await client.from('assessment_type')
      .insert({ label: 'ITest Test', is_summative: true }).select('id').single()
    const { data: asmt } = await client.from('assessment')
      .insert({ unit_id: unit!.id, title: 'Final', type_id: type!.id }).select('id').single()
    await client.from('assessment_map').insert({ assessment_id: asmt!.id, element_id: el!.id })
  })

  it('loads the course graph into report-input shape', async () => {
    const inputs = await loadCourseReportInputs(client, courseId)
    // alignments/assessments are scoped to this course's units
    expect(inputs.alignments).toContainEqual({ elementId: expect.any(String), unitId: expect.any(String) })
    expect(inputs.assessments.length).toBeGreaterThanOrEqual(1)
    // the standard element we created is in the global elements list
    expect(inputs.elements.some(e => e.code === 'X.1' && e.kind === 'standard')).toBe(true)
    // a summative type exists
    expect(inputs.assessmentTypes.some(t => t.isSummative)).toBe(true)
    // assessment_map links the assessment to the element
    expect(inputs.assessmentMaps.length).toBeGreaterThanOrEqual(1)
  })

  it('returns empty alignment/assessment arrays for a course with no terms', async () => {
    const { data: subj } = await client.from('subject').insert({ name: 'Empty Subj' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'Empty Course', year: '2026' }).select('id').single()
    const inputs = await loadCourseReportInputs(client, course!.id)
    expect(inputs.alignments).toEqual([])
    expect(inputs.assessments).toEqual([])
  })
})
