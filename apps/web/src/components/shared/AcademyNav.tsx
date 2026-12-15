import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { getOptionalSession } from '@/lib/session';

import { Logo } from './Logo';
import { NavLinks } from './NavLinks';

const ITEMS = [
  { id: 'academy', href: '/academy', label: 'Academy' },
  { id: 'courses', href: '/courses', label: 'Courses' },
  { id: 'teach', href: '/teach', label: 'Teach' },
] as const;

export async function AcademyNav({ active }: { active?: (typeof ITEMS)[number]['id'] }) {
  const user = await getOptionalSession();

  return (
    <header className="relative border-b border-violetLine bg-violetBg">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Logo variant="academy" />
        <NavLinks items={ITEMS.map((item) => ({ ...item, current: item.id === active }))}>
          {user ? (
            <Button asChild variant="academy">
              <Link href="/dashboard">My dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="secondary">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild variant="academy">
                <Link href="/signup">Join</Link>
              </Button>
            </>
          )}
        </NavLinks>
      </div>
    </header>
  );
}
