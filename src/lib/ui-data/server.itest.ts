import { describe, it, expect, beforeAll } from 'vitest'
import { loadCoverageMatrix, loadCourseDetail, listFrameworkSummaries } from './server'
import { createServiceClient } from '../db/client'
import { importAllFrameworks } from '../frameworks/import'

const ALGEBRA = '22222222-2222-2222-2222-222222222222'

describe('ui-data server (integration, seeded)', () => {
  beforeAll(async () => {
    // ensure the standards frameworks exist for the framework summary test
    await importAllFrameworks(createServiceClient())
  })

  it('lists framework summaries with element counts', async () => {
    const summaries = await listFrameworkSummaries()
    expect(summaries.length).toBeGreaterThanOrEqual(2)
    const math = summaries.find((s) => s.subject === 'Math')
    expect(math).toBeTruthy()
    expect(math!.elementCount).toBeGreaterThan(0)
  })

  it('computes the coverage matrix including the seeded Algebra course', async () => {
    const matrix = await loadCoverageMatrix()
    const algebra = matrix.find((r) => r.courseId === ALGEBRA)
    expect(algebra).toBeTruthy()
    expect(algebra!.courseName).toBe('Algebra I')
    // seeded: A-SSE.1 taught+assessed, A-SSE.2 untaught (both are leaves)
    expect(algebra!.taught).toBeGreaterThanOrEqual(1)
    expect(algebra!.untaught).toBeGreaterThanOrEqual(1)
  })

  it('loads course detail with outline + gap codes', async () => {
    const detail = await loadCourseDetail(ALGEBRA)
    expect(detail.outlinePlain).toContain('Algebra I')
    expect(detail.untaughtCodes).toContain('A-SSE.2')
    expect(detail.coverage.assessed).toBeGreaterThanOrEqual(1)
  })
})
