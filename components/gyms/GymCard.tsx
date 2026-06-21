import Link from 'next/link';
import { Gym } from '@/lib/mock-data';
import { AvailabilityBadge } from '@/components/ui/Badge';

interface GymCardProps {
  gym: Gym;
  href?: string;
  sessionMemo?: string;
  availabilityConfirmed?: boolean;
}

export function GymCard({ gym, href, sessionMemo, availabilityConfirmed }: GymCardProps) {
  const isCandidate = gym.verification_status === 'candidate';
  const courtDisplay = gym.courts_badminton ?? gym.court_count;

  return (
    <Link href={href ?? `/gyms/${gym.id}`}>
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow active:bg-gray-50">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 leading-snug">{gym.name}</h3>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {isCandidate && (
              <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-700">
                候補・要確認
              </span>
            )}
            {availabilityConfirmed !== undefined && (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${availabilityConfirmed ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
                {availabilityConfirmed ? '空き確認済' : '未確認'}
              </span>
            )}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
          {gym.nearest_station && (
            <span className="flex items-center gap-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5 shrink-0">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20" />
              </svg>
              {gym.nearest_station}駅 {gym.walk_minutes && `徒歩${gym.walk_minutes}分`}
            </span>
          )}
          {courtDisplay != null && (
            <span className="flex items-center gap-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5 shrink-0">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="12" y1="3" x2="12" y2="21" />
                <line x1="3" y1="12" x2="21" y2="12" />
              </svg>
              {courtDisplay}コート
            </span>
          )}
        </div>

        <div className="mt-2 flex gap-3 text-sm">
          <span className="flex items-center gap-1 text-gray-600">
            個人利用：<AvailabilityBadge available={gym.allows_individual} />
          </span>
          <span className="flex items-center gap-1 text-gray-600">
            団体予約：<AvailabilityBadge available={gym.allows_group} />
          </span>
        </div>

        {sessionMemo && (
          <p className="mt-2 rounded-lg bg-yellow-50 px-3 py-1.5 text-sm text-gray-700 line-clamp-2">
            💬 {sessionMemo}
          </p>
        )}
      </div>
    </Link>
  );
}
