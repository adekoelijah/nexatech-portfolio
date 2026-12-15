import type { Role } from '@nexatech/shared';
import Link from 'next/link';

import { cn } from '@/lib/utils';

import { LogoutButton } from './LogoutButton';
import { Logo } from './Logo';

const LEARNER = [
  { id: 'dashboard', href: '/dashboard', label: 'Dashboard' },
  { id: 'certificates', href: '/certificates', label: 'Certificates' },
];

const ITEMS: Record<Role, { id: string; href: string; label: string }[]> = {
  LEARNER,
  INSTRUCTOR: [
    ...LEARNER,
    { id: 'instructor', href: '/instructor', label: 'Teaching' },
    { id: 'earnings', href: '/instructor/earnings', label: 'Earnings' },
  ],
  ADMIN: [...LEARNER, { id: 'admin', href: '/admin', label: 'Admin' }],
};

export function AppSidebar({ role, active }: { role: Role; active?: string }) {
  return (
    <aside className="border-b border-line bg-surface2 md:w-60 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex flex-col gap-3 p-4 md:sticky md:top-0">
        <Logo variant="academy" />
        <nav aria-label="Your account">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {ITEMS[role].map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={item.id === active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center rounded-input px-3 text-sm font-medium whitespace-nowrap',
                    item.id === active ? 'bg-violetSurface text-text' : 'text-textMuted',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <LogoutButton />
      </div>
    </aside>
  );
}
