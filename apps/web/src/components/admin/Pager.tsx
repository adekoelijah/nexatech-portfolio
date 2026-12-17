import Link from 'next/link';

import { query } from '@/lib/admin';

export function Pager({
  page,
  total,
  pageSize,
  base,
  params = {},
}: {
  page: number;
  total: number;
  pageSize: number;
  base: string;
  params?: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  const link = 'flex min-h-11 items-center rounded-pill border border-lineStrong px-4';
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
      {page > 1 ? (
        <Link className={link} href={`${base}${query({ ...params, page: page - 1 })}`}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-textMuted">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <Link className={link} href={`${base}${query({ ...params, page: page + 1 })}`}>
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
