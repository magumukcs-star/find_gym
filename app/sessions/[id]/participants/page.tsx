import { createClient } from '@/lib/supabase';
import { Participant } from '@/lib/mock-data';
import ParticipantsClient from './ParticipantsClient';

type Props = { params: Promise<{ id: string }> };

export default async function ParticipantsPage({ params }: Props) {
  const { id } = await params;
  const supabase = createClient();

  const { data } = await supabase
    .from('participants')
    .select('*')
    .eq('session_id', id)
    .order('created_at');

  return (
    <ParticipantsClient
      sessionId={id}
      initialParticipants={(data ?? []) as Participant[]}
    />
  );
}
