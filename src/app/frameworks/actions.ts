'use server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/db/client'
import { importAllFrameworks } from '@/lib/frameworks/import'

export async function importFrameworksAction() {
  await importAllFrameworks(createServiceClient())
  revalidatePath('/frameworks')
}
