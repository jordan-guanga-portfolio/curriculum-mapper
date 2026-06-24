export interface OutlineAssessment {
  title: string
}
export interface OutlineUnit {
  title: string
  assessments: OutlineAssessment[]
}
export interface OutlineTerm {
  label: string
  units: OutlineUnit[]
}
export interface CourseOutline {
  courseName: string
  terms: OutlineTerm[]
}
export interface RenderOptions {
  format: 'plain' | 'markdown'
  includeAssessments: boolean
}

function renderPlain(outline: CourseOutline, includeAssessments: boolean): string {
  const lines: string[] = [outline.courseName]
  for (const term of outline.terms) {
    lines.push('  ' + term.label)
    for (const unit of term.units) {
      lines.push('    ' + unit.title)
      if (includeAssessments) {
        for (const a of unit.assessments) {
          lines.push('      [Assessment] ' + a.title)
        }
      }
    }
  }
  return lines.join('\n')
}

function renderMarkdown(outline: CourseOutline, includeAssessments: boolean): string {
  const lines: string[] = ['# ' + outline.courseName]
  for (const term of outline.terms) {
    lines.push('## ' + term.label)
    for (const unit of term.units) {
      lines.push('- ' + unit.title)
      if (includeAssessments) {
        for (const a of unit.assessments) {
          lines.push('  - Assessment: ' + a.title)
        }
      }
    }
  }
  return lines.join('\n')
}

export function renderOutline(outline: CourseOutline, options: RenderOptions): string {
  return options.format === 'markdown'
    ? renderMarkdown(outline, options.includeAssessments)
    : renderPlain(outline, options.includeAssessments)
}
