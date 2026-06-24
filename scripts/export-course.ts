import { config } from 'dotenv'
config({ path: '.env.local' })

import { createServiceClient } from '../src/lib/db/client'
import { loadCourseOutline } from '../src/lib/export/load-outline'
import { renderOutline } from '../src/lib/export/outline'

async function main() {
  const args = process.argv.slice(2)
  const courseId = args.find((a) => !a.startsWith('--'))
  if (!courseId) {
    console.error('Usage: npm run export-course -- <courseId> [--markdown] [--assessments]')
    process.exit(1)
  }
  const format = args.includes('--markdown') ? 'markdown' : 'plain'
  const includeAssessments = args.includes('--assessments')

  const client = createServiceClient()
  const outline = await loadCourseOutline(client, courseId)
  console.log(renderOutline(outline, { format, includeAssessments }))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
