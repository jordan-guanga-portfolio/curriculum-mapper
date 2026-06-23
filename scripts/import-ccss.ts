import { config } from 'dotenv'
config({ path: '.env.local' })

import { createServiceClient } from '../src/lib/db/client'
import { importAllCcss } from '../src/lib/frameworks/import'

async function main() {
  const client = createServiceClient()
  const res = await importAllCcss(client)
  console.log(`Imported ${res.frameworks} CCSS frameworks, ${res.elements} elements.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
