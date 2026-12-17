'use client';

import { useRouter } from 'next/navigation';

import { Providers } from '@/app/providers';
import { errorMessage } from '@/components/auth/formErrors';
import { Button } from '@/components/ui/Button';
import { useEnrollFree } from '@/features/useLearning';
import { ApiRequestError } from '@/lib/api';

function Enroll({ slug }: { slug: string }) {
  const enroll = useEnrollFree();
  const router = useRouter();

  function start() {
    enroll.mutate(
      { courseSlug: slug },
      {
        onSuccess: () => router.push('/dashboard'),
        onError: (error) => {
          if (error instanceof ApiRequestError && error.status === 401) {
            router.push(`/login?next=${encodeURIComponent(`/courses/${slug}`)}`);
          }
        },
      },
    );
  }

  return (
    <>
      <Button block className="min-h-13" onClick={start} disabled={enroll.isPending}>
        {enroll.isPending ? 'Enrolling...' : 'Enroll for free'}
      </Button>
      {enroll.isError && (
        <p role="alert" className="text-sm text-danger">
          {errorMessage(enroll.error)}
        </p>
      )}
    </>
  );
}

export function EnrollFreeButton({ slug }: { slug: string }) {
  return (
    <Providers>
      <Enroll slug={slug} />
    </Providers>
  );
}
