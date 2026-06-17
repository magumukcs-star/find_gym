import { CandidateStation } from '@/lib/mock-data';

interface CandidateStationCardProps {
  station: CandidateStation;
  rank: number;
}

export function CandidateStationCard({ station, rank }: CandidateStationCardProps) {
  const isBest = rank === 1;

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm ${
        station.is_selected
          ? 'border-blue-400 bg-blue-50'
          : isBest
          ? 'border-emerald-300 bg-emerald-50'
          : 'border-gray-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              isBest ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-600'
            }`}
          >
            {rank}
          </span>
          <div>
            <h3 className="font-semibold text-gray-900">{station.station_name}駅</h3>
            {station.line_name && <p className="text-xs text-gray-500">{station.line_name}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {station.is_selected && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">選定済</span>
          )}
          {isBest && !station.is_selected && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">最短</span>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-white/70 px-3 py-2 text-center">
          <p className="text-xs text-gray-500">平均移動時間</p>
          <p className="text-xl font-bold text-gray-900">
            {station.avg_travel_minutes ?? '—'}
            {station.avg_travel_minutes != null && <span className="text-sm font-normal text-gray-500">分</span>}
          </p>
        </div>
        <div className="rounded-lg bg-white/70 px-3 py-2 text-center">
          <p className="text-xs text-gray-500">最大移動時間</p>
          <p className="text-xl font-bold text-gray-900">
            {station.max_travel_minutes ?? '—'}
            {station.max_travel_minutes != null && <span className="text-sm font-normal text-gray-500">分</span>}
          </p>
        </div>
      </div>

      {station.memo && (
        <p className="mt-2 text-sm text-gray-600">💬 {station.memo}</p>
      )}
    </div>
  );
}
