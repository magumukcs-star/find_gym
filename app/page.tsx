import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { Session } from '@/lib/mock-data';
import { SessionCard } from '@/components/sessions/SessionCard';

export default async function HomePage() {
  const supabase = createClient();
  const { data } = await supabase
    .from('sessions')
    .select('*')
    .order('created_at', { ascending: false });

  const sessions = (data ?? []) as Session[];
  const active = sessions.filter((s) => s.status === 'active' || s.status === 'draft');
  const archived = sessions.filter((s) => s.status === 'confirmed' || s.status === 'archived');

  return (
    <div>
      <div className="bg-blue-600 px-4 pb-6 pt-10 text-white">
        <h1 className="text-xl font-bold">🏸 バドミントン集合場所探し</h1>
        <p className="mt-1 text-sm text-blue-100">みんなが集まりやすい体育館を見つけよう</p>
      </div>

      <div className="space-y-6 px-4 py-5">
        <Link href="/sessions/new">
          <div className="flex items-center justify-between rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 px-4 py-4 transition-colors hover:bg-blue-100 active:bg-blue-100">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-lg text-white">
                +
              </span>
              <div>
                <p className="font-semibold text-blue-700">新しい企画を作成</p>
                <p className="text-xs text-blue-500">参加者と候補駅を登録して体育館を探す</p>
              </div>
            </div>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="h-5 w-5 text-blue-400"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </Link>

        {active.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              進行中の企画
            </h2>
            <div className="space-y-3">
              {active.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {archived.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              過去の企画
            </h2>
            <div className="space-y-3">
              {archived.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {sessions.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center">
            <p className="text-gray-400">企画がありません</p>
            <p className="mt-1 text-sm text-gray-400">「新しい企画を作成」から始めましょう</p>
          </div>
        )}
      </div>
    </div>
  );
}
