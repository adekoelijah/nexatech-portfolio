'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface NavItem {
  href: string;
  label: string;
  badge?: string;
  current?: boolean;
}

/** Inline links on wide screens and a disclosure menu on phones. */
export function NavLinks({
  items,
  children,
  variant = 'portfolio',
}: {
  items: NavItem[];
  children?: ReactNode;
  variant?: 'portfolio' | 'academy';
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const links = items.map((item) => {
    const current =
      item.current ?? (pathname === item.href || pathname.startsWith(`${item.href}/`));
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={current ? 'page' : undefined}
          // Jumping to a section keeps the page, so the menu has to be closed by hand.
          onClick={() => menu.current?.removeAttribute('open')}
          className={cn(
            'flex min-h-11 items-center gap-2 rounded-input px-3 text-sm font-medium',
            current
              ? variant === 'academy'
                ? 'font-semibold text-text underline decoration-2 decoration-violet underline-offset-[14px]'
                : 'text-lime'
              : 'text-textMuted hover:text-text',
          )}
        >
          {item.label}
          {item.badge && (
            <span className="rounded-pill bg-violetSurface px-2 py-0.5 text-xs text-violet">
              {item.badge}
            </span>
          )}
        </Link>
      </li>
    );
  });

  return (
    <nav aria-label="Main">
      <div className="hidden items-center gap-3 md:flex">
        <ul className="flex items-center">{links}</ul>
        {children}
      </div>
      <details ref={menu} className="md:hidden">
        <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded-input border border-line">
          <Menu aria-hidden className="size-5" />
          <span className="sr-only">Menu</span>
        </summary>
        <div className="absolute inset-x-0 top-full z-20 border-b border-line bg-surface p-4">
          <ul>{links}</ul>
          {children && <div className="mt-3 flex flex-col gap-2">{children}</div>}
        </div>
      </details>
    </nav>
  );
}
