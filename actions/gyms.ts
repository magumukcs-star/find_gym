'use server'

import { createClient } from '@/lib/supabase'
import { Gym } from '@/lib/mock-data'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export type GymInput = {
  name: string
  nearest_station?: string
  walk_minutes?: number | null
  court_count?: number | null
  allows_individual: boolean
  allows_group: boolean
  website_url?: string
  notes?: string
}

export async function getGyms(): Promise<Gym[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('gyms')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as Gym[]
}

export async function getGym(id: string): Promise<Gym | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('gyms')
    .select('*')
    .eq('id', id)
    .single()
  if (error || !data) return null
  return data as Gym
}

export async function createGym(input: GymInput): Promise<string> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('gyms')
    .insert({
      name: input.name,
      nearest_station: input.nearest_station || null,
      walk_minutes: input.walk_minutes ?? null,
      court_count: input.court_count ?? null,
      allows_individual: input.allows_individual,
      allows_group: input.allows_group,
      website_url: input.website_url || null,
      notes: input.notes || null,
    })
    .select('id')
    .single()
  if (error || !data) throw new Error(error?.message ?? '体育館の作成に失敗しました')
  revalidatePath('/gyms')
  return data.id as string
}

export async function updateGym(id: string, input: GymInput): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('gyms')
    .update({
      name: input.name,
      nearest_station: input.nearest_station || null,
      walk_minutes: input.walk_minutes ?? null,
      court_count: input.court_count ?? null,
      allows_individual: input.allows_individual,
      allows_group: input.allows_group,
      website_url: input.website_url || null,
      notes: input.notes || null,
    })
    .eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/gyms')
  revalidatePath(`/gyms/${id}`)
}

export async function deleteGym(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('gyms')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/gyms')
}

export async function addGymToSession({
  gymId,
  sessionId,
  memo,
}: {
  gymId: string
  sessionId: string
  memo?: string
}) {
  const supabase = createClient()

  const { error } = await supabase.from('session_gyms').insert({
    session_id: sessionId,
    gym_id: gymId,
    memo: memo || null,
    availability_confirmed: false,
  })

  // 23505 = unique_violation (already linked — treat as success)
  if (error && error.code !== '23505') {
    throw new Error('追加に失敗しました')
  }

  revalidatePath(`/sessions/${sessionId}/candidates`)
  redirect(`/sessions/${sessionId}/candidates`)
}

export async function updateSessionGym(
  sessionGymId: string,
  sessionId: string,
  data: { availability_confirmed?: boolean; memo?: string | null },
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('session_gyms').update(data).eq('id', sessionGymId)
  if (error) throw new Error(error.message)
  revalidatePath(`/sessions/${sessionId}/candidates`)
  revalidatePath(`/sessions/${sessionId}/result`)
}

export async function removeGymFromSession(sessionGymId: string, sessionId: string) {
  const supabase = createClient()
  const { error } = await supabase.from('session_gyms').delete().eq('id', sessionGymId)
  if (error) throw new Error(error.message)
  revalidatePath(`/sessions/${sessionId}/candidates`)
}
