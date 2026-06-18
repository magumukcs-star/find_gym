'use server'

import { createClient } from '@/lib/supabase'
import { CandidateStation } from '@/lib/mock-data'
import { revalidatePath } from 'next/cache'

export type CandidateStationInput = {
  station_name: string
  line_name?: string
  memo?: string
  avg_travel_minutes?: number | null
  max_travel_minutes?: number | null
}

export async function addCandidateStation(
  sessionId: string,
  input: CandidateStationInput,
): Promise<CandidateStation> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('candidate_stations')
    .insert({
      session_id: sessionId,
      station_name: input.station_name,
      line_name: input.line_name || null,
      memo: input.memo || null,
      is_selected: false,
      avg_travel_minutes: input.avg_travel_minutes ?? null,
      max_travel_minutes: input.max_travel_minutes ?? null,
    })
    .select('*')
    .single()
  if (error || !data) throw new Error(error?.message ?? '候補駅の追加に失敗しました')
  revalidatePath(`/sessions/${sessionId}/candidates`)
  return data as CandidateStation
}

export async function removeCandidateStation(id: string, sessionId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('candidate_stations').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath(`/sessions/${sessionId}/candidates`)
}
