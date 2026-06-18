'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CandidateStation, Gym, SessionGym } from '@/lib/mock-data'
import { PageHeader } from '@/components/ui/PageHeader'
import { CandidateStationCard } from '@/components/candidates/CandidateStationCard'
import { GymCard } from '@/components/gyms/GymCard'
import { removeGymFromSession, updateSessionGym } from '@/actions/gyms'
import { addCandidateStation, removeCandidateStation } from '@/actions/candidates'
import { confirmSessionGym } from '@/actions/sessions'

type SessionGymWithGym = SessionGym & { gym: Gym }
type Tab = 'stations' | 'gyms'

interface Props {
  sessionId: string
  initialStations: CandidateStation[]
  initialSessionGyms: SessionGymWithGym[]
  initialConfirmedGymId: string | null
}

export default function CandidatesClient({
  sessionId,
  initialStations,
  initialSessionGyms,
  initialConfirmedGymId,
}: Props) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('stations')
  const [stations, setStations] = useState<CandidateStation[]>(initialStations)
  const [sessionGyms, setSessionGyms] = useState<SessionGymWithGym[]>(initialSessionGyms)
  const [confirmedGymId, setConfirmedGymId] = useState<string | null>(initialConfirmedGymId)
  const [showForm, setShowForm] = useState(false)
  const [stationName, setStationName] = useState('')
  const [lineName, setLineName] = useState('')
  const [memo, setMemo] = useState('')
  const [avgMin, setAvgMin] = useState('')
  const [maxMin, setMaxMin] = useState('')
  const [stationPending, setStationPending] = useState(false)
  const [editingMemoId, setEditingMemoId] = useState<string | null>(null)
  const [editingMemoValue, setEditingMemoValue] = useState('')

  const sorted = [...stations].sort(
    (a, b) => (a.avg_travel_minutes ?? 999) - (b.avg_travel_minutes ?? 999),
  )

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stationName.trim() || stationPending) return
    setStationPending(true)
    try {
      const saved = await addCandidateStation(sessionId, {
        station_name: stationName.trim(),
        line_name: lineName.trim() || undefined,
        memo: memo.trim() || undefined,
        avg_travel_minutes: avgMin ? parseInt(avgMin) : undefined,
        max_travel_minutes: maxMin ? parseInt(maxMin) : undefined,
      })
      setStations((prev) => [...prev, saved])
      setStationName('')
      setLineName('')
      setMemo('')
      setAvgMin('')
      setMaxMin('')
      setShowForm(false)
    } catch {
      router.refresh()
    } finally {
      setStationPending(false)
    }
  }

  const handleRemoveStation = async (stationId: string) => {
    setStations((prev) => prev.filter((s) => s.id !== stationId))
    try {
      await removeCandidateStation(stationId, sessionId)
    } catch {
      router.refresh()
    }
  }

  const handleRemoveGym = async (sessionGymId: string) => {
    setSessionGyms((prev) => prev.filter((sg) => sg.id !== sessionGymId))
    try {
      await removeGymFromSession(sessionGymId, sessionId)
      router.refresh()
    } catch {
      router.refresh()
    }
  }

  const handleToggleAvailability = async (sessionGymId: string) => {
    const sg = sessionGyms.find((g) => g.id === sessionGymId)
    if (!sg) return
    const newValue = !sg.availability_confirmed
    setSessionGyms((prev) =>
      prev.map((g) => (g.id === sessionGymId ? { ...g, availability_confirmed: newValue } : g)),
    )
    try {
      await updateSessionGym(sessionGymId, sessionId, { availability_confirmed: newValue })
    } catch {
      router.refresh()
    }
  }

  const handleStartEditMemo = (sessionGymId: string) => {
    const sg = sessionGyms.find((g) => g.id === sessionGymId)
    setEditingMemoId(sessionGymId)
    setEditingMemoValue(sg?.memo ?? '')
  }

  const handleSaveMemo = async (e: React.FormEvent, sessionGymId: string) => {
    e.preventDefault()
    const memoValue = editingMemoValue.trim()
    setSessionGyms((prev) =>
      prev.map((g) => (g.id === sessionGymId ? { ...g, memo: memoValue || undefined } : g)),
    )
    setEditingMemoId(null)
    try {
      await updateSessionGym(sessionGymId, sessionId, { memo: memoValue || null })
    } catch {
      router.refresh()
    }
  }

  const handleConfirmGym = async (gymId: string) => {
    try {
      await confirmSessionGym(sessionId, gymId)
      setConfirmedGymId(gymId)
    } catch {
      router.refresh()
    }
  }

  return (
    <div>
      <PageHeader title="候補駅・体育館比較" backHref={`/sessions/${sessionId}`} />

      <div className="flex border-b border-gray-200 bg-white">
        {(['stations', 'gyms'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              tab === t
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'stations' ? `候補駅 (${stations.length})` : `体育館候補 (${sessionGyms.length})`}
          </button>
        ))}
      </div>

      <div className="space-y-4 px-4 py-5">
        {tab === 'stations' && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">平均移動時間が短い順</p>
              <button
                onClick={() => setShowForm((v) => !v)}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                {showForm ? 'キャンセル' : '+ 候補駅を追加'}
              </button>
            </div>

            {showForm && (
              <form
                onSubmit={handleAddStation}
                className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3"
              >
                <h3 className="text-sm font-semibold text-blue-700">候補駅を追加</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600">
                      駅名 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={stationName}
                      onChange={(e) => setStationName(e.target.value)}
                      placeholder="新宿"
                      required
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600">路線（任意）</label>
                    <input
                      type="text"
                      value={lineName}
                      onChange={(e) => setLineName(e.target.value)}
                      placeholder="山手線"
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600">平均移動時間（分）</label>
                    <input
                      type="number"
                      value={avgMin}
                      onChange={(e) => setAvgMin(e.target.value)}
                      placeholder="20"
                      min={1}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600">最大移動時間（分）</label>
                    <input
                      type="number"
                      value={maxMin}
                      onChange={(e) => setMaxMin(e.target.value)}
                      placeholder="35"
                      min={1}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600">メモ（任意）</label>
                  <input
                    type="text"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="選定理由など"
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={stationPending}
                  className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {stationPending ? '保存中...' : '追加する'}
                </button>
              </form>
            )}

            {sorted.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center">
                <p className="text-gray-400">候補駅がありません</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sorted.map((station, index) => (
                  <div key={station.id} className="relative">
                    <CandidateStationCard station={station} rank={index + 1} />
                    <button
                      onClick={() => handleRemoveStation(station.id)}
                      className="absolute right-3 top-3 rounded-lg p-1 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'gyms' && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">このセッションの体育館候補</p>
              <Link
                href={`/gyms?sessionId=${sessionId}`}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                + 体育館を追加
              </Link>
            </div>

            {sessionGyms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center">
                <p className="text-gray-400">体育館候補がありません</p>
                <Link
                  href={`/gyms?sessionId=${sessionId}`}
                  className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
                >
                  体育館一覧から追加する
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {sessionGyms.map((sg) => {
                  const isConfirmed = confirmedGymId === sg.gym.id
                  const isEditingMemo = editingMemoId === sg.id
                  return (
                    <div
                      key={sg.id}
                      className={`rounded-xl border shadow-sm overflow-hidden ${
                        isConfirmed ? 'border-emerald-300' : 'border-gray-200'
                      }`}
                    >
                      <GymCard
                        gym={sg.gym}
                        sessionMemo={sg.memo ?? undefined}
                        availabilityConfirmed={sg.availability_confirmed}
                        href={`/gyms/${sg.gym.id}?sessionId=${sessionId}`}
                      />

                      {/* Action bar */}
                      <div className="border-t border-gray-100 bg-gray-50 px-3 py-2 flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleToggleAvailability(sg.id)}
                          className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                            sg.availability_confirmed
                              ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                          }`}
                        >
                          {sg.availability_confirmed ? '✓ 空き確認済' : '空き未確認'}
                        </button>
                        <button
                          onClick={() => {
                            if (isEditingMemo) {
                              setEditingMemoId(null)
                            } else {
                              handleStartEditMemo(sg.id)
                            }
                          }}
                          className="text-xs px-2 py-1 text-gray-400 hover:text-gray-600 underline"
                        >
                          {isEditingMemo ? 'キャンセル' : 'メモ編集'}
                        </button>
                        <div className="ml-auto flex items-center gap-2">
                          {isConfirmed ? (
                            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                              ✓ 決定済
                            </span>
                          ) : (
                            <button
                              onClick={() => handleConfirmGym(sg.gym.id)}
                              className="text-xs px-3 py-1.5 bg-emerald-600 text-white rounded-full font-medium hover:bg-emerald-700 transition-colors"
                            >
                              この体育館に決定
                            </button>
                          )}
                          <button
                            onClick={() => handleRemoveGym(sg.id)}
                            className="rounded-lg p-1 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* Inline memo edit */}
                      {isEditingMemo && (
                        <form
                          onSubmit={(e) => handleSaveMemo(e, sg.id)}
                          className="border-t border-gray-100 bg-white px-4 py-3"
                        >
                          <input
                            type="text"
                            value={editingMemoValue}
                            onChange={(e) => setEditingMemoValue(e.target.value)}
                            placeholder="メモを入力（空にすると削除）"
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                          />
                          <div className="mt-2 flex gap-2">
                            <button
                              type="submit"
                              className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                            >
                              保存
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMemoId(null)}
                              className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-700"
                            >
                              キャンセル
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
