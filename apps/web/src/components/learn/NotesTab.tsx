'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { saveNote } from '@/lib/lessons.client';

const SAVE_AFTER_MS = 800;
const MAX_LENGTH = 20_000;

type Status = 'idle' | 'saving' | 'saved' | 'failed';

/** Private notes that save themselves shortly after the learner stops typing. */
export function NotesTab({
  lessonId,
  initial,
  canSave,
}: {
  lessonId: string;
  initial: string;
  canSave: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The last text known to be on the server, so an unchanged note is never sent again.
  const saved = useRef(initial);

  async function save(body: string) {
    setStatus('saving');
    try {
      await saveNote(lessonId, body);
      saved.current = body;
      setStatus('saved');
    } catch {
      setStatus('failed');
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(body: string) {
    setText(body);
    clearTimeout(timer.current);
    if (body === saved.current) return setStatus('idle');
    setStatus('saving');
    timer.current = setTimeout(() => void save(body), SAVE_AFTER_MS);
  }

  if (!canSave) {
    return <p className="text-textMuted">Enroll in this course to keep notes on its lessons.</p>;
  }

  return (
    <div className="max-w-[70ch]">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-textSoft">
        Your notes for this lesson
      </label>
      <textarea
        id={id}
        value={text}
        maxLength={MAX_LENGTH}
        rows={8}
        placeholder="Write what you want to remember. Only you can see this."
        onChange={(event) => change(event.target.value)}
        className="w-full resize-y rounded-input border border-lineStrong bg-surface p-4 text-base text-text outline-none placeholder:text-textMuted focus:border-violet focus:ring-4 focus:ring-violet/25"
      />
      <p role="status" className="mt-1.5 flex items-center gap-3 text-[0.8125rem] text-textMuted">
        {status === 'saving' && 'Saving…'}
        {status === 'saved' && 'Saved'}
        {status === 'failed' && (
          <>
            <span className="text-danger">We could not save this note.</span>
            <button
              type="button"
              className="min-h-9 cursor-pointer text-violetBody underline"
              onClick={() => void save(text)}
            >
              Try again
            </button>
          </>
        )}
      </p>
    </div>
  );
}
