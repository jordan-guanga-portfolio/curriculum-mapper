import type { FrameworkElement } from '../domain/types'

export function leafElements(elements: FrameworkElement[]): FrameworkElement[] {
  const parentIds = new Set<string>()
  for (const e of elements) {
    if (e.parentId) parentIds.add(e.parentId)
  }
  return elements.filter((e) => !parentIds.has(e.id))
}
