'use client';

import { Hand, Mic, MicOff, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { cn } from '@/lib/utils';

import { Avatar } from './Avatar';
import type { ChatLine } from './useChat';
import type { Person } from './useRoomState';

export type Tab = 'chat' | 'people';

function Chat({ lines, onSend }: { lines: ChatLine[]; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [lines.length]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message) return;
    setFailed(false);
    try {
      await onSend(message);
      setText('');
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <div role="log" aria-label="Class chat" className="min-h-0 flex-1 overflow-y-auto p-4">
        {lines.length === 0 && (
          <p className="text-sm text-textMuted">
            No messages yet. Messages are seen by everyone here and are not saved.
          </p>
        )}
        <ul className="space-y-3">
          {lines.map((line) => (
            <li key={line.id}>
              <p
                className={cn('text-xs font-semibold', line.mine ? 'text-lime' : 'text-violetBody')}
              >
                {line.mine ? 'You' : line.name}
              </p>
              <p className="text-sm break-words whitespace-pre-wrap text-textSoft">{line.text}</p>
            </li>
          ))}
        </ul>
        <div ref={end} />
      </div>
      {failed && (
        <p role="alert" className="px-4 text-sm text-danger">
          Message not sent. Try again.
        </p>
      )}
      <form onSubmit={submit} className="flex gap-2 border-t border-line p-3">
        <input
          aria-label="Message the class"
          placeholder="Message the class"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-input border border-lineStrong bg-bg px-3 text-base outline-none placeholder:text-textMuted focus:border-violet"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="min-h-11 cursor-pointer rounded-input bg-violet px-4 text-sm font-semibold text-bg disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </>
  );
}

function People({
  people,
  isHost,
  onMute,
  onRemove,
  onLowerHands,
}: {
  people: Person[];
  isHost: boolean;
  onMute: (person: Person) => void;
  onRemove: (person: Person) => void;
  onLowerHands: () => void;
}) {
  // Hands first, in the order they went up.
  const ordered = [...people].sort(
    (a, b) => (a.handAt ?? 1e15) - (b.handAt ?? 1e15) || a.name.localeCompare(b.name),
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      {isHost && people.some((p) => p.handAt) && (
        <button
          type="button"
          onClick={onLowerHands}
          className="mb-3 min-h-11 w-full cursor-pointer rounded-pill border border-lineStrong text-sm font-semibold text-textSoft hover:text-text"
        >
          Lower all hands
        </button>
      )}
      <ul className="space-y-1">
        {ordered.map((person) => (
          <li key={person.identity} className="py-1.5">
            <div className="flex items-center gap-3">
              <Avatar name={person.name} className="size-9 text-xs" />
              <p className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-sm font-medium">
                  {person.name}
                  {person.isLocal && ' (you)'}
                </span>
                {person.isHost && <span className="text-xs text-violetBody">Instructor</span>}
              </p>
              {person.handAt && <Hand aria-label="Hand raised" className="size-4 text-lime" />}
              {person.micOn ? (
                <Mic aria-label="Microphone on" className="size-4 text-textMuted" />
              ) : (
                <MicOff aria-label="Muted" className="size-4 text-danger" />
              )}
            </div>
            {isHost && !person.isLocal && !person.isHost && (
              <div className="mt-1 flex justify-end gap-4 text-sm font-semibold">
                <button
                  type="button"
                  disabled={!person.micOn}
                  onClick={() => onMute(person)}
                  className="min-h-11 cursor-pointer text-textSoft hover:text-text disabled:opacity-40"
                >
                  Mute<span className="sr-only"> {person.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(person)}
                  className="min-h-11 cursor-pointer text-danger"
                >
                  Remove<span className="sr-only"> {person.name}</span>
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SidePanel({
  tab,
  onTab,
  onClose,
  open,
  lines,
  onSend,
  ...people
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  onClose: () => void;
  /** Whether it is showing on small screens; on large ones it is always there. */
  open: boolean;
  lines: ChatLine[];
  onSend: (text: string) => Promise<void>;
} & Parameters<typeof People>[0]) {
  return (
    <aside
      aria-label="Chat and people"
      className={cn(
        'flex-col border-line bg-surface2 lg:static lg:flex lg:w-80 lg:shrink-0 lg:border-l',
        open ? 'fixed inset-x-0 top-0 bottom-0 z-20 flex' : 'hidden',
      )}
    >
      <div className="flex items-center border-b border-line">
        <div role="tablist" aria-label="Side panel" className="flex flex-1">
          {(['chat', 'people'] as const).map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`tab-${name}`}
              aria-selected={tab === name}
              aria-controls="side-tabpanel"
              onClick={() => onTab(name)}
              className={cn(
                'min-h-12 flex-1 cursor-pointer border-b-2 text-sm font-semibold capitalize',
                tab === name ? 'border-violet text-text' : 'border-transparent text-textMuted',
              )}
            >
              {name}
              {name === 'people' && ` (${people.people.length})`}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="flex size-12 cursor-pointer items-center justify-center lg:hidden"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div
        role="tabpanel"
        id="side-tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="flex min-h-0 flex-1 flex-col"
      >
        {tab === 'chat' ? <Chat lines={lines} onSend={onSend} /> : <People {...people} />}
      </div>
    </aside>
  );
}
