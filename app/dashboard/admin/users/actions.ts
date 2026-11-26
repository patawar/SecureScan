'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type UserRole = 'user' | 'admin'

function isUserRole(value: FormDataEntryValue | null): value is UserRole {
  return value === 'user' || value === 'admin'
}

export async function updateUserRole(formData: FormData) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (adminProfile?.role !== 'admin') {
    redirect('/dashboard')
  }

  const userId = formData.get('userId')
  const role = formData.get('role')

  if (typeof userId !== 'string' || !isUserRole(role)) {
    throw new Error('Invalid role update request.')
  }

  if (userId === user.id) {
    throw new Error('You cannot change your own admin role from this page.')
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/dashboard/admin')
  revalidatePath('/dashboard/admin/users')
}
