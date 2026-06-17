'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  MOCK_CANDIDATE_STATIONS,
  CandidateStation,
  getSessionGyms,
} from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';
import { CandidateStationCard } from '@/components/candidates/CandidateStationCard';
import { GymCard } from '@/components/gyms/GymCard';

type Tab = 'stations' | 'gyms';

export default function CandidatesPage() {
  const { id } = useParams<{ id: string }>();
  const initialStations = MOCK_CANDIDATE_STATIONS.filter((cs) => cs.session_id === id);
  const sessionGyms = getSessionGyms(id);

  const [tab, setTab] = useState<Tab>('stations');
  const [stations, setStations] = useState<CandidateStation[]>(initialStations);
  const [showForm, setShowForm] = useState(false);
  const [stationName, setStationName] = useState('');
  const [lineName, setLineName] = useState('');
  const [memo, setMemo] = useState('');
  const [avgMin, setAvgMin] = useState('');
  const [maxMin, setMaxMin] = useState('');

  const sorted = [...stations].sort(
    (a, b) => (a.avg_travel_minutes ?? 999) - (b.avg_travel_minutes ?? 999),
  );

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stationName.trim()) return;
    const newStation: CandidateStation = {
      id: `cs-${Date.now()}`,
      session_id: id,
      station_name: stationName.trim(),
      line_name: lineName.trim() || undefined,
      memo: memo.trim() || undefined,
      is_selected: false,
      avg_travel_minutes: avgMin ? parseInt(avgMin) : undefined,
      max_travel_minutes: maxMin ? parseInt(maxMin) : undefined,
      created_at: new Date().toISOString(),
    };
    setStations((prev) => [...prev, newStation]);
    setStationName('');
    setLineName('');
    setMemo('');
    setAvgMin('');
    setMaxMin('');
    setShowForm(false);
  };

  const handleRemove = (stationId: string) => {
    setStations((prev) => prev.filter((s) => s.id !== stationId));
  };

  return (
    <div>
      <PageHeader title="候補駅・体育館比較" backHref={`/sessions/${id}`} />

      {/* Tab */}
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
                  className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  追加する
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
                      onClick={() => handleRemove(station.id)}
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
            <p className="text-sm text-gray-500">このセッションの体育館候補</p>

            {sessionGyms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center">
                <p className="text-gray-400">体育館候補がありません</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessionGyms.map((sg) => (
                  <GymCard
                    key={sg.id}
                    gym={sg.gym}
                    sessionMemo={sg.memo}
                    availabilityConfirmed={sg.availability_confirmed}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
