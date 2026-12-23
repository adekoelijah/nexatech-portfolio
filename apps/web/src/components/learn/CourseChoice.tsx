'use client';

import type { LearnerCourse } from '@nexatech/shared';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { errorMessage } from '@/components/auth/formErrors';
import { Button } from '@/components/ui/Button';
import { useEnroll } from '@/features/useLearning';

const title = (value: string) => value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

/** A course the learner can pick. Choosing it goes straight into its first lesson. */
export function CourseChoice({
  course,
  completed = false,
}: {
  course: LearnerCourse;
  completed?: boolean;
}) {
  const enroll = useEnroll();
  const router = useRouter();
  const busy = enroll.isPending || enroll.isSuccess;

  return (
    <li className="flex flex-col rounded-card border border-line bg-surface p-5">
      <p className="flex items-center justify-between gap-3 text-xs font-semibold tracking-[0.08em] text-textMuted uppercase">
        <span className="truncate">{course.track}</span>
        <span className={course.price === 0 ? 'text-lime' : 'text-textSoft'}>
          {course.price === 0 ? 'Free' : naira.format(course.price)}
        </span>
      </p>
      <h3 className="mt-3 text-lg font-bold">
        <Link href={`/courses/${course.slug}`} className="hover:text-violetBody">
          {course.title}
        </Link>
      </h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-textMuted">{course.summary}</p>
      <p className="mt-3 text-[0.8125rem] text-textMuted">
        {title(course.level)} · {course.lessons} lessons · {title(course.format)}
      </p>
      <div className="mt-auto pt-4">
        {course.enrolled ? (
          <Button asChild variant="secondary" block>
            <Link href={`/learn/${course.slug}`}>
              <Check aria-hidden className="size-4 text-lime" />{' '}
              {completed ? 'Completed' : 'Enrolled'}
              <span className="sr-only"> in {course.title}</span>
            </Link>
          </Button>
        ) : course.state === 'PENDING' ? (
          <Button asChild variant="academy" block>
            <Link href={`/learn/${course.slug}`}>
              Seat held · Start free lesson<span className="sr-only"> of {course.title}</span>
            </Link>
          </Button>
        ) : (
          <Button
            block
            disabled={busy}
            onClick={() =>
              enroll.mutate(
                { courseSlug: course.slug },
                {
                  onSuccess: (result) =>
                    router.push(
                      result.lessonId ? `/learn/${course.slug}/${result.lessonId}` : '/my-courses',
                    ),
                },
              )
            }
          >
            {busy ? 'Enrolling…' : course.price === 0 ? 'Enroll for free' : 'Enroll now'}
            <span className="sr-only"> in {course.title}</span>
          </Button>
        )}
        {enroll.isError && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {errorMessage(enroll.error)}
          </p>
        )}
      </div>
    </li>
  );
}
