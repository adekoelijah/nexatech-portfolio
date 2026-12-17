import type { Metadata } from 'next';

import { CourseReview } from '@/components/admin/CourseReview';
import { PageHeader } from '@/components/learn/PageHeader';
import { getCoursesForReview } from '@/lib/admin';

export const metadata: Metadata = { title: 'Course review' };

export default async function CourseReviewPage() {
  const courses = await getCoursesForReview();
  return (
    <>
      <PageHeader title="Courses" intro="Courses waiting for your review, oldest first." />
      <div className="mt-6 space-y-4">
        {courses.length === 0 ? (
          <p className="text-textMuted">Nothing to review.</p>
        ) : (
          courses.map((course) => <CourseReview key={course.id} course={course} />)
        )}
      </div>
    </>
  );
}
