'use client'

import { useState } from 'react'
import { addGymToSession } from '@/actions/gyms'

interface Props {
  gymId: string
  sessionId: string
  alreadyAdded: boolean
}

export function AddToSessionButton({ gymId, sessionId, alreadyAdded }: Props) {
  const [showForm, setShowForm] = useState(false)
  const [memo, setMemo] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  if (alreadyAdded) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <span className="text-emerald-600">✓</span>
        <span className="text-sm font-medium text-emerald-700">この企画に追加済みです</span>
      </div>
    )
  }

  const handleAdd = async () => {
    setAdding(true)
    setError('')
    try {
      await addGymToSession({ gymId, sessionId, memo: memo.trim() || undefined })
    } catch {
      setError('追加に失敗しました。もう一度お試しください。')
      setAdding(false)
    }
  }

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
      >
        + この企画へ追加
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-blue-700">この企画へ追加</h3>
      <div>
        <label className="block text-xs font-medium text-gray-600">メモ（任意）</label>
        <input
          type="text"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="空き確認済み、予約候補など"
          className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          onClick={() => setShowForm(false)}
          className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          キャンセル
        </button>
        <button
          onClick={handleAdd}
          disabled={adding}
          className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {adding ? '追加中...' : '追加する'}
        </button>
      </div>
    </div>
  )
}
