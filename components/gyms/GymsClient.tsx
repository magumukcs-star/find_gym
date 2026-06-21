'use client'

import { useState } from 'react'
import { Gym } from '@/lib/mock-data'
import { GymCard } from '@/components/gyms/GymCard'

type Filter = 'all' | 'individual' | 'group'

interface Props {
  initialGyms: Gym[]
  sessionId?: string
}

export function GymsClient({ initialGyms, sessionId }: Props) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const filtered = initialGyms.filter((g) => {
    const matchesSearch =
      !search ||
      g.name.includes(search) ||
      (g.nearest_station ?? '').includes(search)

    const matchesFilter =
      filter === 'all' ||
      (filter === 'individual' && g.allows_individual === true) ||
      (filter === 'group' && g.allows_group === true)

    return matchesSearch && matchesFilter
  })

  const gymHref = (gymId: string) =>
    sessionId ? `/gyms/${gymId}?sessionId=${sessionId}` : `/gyms/${gymId}`

  return (
    <>
      <div className="sticky top-[53px] z-30 border-b border-gray-200 bg-white px-4 py-3 space-y-2">
        {sessionId && (
          <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-sm text-blue-700">
            体育館を選んで企画へ追加できます
          </div>
        )}
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="体育館名・駅名で検索..."
            className="block w-full rounded-xl border border-gray-300 bg-gray-50 py-2.5 pl-9 pr-4 text-sm placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex gap-2">
          {(
            [
              ['all', 'すべて'],
              ['individual', '個人利用可'],
              ['group', '団体予約可'],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 px-4 py-5">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
            <p className="text-gray-400">条件に合う体育館が見つかりません</p>
            <button
              onClick={() => {
                setSearch('')
                setFilter('all')
              }}
              className="mt-3 text-sm font-medium text-blue-600 hover:underline"
            >
              フィルターをリセット
            </button>
          </div>
        ) : (
          filtered.map((gym) => <GymCard key={gym.id} gym={gym} href={gymHref(gym.id)} />)
        )}
      </div>
    </>
  )
}
