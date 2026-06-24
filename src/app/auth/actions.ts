'use server'
import { redirect } from 'next/navigation'
import { createAuthServerClient } from '@/lib/auth/server'

export async function signOutAction() {
  const supabase = await createAuthServerClient()
  await supabase.auth.signOut()
  redirect('/login')
}
