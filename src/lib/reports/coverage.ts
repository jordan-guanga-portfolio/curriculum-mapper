import type { FrameworkElement, Alignment } from '../domain/types'

export interface CoverageResult {
  taught: FrameworkElement[]
  untaught: FrameworkElement[]
}

export function coverage(
  elements: FrameworkElement[],
  alignments: Alignment[],
): CoverageResult {
  const aligned = new Set(alignments.map(a => a.elementId))
  const standards = elements.filter(e => e.kind === 'standard')
  return {
    taught: standards.filter(e => aligned.has(e.id)),
    untaught: standards.filter(e => !aligned.has(e.id)),
  }
}
