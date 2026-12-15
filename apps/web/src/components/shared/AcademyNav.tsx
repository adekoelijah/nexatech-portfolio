import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { getOptionalSession } from '@/lib/session';

import { Logo } from './Logo';
import { NavLinks } from './NavLinks';

const ITEMS = [
  { href: '/academy', label: 'Academy' },
  { href: '/courses', label: 'Courses' },
  { href: '/courses?format=live', label: 'Live classes', current: false },
  { href: '/teach', label: 'Teach on NexaTech' },
  { href: '/', label: 'Portfolio', current: false },
];

export async function AcademyNav() {
  const user = await getOptionalSession();

  return (
    <header className="relative z-30 border-b border-line bg-bg">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-3">
        <Logo variant="academy" />
        <NavLinks items={ITEMS} variant="academy">
          {user ? (
            <Button asChild>
              <Link href="/dashboard">My learning</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="secondary">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign up free</Link>
              </Button>
            </>
          )}
        </NavLinks>
      </div>
    </header>
  );
}
