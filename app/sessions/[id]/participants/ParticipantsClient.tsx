'use client';

import { useState } from 'react';
import { Participant } from '@/lib/mock-data';
import { PageHeader } from '@/components/ui/PageHeader';
import { addParticipant, removeParticipant } from '@/actions/participants';

interface Props {
  sessionId: string;
  initialParticipants: Participant[];
}

export default function ParticipantsClient({ sessionId, initialParticipants }: Props) {
  const [participants, setParticipants] = useState<Participant[]>(initialParticipants);
  const [name, setName] = useState('');
  const [station, setStation] = useState('');
  const [line, setLine] = useState('');
  const [note, setNote] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !station.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const created = await addParticipant({
        sessionId,
        name: name.trim(),
        nearest_station: station.trim(),
        nearest_station_line: line.trim() || undefined,
        note: note.trim() || undefined,
      });
      setParticipants((prev) => [...prev, created]);
      setName('');
      setStation('');
      setLine('');
      setNote('');
      setShowForm(false);
    } catch {
      setError('追加に失敗しました。もう一度お試しください。');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (participantId: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== participantId));
    try {
      await removeParticipant(participantId, sessionId);
    } catch {
      // revert on failure
      setParticipants(initialParticipants);
    }
  };

  return (
    <div>
      <PageHeader
        title="参加者管理"
        backHref={`/sessions/${sessionId}`}
        right={
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {showForm ? 'キャンセル' : '+ 追加'}
          </button>
        }
      />

      <div className="space-y-4 px-4 py-5">
        {/* Add form */}
        {showForm && (
          <form
            onSubmit={handleAdd}
            className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3"
          >
            <h3 className="text-sm font-semibold text-blue-700">参加者を追加</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600" htmlFor="name">
                  名前 <span className="text-red-500">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="田中 太郎"
                  required
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600" htmlFor="station">
                  最寄り駅 <span className="text-red-500">*</span>
                </label>
                <input
                  id="station"
                  type="text"
                  value={station}
                  onChange={(e) => setStation(e.target.value)}
                  placeholder="渋谷"
                  required
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-200"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600" htmlFor="line">
                  路線（任意）
                </label>
                <input
                  id="line"
                  type="text"
                  value={line}
                  onChange={(e) => setLine(e.target.value)}
                  placeholder="山手線"
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600" htmlFor="note">
                  メモ（任意）
                </label>
                <input
                  id="note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="遅刻予定など"
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-200"
                />
              </div>
            </div>
            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? '追加中...' : '追加する'}
            </button>
          </form>
        )}

        {/* Summary */}
        {participants.length > 0 && (
          <div className="rounded-xl bg-white border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">参加者</span>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-sm font-medium text-blue-700">
                {participants.length}名
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-2">
              {participants.map((p) => (
                <span key={p.id} className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
                  {p.nearest_station}駅
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Participant list */}
        <div className="space-y-3">
          {participants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center">
              <p className="text-gray-400">参加者がいません</p>
              <button
                onClick={() => setShowForm(true)}
                className="mt-3 text-sm font-medium text-blue-600 hover:underline"
              >
                参加者を追加する
              </button>
            </div>
          ) : (
            participants.map((p) => (
              <div
                key={p.id}
                className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-600">
                  {p.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900">{p.name}</p>
                  <p className="text-sm text-gray-600">
                    {p.nearest_station}駅
                    {p.nearest_station_line && (
                      <span className="ml-1 text-gray-400">（{p.nearest_station_line}）</span>
                    )}
                  </p>
                  {p.note && <p className="mt-0.5 text-xs text-gray-400">💬 {p.note}</p>}
                </div>
                <button
                  onClick={() => handleRemove(p.id)}
                  className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
