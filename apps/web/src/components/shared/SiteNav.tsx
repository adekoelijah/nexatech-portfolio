import Link from 'next/link';

import { Button } from '@/components/ui/Button';

import { Logo } from './Logo';
import { NavLinks } from './NavLinks';

const ITEMS = [
  { href: '/projects', label: 'Work' },
  { href: '/#about', label: 'About' },
  { href: '/#writing', label: 'Blog' },
  { href: '/#academy', label: 'Academy', badge: 'New' },
];

export function SiteNav() {
  return (
    <header className="relative z-30 border-b border-line bg-bg">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Logo variant="portfolio" />
        <NavLinks items={ITEMS}>
          <Button asChild>
            <Link href="/#contact">Hire me</Link>
          </Button>
        </NavLinks>
      </div>
    </header>
  );
}
