import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/Badge';

type Props = { params: Promise<{ id: string }> };

export default async function SessionDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = createClient();

  const { data: session } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', id)
    .single();

  if (!session) notFound();

  const [
    { count: participantCount },
    { count: candidateCount },
    { count: gymCount },
  ] = await Promise.all([
    supabase.from('participants').select('*', { count: 'exact', head: true }).eq('session_id', id),
    supabase.from('candidate_stations').select('*', { count: 'exact', head: true }).eq('session_id', id),
    supabase.from('session_gyms').select('*', { count: 'exact', head: true }).eq('session_id', id),
  ]);

  let confirmedGymName: string | null = null;
  if (session.confirmed_gym_id) {
    const { data: gym } = await supabase
      .from('gyms')
      .select('name')
      .eq('id', session.confirmed_gym_id)
      .single();
    confirmedGymName = gym?.name ?? null;
  }

  const date = session.scheduled_date
    ? new Date(session.scheduled_date).toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div>
      <PageHeader title={session.title} backHref="/" />

      <div className="space-y-4 px-4 py-5">
        {/* Session info */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <StatusBadge status={session.status} />
            {date && <span className="text-sm text-gray-500">{date}</span>}
          </div>
          {session.description && (
            <p className="mt-2 text-sm text-gray-600">{session.description}</p>
          )}
          {confirmedGymName && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2">
              <span className="text-emerald-600">✓</span>
              <p className="text-sm font-medium text-emerald-700">確定体育館：{confirmedGymName}</p>
            </div>
          )}
        </div>

        {/* Navigation cards */}
        <div className="grid grid-cols-1 gap-3">
          <Link href={`/sessions/${id}/participants`}>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow active:bg-gray-50">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-xl">
                  👥
                </span>
                <div>
                  <p className="font-semibold text-gray-900">参加者管理</p>
                  <p className="text-sm text-gray-500">
                    {(participantCount ?? 0) > 0 ? `${participantCount}名登録済み` : '参加者を追加'}
                  </p>
                </div>
              </div>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-5 w-5 text-gray-400"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          <Link href={`/sessions/${id}/candidates`}>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow active:bg-gray-50">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-xl">
                  🚉
                </span>
                <div>
                  <p className="font-semibold text-gray-900">候補駅・体育館比較</p>
                  <p className="text-sm text-gray-500">
                    {(candidateCount ?? 0) > 0 || (gymCount ?? 0) > 0
                      ? `候補駅${candidateCount ?? 0}件 / 体育館${gymCount ?? 0}件`
                      : '候補を追加'}
                  </p>
                </div>
              </div>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-5 w-5 text-gray-400"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          <Link href={`/gyms?sessionId=${id}`}>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow active:bg-gray-50">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-xl">
                  🏟️
                </span>
                <div>
                  <p className="font-semibold text-gray-900">体育館一覧から探す</p>
                  <p className="text-sm text-gray-500">登録済み体育館を検索・閲覧</p>
                </div>
              </div>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-5 w-5 text-gray-400"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          <Link href={`/sessions/${id}/result`}>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow active:bg-gray-50">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-xl">
                  📋
                </span>
                <div>
                  <p className="font-semibold text-gray-900">結果・まとめ</p>
                  <p className="text-sm text-gray-500">参加者・候補体育館・決定結果を確認</p>
                </div>
              </div>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-5 w-5 text-gray-400"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
