import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { Gym } from '@/lib/mock-data'
import { PageHeader } from '@/components/ui/PageHeader'
import { AvailabilityBadge } from '@/components/ui/Badge'
import { GymDeleteButton } from '@/components/gyms/GymDeleteButton'
import { AddToSessionButton } from './AddToSessionButton'

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ sessionId?: string }>
}

export default async function GymDetailPage({ params, searchParams }: Props) {
  const { id } = await params
  const { sessionId } = await searchParams
  const supabase = createClient()

  const { data } = await supabase.from('gyms').select('*').eq('id', id).single()
  if (!data) notFound()
  const gym = data as Gym

  let alreadyAdded = false
  if (sessionId) {
    const { data: existing } = await supabase
      .from('session_gyms')
      .select('id')
      .eq('session_id', sessionId)
      .eq('gym_id', id)
      .maybeSingle()
    alreadyAdded = !!existing
  }

  const isCandidate = gym.verification_status === 'candidate';
  const reserveUrl = gym.reservation_url ?? gym.website_url;

  const infoRows: { label: string; value: string | null | undefined }[] = [
    {
      label: '最寄り駅',
      value: gym.nearest_station
        ? `${gym.nearest_station}駅${gym.nearest_station_line ? `（${gym.nearest_station_line}）` : ''}`
        : null,
    },
    { label: '徒歩', value: gym.walk_minutes != null ? `${gym.walk_minutes}分` : null },
    {
      label: 'コート数',
      value:
        gym.courts_badminton != null
          ? `${gym.courts_badminton}面（バドミントン）`
          : gym.court_count != null
            ? `${gym.court_count}面`
            : null,
    },
    { label: '利用料金', value: gym.fee_note ?? null },
    { label: '営業時間', value: gym.hours_note ?? null },
    { label: '休館日', value: gym.closed_days_note ?? null },
    { label: '駐車場', value: gym.parking_note ?? null },
  ]

  const confidenceLabel: Record<string, string> = {
    high: '高（公式サイト確認済）',
    medium: '中（複数情報源）',
    low: '低（未確認情報あり）',
    '高': '高（公式サイト確認済）',
    '中': '中（複数情報源）',
    '低': '低（未確認情報あり）',
  }

  return (
    <div>
      <PageHeader
        title={gym.name}
        backHref={sessionId ? `/gyms?sessionId=${sessionId}` : '/gyms'}
        right={
          !sessionId ? (
            <Link
              href={`/gyms/${id}/edit`}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
            >
              編集
            </Link>
          ) : undefined
        }
      />

      <div className="space-y-4 px-4 py-5">
        {/* この企画へ追加 */}
        {sessionId && (
          <AddToSessionButton gymId={id} sessionId={sessionId} alreadyAdded={alreadyAdded} />
        )}

        {/* 候補データ警告バナー */}
        {isCandidate && (
          <div className="rounded-xl border border-yellow-300 bg-yellow-50 px-4 py-3">
            <p className="text-sm font-semibold text-yellow-800">AI調査候補データ（公式未確認）</p>
            <p className="mt-0.5 text-xs text-yellow-700">
              この情報はAI調査ベースです。予約前に必ず公式サイト・電話で詳細をご確認ください。
            </p>
            {gym.confidence && (
              <p className="mt-1 text-xs text-yellow-600">
                情報信頼度: {confidenceLabel[gym.confidence] ?? gym.confidence}
              </p>
            )}
          </div>
        )}

        {/* Availability */}
        <div className="flex gap-4 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            個人利用
            <AvailabilityBadge available={gym.allows_individual} />
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-700">
            団体予約
            <AvailabilityBadge available={gym.allows_group} />
          </div>
          {(gym.allows_individual === null || gym.allows_group === null) && (
            <span className="text-xs text-gray-400 self-center">? = 要確認</span>
          )}
        </div>

        {/* Info table */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          {infoRows
            .filter((r) => r.value)
            .map((row, i) => (
              <div
                key={row.label}
                className={`flex items-start gap-3 px-4 py-3 ${i !== 0 ? 'border-t border-gray-100' : ''}`}
              >
                <span className="w-28 shrink-0 text-sm font-medium text-gray-500">{row.label}</span>
                <span className="text-sm text-gray-900">{row.value}</span>
              </div>
            ))}
        </div>

        {/* Action buttons */}
        <div className="space-y-2">
          {reserveUrl && (
            <a
              href={reserveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-300 bg-white py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
              {gym.reservation_url ? '予約ページを開く' : '公式サイトを開く'}
            </a>
          )}
          {gym.source_url && gym.source_url !== reserveUrl && (
            <a
              href={gym.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              情報ソースを確認
            </a>
          )}
          {gym.nearest_station && (
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(gym.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Google マップで開く
            </a>
          )}
        </div>

        {/* Notes */}
        {gym.notes && (
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-2 text-sm font-semibold text-gray-700">メモ・補足</h3>
            <p className="whitespace-pre-wrap text-sm text-gray-600">{gym.notes}</p>
          </div>
        )}

        {/* Delete — hidden when in session-add mode */}
        {!sessionId && <GymDeleteButton gymId={id} gymName={gym.name} />}
      </div>
    </div>
  )
}
