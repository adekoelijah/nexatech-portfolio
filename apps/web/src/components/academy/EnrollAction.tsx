'use client';

import type { LearnerCourse } from '@nexatech/shared';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Providers } from '@/app/providers';
import { errorMessage } from '@/components/auth/formErrors';
import { Button } from '@/components/ui/Button';
import { useEnroll } from '@/features/useLearning';
import { ApiRequestError } from '@/lib/api';

interface Props {
  slug: string;
  free: boolean;
  /** What this visitor already has of the course. */
  state: LearnerCourse['state'];
  signedIn: boolean;
}

function Action({ slug, free, state, signedIn }: Props) {
  const enroll = useEnroll();
  const router = useRouter();
  const here = `/courses/${slug}`;
  const busy = enroll.isPending || enroll.isSuccess;

  if (!signedIn) {
    return (
      <>
        <Button asChild block className="min-h-13">
          <Link href={`/signup?next=${encodeURIComponent(here)}`}>
            {free ? 'Enroll for free' : 'Enroll now'}
          </Link>
        </Button>
        <p className="text-center text-sm text-textMuted">
          You will create a free account first.{' '}
          <Link
            href={`/login?next=${encodeURIComponent(here)}`}
            className="font-medium text-lime hover:underline"
          >
            Already have one? Log in
          </Link>
        </p>
      </>
    );
  }

  if (state === 'ACTIVE' || state === 'COMPLETED') {
    return (
      <Button asChild block className="min-h-13">
        <Link href={`/learn/${slug}`}>
          {state === 'COMPLETED' ? 'Review course' : 'Go to course'}
        </Link>
      </Button>
    );
  }

  if (state === 'PENDING') {
    return (
      <>
        <p
          role="status"
          className="flex items-start gap-2 rounded-input border border-violetLine bg-violetBg px-4 py-3 text-sm text-violetBody"
        >
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-violet" />
          Your seat is held. It opens fully once your payment is confirmed.
        </p>
        <Button asChild variant="academy" block className="min-h-13">
          <Link href={`/learn/${slug}`}>Start with the free lesson</Link>
        </Button>
      </>
    );
  }

  function start() {
    enroll.mutate(
      { courseSlug: slug },
      {
        // Straight in: the first lesson they can open, not back to a list.
        onSuccess: (result) =>
          router.push(result.lessonId ? `/learn/${slug}/${result.lessonId}` : '/my-courses'),
        onError: (error) => {
          // The session ended while the page was open.
          if (error instanceof ApiRequestError && error.status === 401) {
            router.push(`/login?next=${encodeURIComponent(here)}`);
          }
        },
      },
    );
  }

  return (
    <>
      <Button block className="min-h-13" onClick={start} disabled={busy}>
        {busy ? 'Enrolling…' : free ? 'Enroll for free' : 'Enroll now'}
      </Button>
      {enroll.isError &&
        !(enroll.error instanceof ApiRequestError && enroll.error.status === 401) && (
          <p role="alert" className="text-sm text-danger">
            {errorMessage(enroll.error)}
          </p>
        )}
    </>
  );
}

/** The enroll button of a course page. It always does what the visitor's situation calls for. */
export function EnrollAction(props: Props) {
  return (
    <Providers>
      <Action {...props} />
    </Providers>
  );
}
