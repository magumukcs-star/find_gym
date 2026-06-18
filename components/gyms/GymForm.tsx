'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Gym } from '@/lib/mock-data'
import { createGym, updateGym, GymInput } from '@/actions/gyms'

interface GymFormProps {
  gym?: Gym
}

export function GymForm({ gym }: GymFormProps) {
  const router = useRouter()
  const isEdit = !!gym

  const [name, setName] = useState(gym?.name ?? '')
  const [nearestStation, setNearestStation] = useState(gym?.nearest_station ?? '')
  const [walkMinutes, setWalkMinutes] = useState(gym?.walk_minutes?.toString() ?? '')
  const [courtCount, setCourtCount] = useState(gym?.court_count?.toString() ?? '')
  const [allowsIndividual, setAllowsIndividual] = useState(gym?.allows_individual ?? true)
  const [allowsGroup, setAllowsGroup] = useState(gym?.allows_group ?? true)
  const [websiteUrl, setWebsiteUrl] = useState(gym?.website_url ?? '')
  const [notes, setNotes] = useState(gym?.notes ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')

    const input: GymInput = {
      name: name.trim(),
      nearest_station: nearestStation.trim() || undefined,
      walk_minutes: walkMinutes ? parseInt(walkMinutes, 10) : null,
      court_count: courtCount ? parseInt(courtCount, 10) : null,
      allows_individual: allowsIndividual,
      allows_group: allowsGroup,
      website_url: websiteUrl.trim() || undefined,
      notes: notes.trim() || undefined,
    }

    try {
      if (isEdit && gym) {
        await updateGym(gym.id, input)
        router.push(`/gyms/${gym.id}`)
      } else {
        const gymId = await createGym(input)
        router.push(`/gyms/${gymId}`)
      }
    } catch {
      setError('保存に失敗しました。もう一度お試しください。')
      setLoading(false)
    }
  }

  const inputClass =
    'mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200'
  const labelClass = 'block text-sm font-medium text-gray-700'

  return (
    <form onSubmit={handleSubmit} className="space-y-5 px-4 py-5">
      <div>
        <label className={labelClass} htmlFor="name">
          体育館名 <span className="text-red-500">*</span>
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例：渋谷区スポーツセンター"
          required
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} htmlFor="station">
            最寄駅
          </label>
          <input
            id="station"
            type="text"
            value={nearestStation}
            onChange={(e) => setNearestStation(e.target.value)}
            placeholder="例：渋谷"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="walk">
            徒歩（分）
          </label>
          <input
            id="walk"
            type="number"
            min={0}
            value={walkMinutes}
            onChange={(e) => setWalkMinutes(e.target.value)}
            placeholder="例：5"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="courts">
          コート数
        </label>
        <input
          id="courts"
          type="number"
          min={1}
          value={courtCount}
          onChange={(e) => setCourtCount(e.target.value)}
          placeholder="例：4"
          className={inputClass}
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
        <p className={labelClass}>利用種別</p>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={allowsIndividual}
            onChange={(e) => setAllowsIndividual(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">個人利用可</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={allowsGroup}
            onChange={(e) => setAllowsGroup(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">団体予約可</span>
        </label>
      </div>

      <div>
        <label className={labelClass} htmlFor="url">
          予約サイトURL
        </label>
        <input
          id="url"
          type="url"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          placeholder="https://..."
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="notes">
          メモ
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="予約方法・注意事項など..."
          className="mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      <button
        type="submit"
        disabled={!name.trim() || loading}
        className="w-full rounded-xl bg-blue-600 py-3.5 text-center font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50"
      >
        {loading ? '保存中...' : isEdit ? '変更を保存' : '体育館を登録'}
      </button>
    </form>
  )
}
