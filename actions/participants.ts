'use server'

import { createClient } from '@/lib/supabase'
import { revalidatePath } from 'next/cache'
import { Participant } from '@/lib/mock-data'

export async function addParticipant(data: {
  sessionId: string
  name: string
  nearest_station: string
  nearest_station_line?: string
  note?: string
}): Promise<Participant> {
  const supabase = createClient()
  const { data: participant, error } = await supabase
    .from('participants')
    .insert({
      session_id: data.sessionId,
      name: data.name,
      nearest_station: data.nearest_station,
      nearest_station_line: data.nearest_station_line || null,
      note: data.note || null,
    })
    .select('*')
    .single()

  if (error || !participant) {
    throw new Error(error?.message ?? '参加者の追加に失敗しました')
  }

  revalidatePath(`/sessions/${data.sessionId}`)
  return participant as Participant
}

export async function removeParticipant(participantId: string, sessionId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('participants')
    .delete()
    .eq('id', participantId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath(`/sessions/${sessionId}`)
}
