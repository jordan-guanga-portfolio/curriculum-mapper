import { describe, it, expect } from 'vitest'
import { buildTftThroughlines, buildTftHabits } from './tft'

describe('buildTftThroughlines', () => {
  const fw = buildTftThroughlines()

  it('is a TfT disposition framework with no subject', () => {
    expect(fw.name).toBe('TfT Throughlines')
    expect(fw.source).toBe('tft')
    expect(fw.kind).toBe('disposition')
    expect(fw.subject).toBeNull()
  })

  it('has 11 flat throughlines in alphabetical order', () => {
    expect(fw.roots).toHaveLength(11)
    expect(fw.roots.every((r) => r.children === undefined)).toBe(true)
    expect(fw.roots.map((r) => r.label)).toEqual([
      'Beauty Creator', 'Community Builder', 'Creation Enjoyer', 'Earth Keeper',
      'God Worshipper', 'Idolatry Discerner', 'Image Reflector', 'Justice Seeker',
      'Order Discoverer', 'Servant Worker', 'Truth Seeker',
    ])
  })

  it('codes each throughline as TL.PascalCase', () => {
    expect(fw.roots[0].code).toBe('TL.BeautyCreator')
    expect(fw.roots.map((r) => r.code)).toContain('TL.OrderDiscoverer')
    expect(new Set(fw.roots.map((r) => r.code)).size).toBe(11)
  })
})

describe('buildTftHabits', () => {
  const fw = buildTftHabits()

  it('is a TfT disposition framework with no subject', () => {
    expect(fw.name).toBe('TfT Habits of Learning')
    expect(fw.source).toBe('tft')
    expect(fw.kind).toBe('disposition')
    expect(fw.subject).toBeNull()
  })

  it('has the 5 habits in alphabetical order', () => {
    expect(fw.roots.map((r) => r.label)).toEqual([
      'Courageous Designing', 'Curious Thinking', 'Gracious Communicating',
      'Joy-Filled Collaborating', 'Purposefully Reflecting',
    ])
    expect(fw.roots.map((r) => r.code)).toEqual([
      'HOL.CourageousDesigning', 'HOL.CuriousThinking', 'HOL.GraciousCommunicating',
      'HOL.JoyFilledCollaborating', 'HOL.PurposefullyReflecting',
    ])
  })
})
