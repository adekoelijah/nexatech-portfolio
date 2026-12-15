import { Mic, MonitorUp, PhoneOff, Video } from 'lucide-react';

import { cn } from '@/lib/utils';

const PEOPLE = [
  { initials: 'AO', tint: 'bg-coverLime text-lime' },
  { initials: 'TK', tint: 'bg-coverTeal text-info' },
  { initials: 'NB', tint: 'bg-coverBrown text-warning' },
];

const CONTROLS = [
  { Icon: Mic, tone: 'bg-surface3 text-textSoft' },
  { Icon: Video, tone: 'bg-surface3 text-textSoft' },
  { Icon: MonitorUp, tone: 'bg-violet text-bg' },
  { Icon: PhoneOff, tone: 'bg-danger text-bg' },
];

/** A drawn preview of a live class. Decorative, so it is hidden from assistive technology. */
export function LivePreview({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('relative', className)}>
      <div className="absolute -inset-6 -z-10 rounded-full bg-violet/20 blur-3xl" />

      <div className="overflow-hidden rounded-panel border border-violetLine bg-surface shadow-[0_30px_80px_-30px_rgb(139_124_255/0.55)]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 text-xs">
          <span className="flex items-center gap-2 font-medium">
            <span className="flex items-center gap-1.5 rounded-pill bg-danger/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-danger uppercase">
              <span className="size-1.5 animate-pulse rounded-pill bg-danger" />
              Live
            </span>
            React state, hooks and forms
          </span>
          <span className="text-textMuted">24 watching</span>
        </div>

        <div className="p-4">
          <div className="overflow-hidden rounded-card border border-violetLine bg-bg">
            <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
              <span className="size-2 rounded-pill bg-lineStrong" />
              <span className="size-2 rounded-pill bg-lineStrong" />
              <span className="size-2 rounded-pill bg-lineStrong" />
              <span className="ml-2 font-mono text-[10px] text-textMuted">Counter.tsx</span>
            </div>
            <pre className="overflow-hidden p-4 font-mono text-[11px] leading-6 text-textSoft">
              <code>
                <span className="text-textMuted">1 </span>
                <span className="text-violet">const</span> [count, setCount] ={'\n'}
                <span className="text-textMuted">2 </span>
                {'  '}
                <span className="text-lime">useState</span>(<span className="text-warning">0</span>)
                {'\n'}
                <span className="text-textMuted">3 </span>
                {'\n'}
                <span className="text-textMuted">4 </span>
                <span className="text-violet">return</span> {'<'}
                <span className="text-info">button</span>
                {'>'}
                {'\n'}
                <span className="text-textMuted">5 </span>
                {'  '}Clicked {'{count}'} times
              </code>
            </pre>
            <div className="flex items-center justify-between border-t border-line bg-violetBg px-3 py-2">
              <span className="rounded-pill bg-bg/80 px-3 py-1 text-[10px] font-semibold">
                Instructor sharing screen
              </span>
              <span className="rounded-input bg-lime px-2.5 py-1 text-[10px] font-bold text-bg">
                Clicked 3 times
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-3">
            {PEOPLE.map((p) => (
              <span
                key={p.initials}
                className={cn(
                  'flex h-14 items-center justify-center rounded-input font-display text-sm font-bold',
                  p.tint,
                )}
              >
                {p.initials}
              </span>
            ))}
          </div>

          <div className="mt-4 flex justify-center gap-3">
            {CONTROLS.map(({ Icon, tone }, i) => (
              <span
                key={i}
                className={cn(
                  'flex h-10 items-center justify-center rounded-pill',
                  i === 3 ? 'w-14' : 'w-10',
                  tone,
                )}
              >
                <Icon className="size-4" />
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-card border border-line bg-surface2 px-4 py-3 shadow-xl sm:flex">
        <span className="flex size-9 items-center justify-center rounded-pill bg-lime font-bold text-bg">
          ✓
        </span>
        <span className="text-xs leading-tight">
          <span className="block font-semibold text-text">Replay saved</span>
          <span className="text-textMuted">Catch up any time</span>
        </span>
      </div>
    </div>
  );
}
