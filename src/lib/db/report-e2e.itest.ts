import { describe, it, expect } from 'vitest'
import { createServiceClient } from './client'
import { loadCourseReportInputs } from './queries'
import { coverage, assessmentAlignment } from '../reports'

const ALGEBRA_I = '22222222-2222-2222-2222-222222222222'

describe('DB -> report engine (e2e, seeded Algebra I)', () => {
  const client = createServiceClient()

  it('reports A-SSE.2 untaught and A-SSE.1 taught+assessed', async () => {
    const inputs = await loadCourseReportInputs(client, ALGEBRA_I)

    const cov = coverage(inputs.elements, inputs.alignments)
    expect(cov.untaught.some(e => e.code === 'A-SSE.2')).toBe(true)
    expect(cov.taught.some(e => e.code === 'A-SSE.1')).toBe(true)

    const aa = assessmentAlignment({
      elements: inputs.elements,
      alignments: inputs.alignments,
      assessments: inputs.assessments,
      assessmentTypes: inputs.assessmentTypes,
      assessmentMaps: inputs.assessmentMaps,
      rule: { requiresSummative: true },
    })
    expect(aa.assessed.some(e => e.code === 'A-SSE.1')).toBe(true)
    expect(aa.taughtButUnassessed.some(e => e.code === 'A-SSE.1')).toBe(false)
  })
})
