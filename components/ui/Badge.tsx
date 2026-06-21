import { SessionStatus, STATUS_LABELS } from '@/lib/mock-data';

const colorMap: Record<SessionStatus, string> = {
  draft: 'bg-gray-100 text-gray-600',
  active: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  archived: 'bg-gray-100 text-gray-400',
};

export function StatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${colorMap[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function AvailabilityBadge({ available }: { available: boolean | null }) {
  if (available === null || available === undefined) {
    return (
      <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500">
        ?
      </span>
    );
  }
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        available ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'
      }`}
    >
      {available ? '○' : '×'}
    </span>
  );
}

export function ConfirmedBadge() {
  return (
    <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
      空き確認済
    </span>
  );
}
