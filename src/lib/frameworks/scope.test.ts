import { describe, it, expect } from 'vitest'
import { hasContentFramework, partitionByFramework, NO_FRAMEWORK_SUBJECTS } from './scope'

describe('hasContentFramework', () => {
  it('excludes the four subjects named in the 2026-08-12 decision', () => {
    expect(NO_FRAMEWORK_SUBJECTS).toEqual([
      'Character & Leadership', 'Life Skill', 'Fine Art', 'PE',
    ])
    for (const subject of NO_FRAMEWORK_SUBJECTS) {
      expect(hasContentFramework({ subject, course: 'anything' })).toBe(false)
    }
  })

  it('excludes Bible even when it is timetabled under another subject', () => {
    // 10 Bible sits inside a maths teacher's load in the real timetable.
    expect(hasContentFramework({ subject: 'Math', course: '10 Bible' })).toBe(false)
    expect(hasContentFramework({ subject: 'Math', course: '3L QT' })).toBe(false)
  })

  it('excludes PE-adjacent courses that are not filed under PE', () => {
    expect(hasContentFramework({ subject: 'PE', course: 'Fencing' })).toBe(false)
    expect(hasContentFramework({
      subject: 'PE', course: 'Sports Club (Soccer, Basketball, Dodge Ball/Volleyball, Badminton)',
    })).toBe(false)
  })

  it('still scores the academic subjects', () => {
    for (const [subject, course] of [
      ['Math', '11 AP Calculus'],
      ['Language Arts', '11 Dystopian Literature & Allegory (H)'],
      ['Science', '10 Chemistry with Lab'],
      ['Social Study', '10 US History'],
      ['Korean Identity', '9L Korean'],
      ['Second Language', '9 Spanish 1'],
    ] as const) {
      expect(`${course}:${hasContentFramework({ subject, course })}`).toBe(`${course}:true`)
    }
  })

  it('leaves Music undecided rather than excluded', () => {
    expect(hasContentFramework({ subject: 'Music', course: '5L Music' })).toBe(true)
    expect(NO_FRAMEWORK_SUBJECTS).not.toContain('Music')
  })

  it('does not exclude a course merely for containing the letters "pe"', () => {
    expect(hasContentFramework({ subject: 'Science', course: '11-12 AP Physics' })).toBe(true)
    expect(hasContentFramework({ subject: 'Language Arts', course: '12 Strategic Communication' })).toBe(true)
  })
})

describe('partitionByFramework', () => {
  it('splits a roster into scored and no-framework', () => {
    const roster = [
      { subject: 'Math', course: '6 Math' },
      { subject: 'PE', course: '1 P.E.' },
      { subject: 'Character & Leadership', course: '10 Bible' },
      { subject: 'Science', course: '6 Science' },
    ]
    const { scored, noFramework } = partitionByFramework(roster)
    expect(scored.map((c) => c.course)).toEqual(['6 Math', '6 Science'])
    expect(noFramework.map((c) => c.course)).toEqual(['1 P.E.', '10 Bible'])
  })
})
