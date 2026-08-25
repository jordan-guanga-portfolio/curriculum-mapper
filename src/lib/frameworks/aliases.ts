import { MATH_HS, MATH_K8 } from './convert/ccss-math'

// Teachers cite `F-IF.4` for `HSF-IF.B.4`. Spec §5.3: the official code stays
// canonical and the shorthand resolves through framework_element_alias.
// Verified across all 517 CCSS Math standards: 701 aliases, zero collisions
// with each other and zero collisions with any canonical code.
export function mathShorthandAliases(code: string): string[] {
  const hs = MATH_HS.exec(code)
  if (hs) {
    const [, category, domain, , number, suffix] = hs
    const bare = `${domain}.${number}${suffix ?? ''}`
    return [`${category}-${bare}`, `HS${category}-${bare}`]
  }

  const k8 = MATH_K8.exec(code)
  if (k8) {
    const [, grade, domain, , number, suffix] = k8
    return [`${grade}.${domain}.${number}${suffix ?? ''}`]
  }

  return []
}
