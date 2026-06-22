import type { FrameworkElement, Alignment } from '../domain/types'

export interface FormationRow {
  element: FrameworkElement
  unitIds: string[]
}

export interface FormationResult {
  used: FormationRow[]
  unused: FrameworkElement[]
}

export function formation(
  elements: FrameworkElement[],
  alignments: Alignment[],
): FormationResult {
  const dispositions = elements.filter(e => e.kind === 'disposition')
  const used: FormationRow[] = []
  const unused: FrameworkElement[] = []
  for (const el of dispositions) {
    const unitIds = alignments.filter(a => a.elementId === el.id).map(a => a.unitId)
    if (unitIds.length > 0) used.push({ element: el, unitIds })
    else unused.push(el)
  }
  return { used, unused }
}
