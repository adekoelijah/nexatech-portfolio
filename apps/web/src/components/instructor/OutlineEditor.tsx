'use client';

import {
  EDITABLE_LESSON_TYPES,
  outlineSchema,
  type LessonType,
  type OutlineInput,
  type StudioCourse,
} from '@nexatech/shared';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState, type ComponentProps } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useStudioAction } from '@/features/useStudio';
import { fieldErrors, fromWatInput, toWatInput } from '@/lib/forms';
import { cn } from '@/lib/utils';

type Module = OutlineInput['modules'][number] & { key: string };
type Lesson = Module['lessons'][number] & { key: string };
type Draft = Omit<Module, 'lessons'> & { lessons: Lesson[] };

const TYPE_NAMES: Record<LessonType, string> = {
  VIDEO: 'Video',
  TEXT: 'Reading',
  QUIZ: 'Quiz',
  ASSIGNMENT: 'Project',
  LIVE: 'Live class',
  REPLAY: 'Replay',
};

const INPUT =
  'min-h-11 w-full min-w-0 rounded-input border border-lineStrong bg-bg px-3 text-base outline-none focus:border-violet disabled:opacity-60';

function move<T>(list: T[], from: number, step: -1 | 1): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(from + step, 0, item);
  return next;
}

/** Keys are only for React; the server does not accept them. */
function withoutKey<T extends { key: string }>(item: T): Omit<T, 'key'> {
  const copy: Partial<T> = { ...item };
  delete copy.key;
  return copy as Omit<T, 'key'>;
}

function IconButton({ label, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-input border border-line text-textMuted hover:text-text disabled:cursor-not-allowed disabled:opacity-30"
      {...props}
    />
  );
}

const fromCourse = (course: StudioCourse): Draft[] =>
  course.modules.map((module) => ({
    ...module,
    key: module.id,
    lessons: module.lessons.map((lesson) => ({ ...lesson, key: lesson.id })),
  }));

