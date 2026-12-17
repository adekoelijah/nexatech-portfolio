import Link from 'next/link';

import { Button } from '@/components/ui/Button';

export default function LessonNotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">This page took a wrong turn</h1>
      <p className="mt-3 text-textMuted">We could not find that lesson. It may have moved.</p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </main>
  );
}
