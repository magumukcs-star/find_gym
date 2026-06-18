'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { deleteGym } from '@/actions/gyms'

export function GymDeleteButton({ gymId, gymName }: { gymId: string; gymName: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    if (!confirm(`「${gymName}」を削除しますか？この操作は取り消せません。`)) return
    setLoading(true)
    try {
      await deleteGym(gymId)
      router.push('/gyms')
    } catch {
      alert('削除に失敗しました。もう一度お試しください。')
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="w-full rounded-xl border border-red-300 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
    >
      {loading ? '削除中...' : '体育館を削除'}
    </button>
  )
}
