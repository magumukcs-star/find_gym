'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { notFound } from 'next/navigation';
import { getGym } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';
import { AvailabilityBadge } from '@/components/ui/Badge';

export default function GymDetailPage() {
  const { id } = useParams<{ id: string }>();
  const gym = getGym(id);
  if (!gym) notFound();

  const [memo, setMemo] = useState(gym.notes ?? '');
  const [memoSaved, setMemoSaved] = useState(false);

  const handleSaveMemo = () => {
    // In real app, would call server action to persist.
    setMemoSaved(true);
    setTimeout(() => setMemoSaved(false), 2000);
  };

  const infoRows: { label: string; value: string | null | undefined }[] = [
    { label: '住所', value: gym.address },
    { label: '最寄り駅', value: gym.nearest_station ? `${gym.nearest_station}駅（${gym.nearest_station_line ?? ''}）` : null },
    { label: '徒歩', value: gym.walk_minutes != null ? `${gym.walk_minutes}分` : null },
    { label: 'コート数', value: gym.court_count != null ? `${gym.court_count}面` : null },
    { label: '利用料金（目安）', value: gym.hourly_rate != null ? `¥${gym.hourly_rate.toLocaleString()}/時間` : null },
    { label: '駐車場', value: gym.has_parking ? 'あり' : 'なし' },
    { label: '電話番号', value: gym.phone },
  ];

  return (
    <div>
      <PageHeader title={gym.name} backHref="/gyms" />

      <div className="space-y-4 px-4 py-5">
        {/* Availability badges */}
        <div className="flex gap-4 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            個人利用
            <AvailabilityBadge available={gym.allows_individual} />
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-700">
            団体予約
            <AvailabilityBadge available={gym.allows_group} />
          </div>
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
          {gym.website_url && (
            <a
              href={gym.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-300 bg-white py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              予約ページを開く
            </a>
          )}
          {gym.nearest_station && (
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(gym.name + ' ' + (gym.address ?? ''))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Google マップで開く
            </a>
          )}
        </div>

        {/* Memo section */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-700">メモ</h3>
            {memoSaved && (
              <span className="text-xs text-emerald-600 font-medium">✓ 保存しました</span>
            )}
          </div>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={4}
            placeholder="予約状況・注意事項などを記録..."
            className="block w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 resize-none focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            onClick={handleSaveMemo}
            className="mt-3 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            メモを保存
          </button>
        </div>
      </div>
    </div>
  );
}
