import { describe, it, expect } from 'vitest'
import type { FrameworkSpec } from './types'
import { flattenNodes } from './flatten'

describe('FrameworkSpec', () => {
  it('accepts a non-CCSS source with a null subject', () => {
    const fw: FrameworkSpec = {
      name: 'TfT Throughlines',
      source: 'tft',
      kind: 'disposition',
      subject: null,
      roots: [{ code: 'TL.OrderDiscoverer', label: 'Order Discoverer' }],
    }
    expect(flattenNodes(fw.roots)).toHaveLength(1)
  })

  it('accepts NGSS with a Science subject and nested roots', () => {
    const fw: FrameworkSpec = {
      name: 'NGSS',
      source: 'ngss',
      kind: 'standard',
      subject: 'Science',
      roots: [{ code: 'HS', label: 'High School', children: [{ code: 'HS-PS1', label: 'PS1' }] }],
    }
    expect(flattenNodes(fw.roots)).toHaveLength(2)
  })
})
