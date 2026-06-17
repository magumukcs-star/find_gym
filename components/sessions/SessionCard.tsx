import Link from 'next/link';
import { Session } from '@/lib/mock-data';
import { StatusBadge } from '@/components/ui/Badge';

export function SessionCard({ session }: { session: Session }) {
  const date = session.scheduled_date
    ? new Date(session.scheduled_date).toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <Link href={`/sessions/${session.id}`}>
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow active:bg-gray-50">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 leading-snug">{session.title}</h3>
          <StatusBadge status={session.status} />
        </div>
        {date && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 shrink-0">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            {date}
          </p>
        )}
        {session.description && (
          <p className="mt-1.5 text-sm text-gray-500 line-clamp-2">{session.description}</p>
        )}
      </div>
    </Link>
  );
}
