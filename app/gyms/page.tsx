import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { Gym } from '@/lib/mock-data'
import { PageHeader } from '@/components/ui/PageHeader'
import { GymsClient } from '@/components/gyms/GymsClient'

type Props = {
  searchParams: Promise<{ sessionId?: string }>
}

export default async function GymsPage({ searchParams }: Props) {
  const { sessionId } = await searchParams
  const supabase = createClient()
  const { data } = await supabase
    .from('gyms')
    .select('*')
    .order('created_at', { ascending: false })

  const gyms = (data ?? []) as Gym[]

  return (
    <div>
      <PageHeader
        title="体育館一覧"
        backHref={sessionId ? `/sessions/${sessionId}` : undefined}
        right={
          !sessionId ? (
            <Link
              href="/gyms/new"
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              + 追加
            </Link>
          ) : undefined
        }
      />
      <GymsClient initialGyms={gyms} sessionId={sessionId} />
    </div>
  )
}
