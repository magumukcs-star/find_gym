import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { Gym } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';

type Props = { params: Promise<{ id: string }> };

export default async function SessionResultPage({ params }: Props) {
  const { id } = await params;
  const supabase = createClient();

  const { data: session } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', id)
    .single();

  if (!session) notFound();

  const [
    { data: participants },
    { data: sessionGyms },
  ] = await Promise.all([
    supabase
      .from('participants')
      .select('*')
      .eq('session_id', id)
      .order('created_at'),
    supabase
      .from('session_gyms')
      .select('*, gym:gyms(*)')
      .eq('session_id', id)
      .order('created_at'),
  ]);

  const confirmedGym =
    session.confirmed_gym_id && sessionGyms
      ? (sessionGyms.find((sg: { gym_id: string }) => sg.gym_id === session.confirmed_gym_id) as { gym: Gym } | undefined)?.gym ?? null
      : null;

  // If confirmed_gym_id exists but not found in session_gyms, fetch directly
  let confirmedGymDirect: Gym | null = null;
  if (session.confirmed_gym_id && !confirmedGym) {
    const { data } = await supabase
      .from('gyms')
      .select('*')
      .eq('id', session.confirmed_gym_id)
      .single();
    confirmedGymDirect = data;
  }

  const resolvedConfirmedGym = confirmedGym ?? confirmedGymDirect;

  const date = session.scheduled_date
    ? new Date(session.scheduled_date).toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div className="pb-20">
      <PageHeader title="結果・まとめ" backHref={`/sessions/${id}`} />

      <div className="space-y-4 px-4 py-5">
        {/* Session title & date */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">{session.title}</h2>
          {date && <p className="mt-1 text-sm text-gray-500">{date}</p>}
        </div>

        {/* 決定体育館 */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-gray-500 uppercase tracking-wide">
            決定体育館
          </h3>
          {resolvedConfirmedGym ? (
            <Link href={`/gyms/${resolvedConfirmedGym.id}`}>
              <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-600 text-lg">✓</span>
                  <h4 className="font-semibold text-emerald-800">{resolvedConfirmedGym.name}</h4>
                </div>
                {resolvedConfirmedGym.address && (
                  <p className="mt-1 text-sm text-gray-600">{resolvedConfirmedGym.address}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                  {resolvedConfirmedGym.nearest_station && (
                    <span>
                      {resolvedConfirmedGym.nearest_station}駅
                      {resolvedConfirmedGym.walk_minutes != null &&
                        ` 徒歩${resolvedConfirmedGym.walk_minutes}分`}
                    </span>
                  )}
                  {resolvedConfirmedGym.court_count != null && (
                    <span>{resolvedConfirmedGym.court_count}コート</span>
                  )}
                  {resolvedConfirmedGym.hourly_rate != null && (
                    <span>¥{resolvedConfirmedGym.hourly_rate.toLocaleString()}/時間</span>
                  )}
                </div>
              </div>
            </Link>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white py-8 text-center">
              <p className="text-sm text-gray-400">まだ決定していません</p>
            </div>
          )}
        </section>

        {/* メモ */}
        {session.description && (
          <section>
            <h3 className="mb-2 text-sm font-semibold text-gray-500 uppercase tracking-wide">
              メモ
            </h3>
            <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{session.description}</p>
            </div>
          </section>
        )}

        {/* 参加者一覧 */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-gray-500 uppercase tracking-wide">
            参加者一覧 ({participants?.length ?? 0}名)
          </h3>
          {participants && participants.length > 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm divide-y divide-gray-100">
              {participants.map((p: { id: string; name: string; nearest_station?: string; nearest_station_line?: string; note?: string }) => (
                <div key={p.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="font-medium text-gray-900">{p.name}</p>
                    {p.nearest_station && (
                      <p className="text-sm text-gray-500">
                        {p.nearest_station}駅
                        {p.nearest_station_line && ` (${p.nearest_station_line})`}
                      </p>
                    )}
                  </div>
                  {p.note && (
                    <p className="text-xs text-gray-400 max-w-[120px] text-right">{p.note}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white py-8 text-center">
              <p className="text-sm text-gray-400">参加者がいません</p>
            </div>
          )}
        </section>

        {/* 候補体育館一覧 */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-gray-500 uppercase tracking-wide">
            候補体育館一覧 ({sessionGyms?.length ?? 0}件)
          </h3>
          {sessionGyms && sessionGyms.length > 0 ? (
            <div className="space-y-3">
              {sessionGyms.map((sg: { id: string; gym_id: string; availability_confirmed: boolean; memo?: string | null; gym: Gym | null }) => {
                const gym = sg.gym;
                if (!gym) return null;
                const isConfirmed = gym.id === session.confirmed_gym_id;
                return (
                  <Link key={sg.id} href={`/gyms/${gym.id}`}>
                    <div
                      className={`rounded-xl border p-4 shadow-sm hover:shadow-md transition-shadow ${
                        isConfirmed
                          ? 'border-emerald-300 bg-emerald-50'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-gray-900">{gym.name}</h4>
                        <div className="flex gap-1 shrink-0">
                          {isConfirmed && (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                              決定
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              sg.availability_confirmed
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            {sg.availability_confirmed ? '空き確認済' : '未確認'}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-gray-600">
                        {gym.nearest_station && (
                          <span>
                            {gym.nearest_station}駅
                            {gym.walk_minutes != null && ` 徒歩${gym.walk_minutes}分`}
                          </span>
                        )}
                        {gym.court_count != null && <span>{gym.court_count}コート</span>}
                        {gym.hourly_rate != null && (
                          <span>¥{gym.hourly_rate.toLocaleString()}/h</span>
                        )}
                      </div>
                      {sg.memo && (
                        <p className="mt-2 text-xs text-gray-500 bg-gray-50 rounded px-2 py-1">
                          {sg.memo}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white py-8 text-center">
              <p className="text-sm text-gray-400">候補体育館がありません</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
