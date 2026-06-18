'use server'

import { createClient } from '@/lib/supabase'
import { revalidatePath } from 'next/cache'

export async function createSession(data: {
  title: string
  description?: string
  scheduledDate?: string
}): Promise<string> {
  const supabase = createClient()
  const { data: session, error } = await supabase
    .from('sessions')
    .insert({
      title: data.title,
      description: data.description || null,
      scheduled_date: data.scheduledDate || null,
      status: 'active',
    })
    .select('id')
    .single()

  if (error || !session) {
    throw new Error(error?.message ?? 'セッションの作成に失敗しました')
  }

  return session.id as string
}

export async function confirmSessionGym(sessionId: string, gymId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('sessions')
    .update({ confirmed_gym_id: gymId })
    .eq('id', sessionId)
  if (error) throw new Error(error.message)
  revalidatePath(`/sessions/${sessionId}`)
  revalidatePath(`/sessions/${sessionId}/candidates`)
  revalidatePath(`/sessions/${sessionId}/result`)
}
