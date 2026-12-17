import { classroomSchema } from '@nexatech/shared';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ClassroomApp } from '@/components/live/ClassroomApp';
import { Button } from '@/components/ui/Button';
import { apiFetch, ApiRequestError } from '@/lib/api';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Live class' };

export default async function LiveClassPage({ params }: PageProps<'/live/[sessionId]'>) {
  const { sessionId } = await params;
  const user = await requireSession(`/live/${encodeURIComponent(sessionId)}`);

  const classroom = await apiFetch(`/live/sessions/${encodeURIComponent(sessionId)}`, {
    schema: classroomSchema,
    cookie: (await cookies()).toString(),
  }).catch((error: unknown) => {
    if (error instanceof ApiRequestError) {
      if (error.status === 403) return null;
      if (error.status === 404 || error.status === 400) notFound();
    }
    throw error;
  });

  if (!classroom) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
        <h1 className="text-3xl font-bold">This class is not yours to join</h1>
        <p className="mt-3 text-textMuted">It is for learners enrolled in the course.</p>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  return <ClassroomApp initial={classroom} userName={user.name} />;
}
