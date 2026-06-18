import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Gym } from '@/lib/mock-data'
import { PageHeader } from '@/components/ui/PageHeader'
import { GymForm } from '@/components/gyms/GymForm'

type Props = { params: Promise<{ id: string }> }

export default async function GymEditPage({ params }: Props) {
  const { id } = await params
  const supabase = createClient()

  const { data } = await supabase.from('gyms').select('*').eq('id', id).single()
  if (!data) notFound()
  const gym = data as Gym

  return (
    <div>
      <PageHeader title="体育館を編集" backHref={`/gyms/${id}`} />
      <GymForm gym={gym} />
    </div>
  )
}
