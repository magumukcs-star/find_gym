import { createClient } from '@/lib/supabase'
import { CandidateStation, Gym, SessionGym } from '@/lib/mock-data'
import CandidatesClient from './CandidatesClient'

type SessionGymWithGym = SessionGym & { gym: Gym }

type Props = { params: Promise<{ id: string }> }

export default async function CandidatesPage({ params }: Props) {
  const { id } = await params
  const supabase = createClient()

  const [{ data: session }, { data: stations }, { data: sessionGyms }] = await Promise.all([
    supabase.from('sessions').select('confirmed_gym_id').eq('id', id).single(),
    supabase
      .from('candidate_stations')
      .select('*')
      .eq('session_id', id)
      .order('created_at'),
    supabase
      .from('session_gyms')
      .select('*, gym:gyms(*)')
      .eq('session_id', id)
      .order('created_at'),
  ])

  return (
    <CandidatesClient
      sessionId={id}
      initialStations={(stations ?? []) as CandidateStation[]}
      initialSessionGyms={(sessionGyms ?? []) as SessionGymWithGym[]}
      initialConfirmedGymId={session?.confirmed_gym_id ?? null}
    />
  )
}
