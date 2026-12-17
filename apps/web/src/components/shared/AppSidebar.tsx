'use client';

import type { Role } from '@nexatech/shared';
import {
  ArrowLeftRight,
  Award,
  Banknote,
  BookOpen,
  House,
  Menu,
  Settings,
  ShieldCheck,
  SquareCheckBig,
  Users,
  Video,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { cn } from '@/lib/utils';

import { Logo } from './Logo';

const ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: House },
  { href: '/my-courses', label: 'My courses', icon: BookOpen },
  { href: '/live', label: 'Live classes', icon: Video },
  { href: '/assignments', label: 'Assignments', icon: SquareCheckBig },
  { href: '/certificates', label: 'Certificates', icon: Award },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const STUDIO_ITEMS = [
  { href: '/instructor', label: 'Overview', icon: House },
  { href: '/instructor/courses', label: 'My courses', icon: BookOpen },
  { href: '/instructor/sessions', label: 'Live sessions', icon: Video },
  { href: '/instructor/grading', label: 'Grading', icon: SquareCheckBig },
  { href: '/instructor/learners', label: 'Learners', icon: Users },
  { href: '/instructor/earnings', label: 'Earnings', icon: Banknote },
  { href: '/instructor/settings', label: 'Settings', icon: Settings },
];

const ADMIN_ITEMS = [
  { href: '/admin', label: 'Overview', icon: House },
  { href: '/admin/instructors', label: 'Instructor approvals', icon: ShieldCheck },
  { href: '/admin/courses', label: 'Courses', icon: BookOpen },
  { href: '/admin/users', label: 'Learners', icon: Users },
  { href: '/admin/payments', label: 'Payments', icon: Banknote },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

const AREAS = {
  learning: { label: 'Learning', items: ITEMS },
  instructor: { label: 'Instructor', items: STUDIO_ITEMS },
  admin: { label: 'Admin', items: ADMIN_ITEMS },
};

const ROLE_NAMES: Record<Role, string> = {
  LEARNER: 'Learner',
  INSTRUCTOR: 'Instructor',
  ADMIN: 'Admin',
};

interface Props {
  name: string;
  role: Role;
  area?: 'learning' | 'instructor' | 'admin';
}

export function AppSidebar({ name, role, area = 'learning' }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // People who teach or run the site also learn, so they can switch between areas.
  const others = [
    area !== 'learning' && { href: '/dashboard', label: 'Learner view' },
    area !== 'instructor' &&
      role !== 'LEARNER' && { href: '/instructor', label: 'Instructor studio' },
    area !== 'admin' && role === 'ADMIN' && { href: '/admin', label: 'Admin console' },
  ].filter((other) => !!other);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <aside className="border-b border-line bg-surface2 lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="flex h-full flex-col p-4">
        <div className="flex items-center justify-between">
          <Logo variant="academy" label={AREAS[area].label} />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="app-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
            className="flex size-11 cursor-pointer items-center justify-center rounded-pill border border-line lg:hidden"
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>

        <div id="app-menu" className={cn('flex-1 flex-col lg:flex', open ? 'flex' : 'hidden')}>
          <nav aria-label="Your account" className="mt-6">
            <ul className="space-y-1">
              {AREAS[area].items.map(({ href, label, icon: Icon }) => {
                // The two home pages are prefixes of everything else in their area.
                const home = ['/dashboard', '/instructor', '/admin'].includes(href);
                const active = pathname === href || (!home && pathname.startsWith(`${href}/`));
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex min-h-11 items-center gap-3 rounded-input px-3 text-[0.9375rem]',
                        active
                          ? 'bg-violetSurface font-semibold text-text'
                          : 'text-textMuted hover:bg-surface hover:text-text',
                      )}
                    >
                      <Icon aria-hidden className="size-[18px]" strokeWidth={1.8} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-6 lg:mt-auto lg:pt-6">
            {others.map((other) => (
              <Link
                key={other.href}
                href={other.href}
                className="mb-1 flex min-h-11 items-center gap-3 rounded-input px-3 text-sm text-violetBody hover:bg-surface"
              >
                <ArrowLeftRight aria-hidden className="size-4" />
                {other.label}
              </Link>
            ))}
            <div className="flex items-center gap-3 border-t border-line pt-3">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-violetLine text-xs font-semibold text-violetBody"
              >
                {initials}
              </span>
              <p className="min-w-0 text-sm leading-tight">
                <span className="block truncate font-semibold">{name}</span>
                <span className="text-xs text-textMuted">{ROLE_NAMES[role]}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