/** Edits happen here and are saved in one go; the order on screen is the teaching order. */
export function OutlineEditor({ course }: { course: StudioCourse }) {
  const [modules, setModules] = useState(() => fromCourse(course));
  const [dirty, setDirty] = useState(false);
  const [problem, setProblem] = useState('');
  const save = useStudioAction();
  const locked = course.status === 'IN_REVIEW';
  // Lessons of a published course can be edited and added, never removed.
  const published = course.status === 'PUBLISHED';

  function change(next: Draft[]) {
    setModules(next);
    setDirty(true);
    setProblem('');
    save.reset();
  }
  const editModule = (index: number, patch: Partial<Draft>) =>
    change(modules.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  const editLesson = (m: number, l: number, patch: Partial<Lesson>) =>
    editModule(m, {
      lessons: (modules[m]?.lessons ?? []).map((x, i) => (i === l ? { ...x, ...patch } : x)),
    });

  function submit() {
    const body = {
      modules: modules.map((module) => ({
        ...withoutKey(module),
        lessons: module.lessons.map(withoutKey),
      })),
    };
    const parsed = outlineSchema.safeParse(body);
    if (!parsed.success) {
      const [path = '', message = ''] = Object.entries(fieldErrors(parsed.error))[0] ?? [];
      const [, m, , l] = path.split('.');
      const where = `Module ${Number(m) + 1}${l !== undefined ? `, lesson ${Number(l) + 1}` : ''}`;
      return setProblem(`${where}: ${message}`);
    }
    save.mutate(
      { path: `/courses/${course.id}/outline`, method: 'PUT', body: parsed.data },
      // Reload so new modules and lessons get their ids.
      { onSuccess: () => window.location.reload() },
    );
  }

  return (
    <div className="space-y-4">
      {modules.length === 0 && (
        <p className="text-textMuted">No modules yet. Add the first one to start your outline.</p>
      )}
      {modules.map((module, m) => (
        <fieldset
          key={module.key}
          disabled={locked}
          className="rounded-card border border-line bg-surface2 p-4"
        >
          <legend className="sr-only">Module {m + 1}</legend>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-textMuted">
              {String(m + 1).padStart(2, '0')}
            </span>
            <input
              aria-label={`Module ${m + 1} title`}
              placeholder="Module title"
              value={module.title}
              onChange={(e) => editModule(m, { title: e.target.value })}
              className={cn(INPUT, 'flex-1 basis-40 font-semibold')}
            />
            <IconButton
              label={`Move module ${m + 1} up`}
              disabled={m === 0}
              onClick={() => change(move(modules, m, -1))}
            >
              <ArrowUp aria-hidden className="size-4" />
            </IconButton>
            <IconButton
              label={`Move module ${m + 1} down`}
              disabled={m === modules.length - 1}
              onClick={() => change(move(modules, m, 1))}
            >
              <ArrowDown aria-hidden className="size-4" />
            </IconButton>
            {!(published && module.id) && (
              <IconButton
                label={`Delete module ${m + 1}`}
                onClick={() => change(modules.filter((_, i) => i !== m))}
              >
                <Trash2 aria-hidden className="size-4" />
              </IconButton>
            )}
          </div>

          <ul className="mt-3 space-y-3">
            {module.lessons.map((lesson, l) => {
              const at = `lesson ${l + 1} of module ${m + 1}`;
              const timed = lesson.type === 'ASSIGNMENT' || lesson.type === 'QUIZ';
              return (
                <li key={lesson.key} className="rounded-input border border-line bg-surface p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={`Title of ${at}`}
                      placeholder="Lesson title"
                      value={lesson.title}
                      onChange={(e) => editLesson(m, l, { title: e.target.value })}
                      className={cn(INPUT, 'flex-1 basis-48')}
                    />
                    <IconButton
                      label={`Move ${at} up`}
                      disabled={l === 0}
                      onClick={() => editModule(m, { lessons: move(module.lessons, l, -1) })}
                    >
                      <ArrowUp aria-hidden className="size-4" />
                    </IconButton>
                    <IconButton
                      label={`Move ${at} down`}
                      disabled={l === module.lessons.length - 1}
                      onClick={() => editModule(m, { lessons: move(module.lessons, l, 1) })}
                    >
                      <ArrowDown aria-hidden className="size-4" />
                    </IconButton>
                    {!(published && lesson.id) && (
                      <IconButton
                        label={`Delete ${at}`}
                        onClick={() =>
                          editModule(m, { lessons: module.lessons.filter((_, i) => i !== l) })
                        }
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </IconButton>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-textSoft">
                    <label className="flex items-center gap-2">
                      Type
                      <select
                        value={lesson.type}
                        onChange={(e) => editLesson(m, l, { type: e.target.value as LessonType })}
                        className={cn(INPUT, 'w-32')}
                      >
                        {EDITABLE_LESSON_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {TYPE_NAMES[type]}
                          </option>
                        ))}
                        {lesson.type === 'REPLAY' && <option value="REPLAY">Replay</option>}
                      </select>
                    </label>
                    <label className="flex items-center gap-2">
                      Minutes
                      <input
                        type="number"
                        min={0}
                        max={600}
                        value={lesson.durationMin}
                        onChange={(e) => editLesson(m, l, { durationMin: Number(e.target.value) })}
                        className={cn(INPUT, 'w-20')}
                      />
                    </label>
                    {timed && (
                      <label className="flex items-center gap-2">
                        Due (WAT)
                        <input
                          type="datetime-local"
                          value={toWatInput(lesson.dueAt)}
                          onChange={(e) =>
                            editLesson(m, l, { dueAt: fromWatInput(e.target.value) || null })
                          }
                          className={cn(INPUT, 'w-56')}
                        />
                      </label>
                    )}
                    <label className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={lesson.isFreePreview}
                        onChange={(e) => editLesson(m, l, { isFreePreview: e.target.checked })}
                        className="size-[18px] accent-violet"
                      />
                      Free preview
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() =>
              editModule(m, {
                lessons: [
                  ...module.lessons,
                  {
                    key: crypto.randomUUID(),
                    title: '',
                    type: 'VIDEO',
                    durationMin: 10,
                    dueAt: null,
                    isFreePreview: false,
                    required: true,
                  },
                ],
              })
            }
            className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-violetBody hover:text-text disabled:opacity-40"
          >
            <Plus aria-hidden className="size-4" /> Add lesson
            <span className="sr-only">to module {m + 1}</span>
          </button>
        </fieldset>
      ))}

      {problem && <Alert>{problem}</Alert>}
      {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={locked}
          onClick={() => change([...modules, { key: crypto.randomUUID(), title: '', lessons: [] }])}
        >
          <Plus aria-hidden className="size-4" /> Add module
        </Button>
        <Button variant="academy" disabled={locked || !dirty || save.isPending} onClick={submit}>
          {save.isPending ? 'Saving…' : 'Save outline'}
        </Button>
        {dirty && <p className="text-sm text-warning">You have unsaved changes.</p>}
      </div>
    </div>
  );
}
