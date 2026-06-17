import Link from 'next/link';

interface PageHeaderProps {
  title: string;
  backHref?: string;
  right?: React.ReactNode;
}

export function PageHeader({ title, backHref, right }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-md items-center gap-2 px-4 py-3">
        {backHref && (
          <Link href={backHref} className="shrink-0 rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
        )}
        <h1 className="flex-1 truncate text-base font-semibold text-gray-900">{title}</h1>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  );
}
