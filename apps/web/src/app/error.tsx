'use client';

import { Button } from '@/components/ui/Button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl font-bold">Something went wrong</h1>
      <p className="mt-4 mb-6 text-textMuted">Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
