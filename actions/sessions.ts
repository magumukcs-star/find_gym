'use server'

import { createClient } from '@/lib/supabase'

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
