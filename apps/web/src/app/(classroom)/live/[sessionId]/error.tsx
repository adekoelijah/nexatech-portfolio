'use client';

import { Button } from '@/components/ui/Button';

export default function ClassroomError({ reset }: { reset: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <h1 className="text-3xl font-bold">We could not open the classroom</h1>
      <p className="mt-3 text-textMuted">Check your connection and try again.</p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
