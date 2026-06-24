import { describe, it, expect } from 'vitest'
import { renderOutline } from './outline'
import type { CourseOutline } from './outline'

const sample: CourseOutline = {
  courseName: 'Algebra I',
  terms: [
    {
      label: 'Quarter 1',
      units: [
        { title: 'Expressions', assessments: [{ title: 'Expressions Test' }] },
        { title: 'Equations', assessments: [] },
      ],
    },
    {
      label: 'Quarter 2',
      units: [{ title: 'Functions', assessments: [{ title: 'Functions Quiz' }] }],
    },
  ],
}

describe('renderOutline', () => {
  it('renders plain text with 2-space indentation, no assessments', () => {
    const out = renderOutline(sample, { format: 'plain', includeAssessments: false })
    expect(out).toBe(
      'Algebra I\n' +
      '  Quarter 1\n' +
      '    Expressions\n' +
      '    Equations\n' +
      '  Quarter 2\n' +
      '    Functions',
    )
  })

  it('renders plain text with assessments included', () => {
    const out = renderOutline(sample, { format: 'plain', includeAssessments: true })
    expect(out).toBe(
      'Algebra I\n' +
      '  Quarter 1\n' +
      '    Expressions\n' +
      '      [Assessment] Expressions Test\n' +
      '    Equations\n' +
      '  Quarter 2\n' +
      '    Functions\n' +
      '      [Assessment] Functions Quiz',
    )
  })

  it('renders markdown headings and bullets with assessments', () => {
    const out = renderOutline(sample, { format: 'markdown', includeAssessments: true })
    expect(out).toBe(
      '# Algebra I\n' +
      '## Quarter 1\n' +
      '- Expressions\n' +
      '  - Assessment: Expressions Test\n' +
      '- Equations\n' +
      '## Quarter 2\n' +
      '- Functions\n' +
      '  - Assessment: Functions Quiz',
    )
  })

  it('renders an empty course as just its name', () => {
    expect(renderOutline({ courseName: 'Empty', terms: [] }, { format: 'plain', includeAssessments: false }))
      .toBe('Empty')
  })
})
