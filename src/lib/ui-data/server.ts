import 'server-only'
import { createServiceClient } from '../db/client'
import { loadCourseReportInputs } from '../db/queries'
import { coverage, assessmentAlignment, leafElements } from '../reports'
import { loadCourseOutline } from '../export/load-outline'
import { renderOutline } from '../export/outline'

export interface FrameworkSummary {
  id: string
  name: string
  source: string
  subject: string | null
  elementCount: number
}

export async function listFrameworkSummaries(): Promise<FrameworkSummary[]> {
  const client = createServiceClient()
  const { data: fws, error } = await client.from('framework').select('id, name, source, subject').order('name')
  if (error) throw new Error(error.message)
  const summaries: FrameworkSummary[] = []
  for (const f of fws ?? []) {
    const { count, error: cErr } = await client
      .from('framework_element').select('*', { count: 'exact', head: true }).eq('framework_id', f.id)
    if (cErr) throw new Error(cErr.message)
    summaries.push({ id: f.id, name: f.name, source: f.source, subject: f.subject, elementCount: count ?? 0 })
  }
  return summaries
}

export interface CourseCoverage {
  courseId: string
  courseName: string
  subjectName: string
  year: string
  taught: number
  untaught: number
  assessed: number
  unassessed: number
}

async function computeCourseCoverage(
  client: ReturnType<typeof createServiceClient>,
  course: { id: string; name: string; year: string; subjectName: string },
): Promise<CourseCoverage> {
  const inputs = await loadCourseReportInputs(client, course.id)
  const leaves = leafElements(inputs.elements)
  const cov = coverage(leaves, inputs.alignments)
  const aa = assessmentAlignment({
    elements: leaves,
    alignments: inputs.alignments,
    assessments: inputs.assessments,
    assessmentTypes: inputs.assessmentTypes,
    assessmentMaps: inputs.assessmentMaps,
    rule: { requiresSummative: true },
  })
  return {
    courseId: course.id,
    courseName: course.name,
    subjectName: course.subjectName,
    year: course.year,
    taught: cov.taught.length,
    untaught: cov.untaught.length,
    assessed: aa.assessed.length,
    unassessed: aa.taughtButUnassessed.length,
  }
}

export async function loadCoverageMatrix(): Promise<CourseCoverage[]> {
  const client = createServiceClient()
  const { data: courses, error } = await client
    .from('course').select('id, name, year, subject(name)').order('year')
  if (error) throw new Error(error.message)
  const rows: CourseCoverage[] = []
  for (const c of courses ?? []) {
    const subjectName = (c.subject as unknown as { name: string } | null)?.name ?? ''
    rows.push(await computeCourseCoverage(client, { id: c.id, name: c.name, year: c.year, subjectName }))
  }
  return rows
}

export async function loadCourseDetail(courseId: string): Promise<{
  coverage: CourseCoverage
  outlinePlain: string
  outlineMarkdown: string
  untaughtCodes: string[]
  unassessedCodes: string[]
}> {
  const client = createServiceClient()
  const { data: c, error } = await client
    .from('course').select('id, name, year, subject(name)').eq('id', courseId).maybeSingle()
  if (error) throw new Error(error.message)
  if (!c) throw new Error(`Course not found: ${courseId}`)
  const subjectName = (c.subject as unknown as { name: string } | null)?.name ?? ''

  const inputs = await loadCourseReportInputs(client, courseId)
  const leaves = leafElements(inputs.elements)
  const cov = coverage(leaves, inputs.alignments)
  const aa = assessmentAlignment({
    elements: leaves, alignments: inputs.alignments, assessments: inputs.assessments,
    assessmentTypes: inputs.assessmentTypes, assessmentMaps: inputs.assessmentMaps,
    rule: { requiresSummative: true },
  })
  const outline = await loadCourseOutline(client, courseId)
  return {
    coverage: {
      courseId: c.id, courseName: c.name, subjectName, year: c.year,
      taught: cov.taught.length, untaught: cov.untaught.length,
      assessed: aa.assessed.length, unassessed: aa.taughtButUnassessed.length,
    },
    outlinePlain: renderOutline(outline, { format: 'plain', includeAssessments: true }),
    outlineMarkdown: renderOutline(outline, { format: 'markdown', includeAssessments: true }),
    untaughtCodes: cov.untaught.map((e) => e.code),
    unassessedCodes: aa.taughtButUnassessed.map((e) => e.code),
  }
}
