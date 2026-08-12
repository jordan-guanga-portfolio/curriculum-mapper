/**
 * Which subjects have a content standards framework adopted, and which do not.
 *
 * Spec §3.7. A subject on this list renders as "No framework" on any content
 * standards heat map — a category, not a gap, and explicitly not a finding about
 * the teachers. Collapsing it into "no evidence" would turn a scoping decision
 * into an accusation.
 *
 * This is the single source of truth for the decision. Do not restate the list
 * in a component, a query or a report; call `hasContentFramework()`.
 */

/** Subject names, as they appear in `data/course-inventory.json`. */
export const NO_FRAMEWORK_SUBJECTS: readonly string[] = [
  'Character & Leadership', // Bible, QT and Chapel are timetabled inside this
  'Life Skill',
  'Fine Art',
  'PE',
]

/**
 * Course-name fragments that carry the decision even when the subject column
 * says otherwise — e.g. "10 Bible" is timetabled under a maths teacher's load,
 * and Sports Club / Fencing sit outside the PE subject in some rows.
 */
const NO_FRAMEWORK_COURSE_PATTERNS: readonly RegExp[] = [
  /\bbible\b/i,
  /\bqt\b/i,
  /\bchapel\b/i,
  /\bcharacter\b/i,
  /\bvisual art\b/i,
  /\bfine art\b/i,
  /\bp\.?e\.?\b/i,
  /\bsports club\b/i,
  /\bfencing\b/i,
]

export interface CourseLike {
  subject: string
  course: string
}

/**
 * True when a content standards heat map should score this course at all.
 *
 * Music is deliberately absent from both lists: it sits in the same coverage
 * band as Fine Art and PE but was not named in the 2026-08-12 decision, so it
 * is undecided rather than excluded (spec §3.7).
 */
export function hasContentFramework(course: CourseLike): boolean {
  if (NO_FRAMEWORK_SUBJECTS.includes(course.subject)) return false
  return !NO_FRAMEWORK_COURSE_PATTERNS.some((re) => re.test(course.course))
}

/** Split a roster into the courses a standards heat map scores, and the rest. */
export function partitionByFramework<T extends CourseLike>(
  courses: readonly T[],
): { scored: T[]; noFramework: T[] } {
  const scored: T[] = []
  const noFramework: T[] = []
  for (const course of courses) {
    ;(hasContentFramework(course) ? scored : noFramework).push(course)
  }
  return { scored, noFramework }
}
