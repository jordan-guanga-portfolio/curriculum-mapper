import type { FrameworkNode, FrameworkSpec } from '../types'

// Extracted from the 22 CSIS scope & sequence documents (spec §6.3). Alphabetical
// so the ordering is stable across document revisions; §6.3's frequency ordering
// is a finding about usage, not a property of the framework.
//
// `Truth Seeker` is the standard TfT ten plus one. It is either a CSIS addition
// or from a different TfT edition — pending confirmation (spec §2.3). It is
// included because 33 documents use it.
const THROUGHLINES = [
  'Beauty Creator',
  'Community Builder',
  'Creation Enjoyer',
  'Earth Keeper',
  'God Worshipper',
  'Idolatry Discerner',
  'Image Reflector',
  'Justice Seeker',
  'Order Discoverer',
  'Servant Worker',
  'Truth Seeker',
]

const HABITS = [
  'Courageous Designing',
  'Curious Thinking',
  'Gracious Communicating',
  'Joy-Filled Collaborating',
  'Purposefully Reflecting',
]

function pascal(label: string): string {
  return label.replace(/[^A-Za-z0-9]/g, '')
}

function nodes(prefix: string, labels: string[]): FrameworkNode[] {
  return labels.map((label) => ({ code: `${prefix}.${pascal(label)}`, label }))
}

export function buildTftThroughlines(): FrameworkSpec {
  return {
    name: 'TfT Throughlines',
    source: 'tft',
    kind: 'disposition',
    subject: null,
    roots: nodes('TL', THROUGHLINES),
  }
}

export function buildTftHabits(): FrameworkSpec {
  return {
    name: 'TfT Habits of Learning',
    source: 'tft',
    kind: 'disposition',
    subject: null,
    roots: nodes('HOL', HABITS),
  }
}
