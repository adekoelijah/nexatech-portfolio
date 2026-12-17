import { Radio } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { AssignmentTab } from '@/components/learn/AssignmentTab';
import { CompleteButton } from '@/components/learn/CompleteButton';
import { LessonOutline } from '@/components/learn/LessonOutline';
import { LessonTabs, type LessonTab } from '@/components/learn/LessonTabs';
import { Markdown } from '@/components/learn/Markdown';
import { NotesTab } from '@/components/learn/NotesTab';
import { PlayerBar } from '@/components/learn/PlayerBar';
import { Quiz } from '@/components/learn/Quiz';
import { ResourcesTab } from '@/components/learn/ResourcesTab';
import { VideoPlayer } from '@/components/learn/VideoPlayer';
import { Button } from '@/components/ui/Button';
import { getLesson } from '@/lib/lessons.server';

export async function generateMetadata({
  params,
}: PageProps<'/learn/[course]/[lesson]'>): Promise<Metadata> {
  const { course, lesson } = await params;
  const view = await getLesson(course, lesson);
  return { title: `${view.lesson.title} · ${view.course.title}` };
}

export default async function LessonPage({ params }: PageProps<'/learn/[course]/[lesson]'>) {
  const { course, lesson: lessonId } = await params;
  const view = await getLesson(course, lessonId);
  const { lesson, content } = view;
  const enrolled = view.access === 'ENROLLED';

  const tabs: LessonTab[] = [
    {
      id: 'overview',
      label: 'Overview',
      content: content.body ? (
        <Markdown source={content.body} />
      ) : (
        <p className="text-textMuted">There are no notes for this lesson yet.</p>
      ),
    },
  ];
  if (lesson.type === 'QUIZ')
    tabs.push({ id: 'quiz', label: 'Quiz', content: <Quiz view={view} /> });
  if (lesson.type === 'ASSIGNMENT') {
    tabs.push({ id: 'assignment', label: 'Assignment', content: <AssignmentTab view={view} /> });
  }
  tabs.push(
    {
      id: 'notes',
      label: 'Notes',
      content: <NotesTab lessonId={lesson.id} initial={view.note} canSave={enrolled} />,
    },
    {
      id: 'resources',
      label: 'Resources',
      content: <ResourcesTab resources={content.resources} />,
    },
  );
  // Quizzes and assignments open on the part the learner came to do.
  const initial =
    lesson.type === 'QUIZ' ? 'quiz' : lesson.type === 'ASSIGNMENT' ? 'assignment' : undefined;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <PlayerBar view={view} />
      <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_360px]">
        <main id="main" className="min-w-0 px-4 py-6 sm:px-6 lg:overflow-y-auto">
          {(lesson.type === 'VIDEO' || lesson.type === 'REPLAY') && (
            <div className="mb-6">
              <VideoPlayer
                slug={view.course.slug}
                lessonId={lesson.id}
                title={lesson.title}
                hasVideo={view.hasVideo}
                resumeAt={view.watchSeconds}
                saveProgress={enrolled}
              />
            </div>
          )}
          {lesson.type === 'LIVE' && (
            <div className="mb-6 flex flex-wrap items-center gap-4 rounded-panel border border-violetLine bg-violetSurface p-6">
              <span className="flex size-12 items-center justify-center rounded-input bg-violet text-bg">
                <Radio aria-hidden className="size-6" />
              </span>
              <p className="min-w-0 flex-1">
                <span className="block font-display text-lg font-semibold">
                  This is a live class
                </span>
                <span className="text-violetBody">
                  Join it from your live classes when it starts.
                </span>
              </p>
              <Button asChild variant="academy">
                <Link href="/live">Live classes</Link>
              </Button>
            </div>
          )}
          <LessonTabs tabs={tabs} initial={initial} action={<CompleteButton view={view} />} />
        </main>
        <aside className="border-t border-line bg-bg lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <LessonOutline view={view} />
        </aside>
      </div>
    </div>
  );
}
