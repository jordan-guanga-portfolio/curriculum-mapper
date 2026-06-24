'use server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/db/client'
import { importAllCcss } from '@/lib/frameworks/import'

export async function importCcssAction() {
  await importAllCcss(createServiceClient())
  revalidatePath('/frameworks')
}
