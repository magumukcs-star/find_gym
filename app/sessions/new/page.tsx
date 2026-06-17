'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui/PageHeader';
import { createSession } from '@/actions/sessions';

export default function NewSessionPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    setError('');
    try {
      const sessionId = await createSession({
        title: title.trim(),
        description: description.trim() || undefined,
        scheduledDate: scheduledDate || undefined,
      });
      router.push(`/sessions/${sessionId}`);
    } catch {
      setError('作成に失敗しました。もう一度お試しください。');
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="新しい企画を作成" backHref="/" />

      <form onSubmit={handleSubmit} className="space-y-5 px-4 py-5">
        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="title">
            企画名 <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例：6月バドミントン大会"
            required
            className="mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="description">
            説明（任意）
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="企画のメモや補足を入力..."
            className="mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="date">
            開催予定日（任意）
          </label>
          <input
            id="date"
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
        )}

        <button
          type="submit"
          disabled={!title.trim() || loading}
          className="w-full rounded-xl bg-blue-600 py-3.5 text-center font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50"
        >
          {loading ? '作成中...' : '企画を作成する'}
        </button>
      </form>
    </div>
  );
}
