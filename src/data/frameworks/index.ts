// Relative, not `@/…`: this module is loaded by `tsx` from scripts/ as well as
// by Next, and only Next is guaranteed to resolve the path alias.
import type { FrameworkSpec } from '../../lib/frameworks/types'
import ccssMath from './ccss-math.json'
import ccssEla from './ccss-ela.json'
import ngss from './ngss.json'
import c3 from './c3.json'
import tftThroughlines from './tft-throughlines.json'
import tftHabits from './tft-habits.json'
import apCalculus from './ap-calculus.json'
import apStatistics from './ap-statistics.json'
import apBiology from './ap-biology.json'
import apComparativeGovernment from './ap-comparative-government.json'

// `as unknown as` is required: TypeScript widens imported JSON string fields to
// `string`, which is not directly assignable to the literal unions in
// FrameworkSpec. The shape is asserted at runtime by data.test.ts below.
export const ALL_FRAMEWORKS = [
  ccssMath, ccssEla, ngss, c3, tftThroughlines, tftHabits,
  apCalculus, apStatistics, apBiology, apComparativeGovernment,
] as unknown as FrameworkSpec[]
