import { config } from 'dotenv'
config({ path: '.env.local' })

import { createServiceClient } from '../src/lib/db/client'

const EMAIL = 'admin@example.com'
const PASSWORD = 'password123'

async function main() {
  const admin = createServiceClient()
  const { error } = await admin.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
  })
  if (error && !/already.+registered|already.+exists|duplicate/i.test(error.message)) {
    throw new Error(error.message)
  }
  console.log(`Dev user ready: ${EMAIL} / ${PASSWORD}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
