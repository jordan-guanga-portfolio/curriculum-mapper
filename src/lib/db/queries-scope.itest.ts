import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient } from './client'
import { loadCourseReportInputs } from './queries'

describe('loadCourseReportInputs framework scoping (integration)', () => {
  const client = createServiceClient()
  let courseId: string
  let inFrameworkCode: string
  let outFrameworkCode: string

  beforeAll(async () => {
    const { data: subj } = await client.from('subject').insert({ name: 'Scope Subj' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'Scope Course', year: '2026' }).select('id').single()
    courseId = course!.id

    const { data: fwIn } = await client.from('framework')
      .insert({ name: 'Scope FW IN', kind: 'standard', source: 'custom' }).select('id').single()
    const { data: fwOut } = await client.from('framework')
      .insert({ name: 'Scope FW OUT', kind: 'standard', source: 'custom' }).select('id').single()
    inFrameworkCode = 'SCOPE-IN-' + fwIn!.id.slice(0, 8)
    outFrameworkCode = 'SCOPE-OUT-' + fwOut!.id.slice(0, 8)
    await client.from('framework_element').insert([
      { framework_id: fwIn!.id, parent_id: null, code: inFrameworkCode, label: 'in', sort: 1 },
      { framework_id: fwOut!.id, parent_id: null, code: outFrameworkCode, label: 'out', sort: 1 },
    ])
    // associate ONLY fwIn with the course
    await client.from('course_framework').insert({ course_id: courseId, framework_id: fwIn!.id })
  })

  it('returns only elements from the course-associated framework', async () => {
    const inputs = await loadCourseReportInputs(client, courseId)
    const codes = inputs.elements.map((e) => e.code)
    expect(codes).toContain(inFrameworkCode)
    expect(codes).not.toContain(outFrameworkCode)
  })
})
