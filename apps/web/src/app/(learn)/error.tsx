'use client';

import { Button } from '@/components/ui/Button';

export default function LearnError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-24 text-center">
      <h1 className="text-3xl font-bold">We could not load this page</h1>
      <p className="mt-3 text-textMuted">Check your connection and try again.</p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
