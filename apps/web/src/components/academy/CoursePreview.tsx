import type { ReactNode } from 'react';

import type { CoverColor } from '@/lib/projects';
import { cn } from '@/lib/utils';

/**
 * What a course teaches, drawn as a product screenshot: real code, a real terminal session, a
 * design canvas, a chart or an app screen. All of it is original, so there is no one else's
 * design or project on the page.
 */
export type Preview =
  | { kind: 'code'; file: string; lines: string[] }
  | { kind: 'terminal'; title: string; lines: string[] }
  | { kind: 'design'; title: string; variant: 'wireframe' | 'ui' | 'system' | 'research' }
  | { kind: 'chart'; title: string; variant: 'bars' | 'line' | 'scatter' }
  | { kind: 'mobile'; title: string; variant: 'list' | 'cards' | 'form' }
  | { kind: 'pipeline'; title: string; variant: 'ci' | 'docker' };

const BACKDROP: Record<CoverColor, string> = {
  lime: 'bg-coverLime',
  violet: 'bg-violetSurface',
  teal: 'bg-coverTeal',
  brown: 'bg-coverBrown',
  surface: 'bg-surface3',
};

const TOKEN =
  /(\/\/.*|--.*)|("[^"]*"|'[^']*'|`[^`]*`)|\b(const|let|var|import|from|export|default|return|function|async|await|class|def|if|else|for|in|type|interface|new|extends|void|final|SELECT|FROM|WHERE|JOIN|GROUP BY|ORDER BY|INSERT|CREATE|TABLE|print|with|as|using|FROM|RUN|COPY|CMD)\b|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*(?=\())/g;

function Code({ line }: { line: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (i > last) out.push(line.slice(last, i));
    const cls = m[1]
      ? 'text-textMuted'
      : m[2]
        ? 'text-warning'
        : m[3]
          ? 'text-violet'
          : m[4]
            ? 'text-info'
            : 'text-lime';
    out.push(
      <span key={i} className={cls}>
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return <>{out}</>;
}

function Window({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[0.7em] border border-white/10 bg-bg shadow-2xl">
      <div className="flex items-center gap-[0.4em] border-b border-line px-[0.9em] py-[0.6em]">
        <span className="size-[0.55em] rounded-pill bg-danger/80" />
        <span className="size-[0.55em] rounded-pill bg-warning/80" />
        <span className="size-[0.55em] rounded-pill bg-lime/80" />
        <span className="ml-[0.6em] truncate font-mono text-[0.8em] text-textMuted">{title}</span>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

function Lines({ lines, terminal }: { lines: string[]; terminal?: boolean }) {
  return (
    <pre className="h-full overflow-hidden px-[0.9em] py-[0.7em] font-mono text-[0.82em] leading-[1.75]">
      <code>
        {lines.map((line, i) => (
          <span key={i} className="block truncate text-textSoft">
            {terminal ? (
              line.startsWith('$ ') ? (
                <>
                  <span className="text-lime">$ </span>
                  <span className="text-text">{line.slice(2)}</span>
                </>
              ) : line.startsWith('✓') ? (
                <span className="text-lime">{line}</span>
              ) : (
                <span className="text-textMuted">{line}</span>
              )
            ) : (
              <>
                <span className="mr-[1em] inline-block w-[1.2em] text-right text-lineStrong select-none">
                  {i + 1}
                </span>
                <Code line={line} />
              </>
            )}
          </span>
        ))}
      </code>
    </pre>
  );
}

const bar = 'rounded-[0.2em]';

function Design({ variant }: { variant: 'wireframe' | 'ui' | 'system' | 'research' }) {
  if (variant === 'system') {
    return (
      <div className="grid h-full grid-cols-2 gap-[0.8em] p-[0.9em]">
        <div className="space-y-[0.6em]">
          <span className="block h-[1.8em] w-[70%] rounded-pill bg-lime" />
          <span className="block h-[1.8em] w-[70%] rounded-pill border border-lineStrong" />
          <span className="block h-[1.8em] rounded-[0.5em] border border-violet bg-surface" />
        </div>
        <div className="space-y-[0.6em]">
          <div className="flex gap-[0.4em]">
            {['bg-lime', 'bg-violet', 'bg-info', 'bg-warning', 'bg-danger'].map((c) => (
              <span key={c} className={cn('size-[1.6em] rounded-full', c)} />
            ))}
          </div>
          <span className="block h-[0.7em] w-[90%] rounded-pill bg-surface3" />
          <span className="block h-[0.7em] w-[60%] rounded-pill bg-surface3" />
          <span className="block h-[3em] rounded-[0.5em] bg-surface3" />
        </div>
      </div>
    );
  }
  if (variant === 'research') {
    const notes = ['bg-warning/80', 'bg-lime/80', 'bg-info/80', 'bg-violet/80'];
    return (
      <div className="grid h-full grid-cols-4 gap-[0.6em] p-[0.9em]">
        {Array.from({ length: 8 }, (_, i) => (
          <span
            key={i}
            className={cn(
              'rounded-[0.3em] p-[0.4em]',
              notes[(i * 3) % 4],
              i % 2 ? 'mt-[0.8em]' : '',
            )}
          >
            <span className="block h-[0.4em] w-[80%] rounded-pill bg-bg/40" />
            <span className="mt-[0.4em] block h-[0.4em] w-[50%] rounded-pill bg-bg/40" />
          </span>
        ))}
      </div>
    );
  }
  const hi = variant === 'ui';
  return (
    <div className="grid h-full grid-cols-[22%_1fr] gap-[0.8em] p-[0.9em]">
      <div className="space-y-[0.5em]">
        {[80, 60, 70, 50].map((n, i) => (
          <span
            key={i}
            className="block h-[0.6em] rounded-pill bg-surface3"
            style={{ width: `${n}%` }}
          />
        ))}
      </div>
      <div
        className={cn(
          'rounded-[0.6em] p-[0.8em]',
          hi ? 'bg-violetSurface' : 'border border-dashed border-lineStrong',
        )}
      >
        <span className={cn('block h-[1.1em] w-[60%]', bar, hi ? 'bg-text' : 'bg-surface3')} />
        <span className="mt-[0.5em] block h-[0.5em] w-[85%] rounded-pill bg-surface3" />
        <span className="mt-[0.4em] block h-[0.5em] w-[70%] rounded-pill bg-surface3" />
        <div className="mt-[0.8em] grid grid-cols-3 gap-[0.5em]">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn('h-[3em] rounded-[0.4em]', hi ? 'bg-violet/50' : 'bg-surface3')}
            />
          ))}
        </div>
        <span
          className={cn(
            'mt-[0.8em] block h-[1.4em] w-[35%] rounded-pill',
            hi ? 'bg-lime' : 'bg-lineStrong',
          )}
        />
      </div>
    </div>
  );
}

function Chart({ variant }: { variant: 'bars' | 'line' | 'scatter' }) {
  return (
    <div className="h-full p-[0.9em]">
      <svg viewBox="0 0 200 100" className="size-full" preserveAspectRatio="none" aria-hidden>
        {[20, 45, 70].map((y) => (
          <line key={y} x1="0" x2="200" y1={y} y2={y} className="stroke-line" strokeWidth="0.6" />
        ))}
        {variant === 'bars' &&
          [30, 55, 40, 75, 60, 90, 70].map((h, i) => (
            <rect
              key={i}
              x={8 + i * 27}
              y={95 - h}
              width="16"
              height={h}
              rx="2"
              className={i === 5 ? 'fill-lime' : 'fill-violet/70'}
            />
          ))}
        {variant === 'line' && (
          <>
            <polyline
              points="0,80 30,65 60,70 90,40 120,50 150,25 200,15"
              fill="none"
              className="stroke-lime"
              strokeWidth="2"
            />
            <polyline
              points="0,90 30,82 60,78 90,66 120,62 150,50 200,44"
              fill="none"
              className="stroke-violet"
              strokeWidth="2"
            />
          </>
        )}
        {variant === 'scatter' && (
          <>
            {[
              [20, 80],
              [35, 70],
              [50, 62],
              [62, 55],
              [75, 45],
              [90, 40],
              [110, 32],
              [130, 26],
              [150, 20],
              [170, 14],
              [45, 78],
              [85, 58],
              [120, 44],
              [160, 30],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3" className={i % 3 ? 'fill-violet' : 'fill-lime'} />
            ))}
            <line
              x1="10"
              y1="88"
              x2="185"
              y2="10"
              className="stroke-warning"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
          </>
        )}
      </svg>
    </div>
  );
}

function Phone({ variant, shift }: { variant: 'list' | 'cards' | 'form'; shift?: boolean }) {
  return (
    <div
      className={cn(
        'flex w-[34%] flex-col rounded-[1em] border-2 border-lineStrong bg-bg p-[0.5em]',
        shift && 'mt-[1.4em]',
      )}
    >
      <span className="mx-auto mb-[0.5em] h-[0.3em] w-[30%] rounded-pill bg-lineStrong" />
      {variant === 'form' ? (
        <div className="space-y-[0.5em]">
          <span className="block h-[0.9em] w-[60%] rounded-pill bg-text" />
          {[0, 1].map((i) => (
            <span key={i} className="block h-[1.4em] rounded-[0.4em] border border-lineStrong" />
          ))}
          <span className="block h-[1.5em] rounded-pill bg-lime" />
        </div>
      ) : variant === 'cards' ? (
        <div className="space-y-[0.5em]">
          {[0, 1].map((i) => (
            <span
              key={i}
              className={cn(
                'block h-[3.2em] rounded-[0.5em]',
                i ? 'bg-violetSurface' : 'bg-coverLime',
              )}
            />
          ))}
          <span className="block h-[0.5em] w-[70%] rounded-pill bg-surface3" />
        </div>
      ) : (
        <div className="space-y-[0.5em]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-[0.4em]">
              <span className="size-[1.4em] shrink-0 rounded-full bg-violet/60" />
              <span className="block h-[0.5em] flex-1 rounded-pill bg-surface3" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Pipeline({ variant }: { variant: 'ci' | 'docker' }) {
  const steps =
    variant === 'ci'
      ? ['Commit', 'Build', 'Test', 'Deploy']
      : ['Base image', 'Install', 'Copy app', 'Run'];
  return (
    <div className="flex h-full flex-col justify-center gap-[0.9em] p-[0.9em]">
      <div className="flex items-center gap-[0.4em]">
        {steps.map((step, i) => (
          <div key={step} className="flex flex-1 items-center gap-[0.4em]">
            <span
              className={cn(
                'flex-1 truncate rounded-[0.5em] border px-[0.4em] py-[0.7em] text-center font-mono text-[0.78em]',
                i < 3
                  ? 'border-lime/50 bg-coverLime text-lime'
                  : 'border-violet bg-violetSurface text-violet',
              )}
            >
              {i < 3 ? '✓ ' : ''}
              {step}
            </span>
            {i < 3 && <span className="text-textMuted">›</span>}
          </div>
        ))}
      </div>
      <div className="space-y-[0.4em]">
        <span className="block h-[0.5em] w-full rounded-pill bg-lime/70" />
        <span className="block h-[0.5em] w-[80%] rounded-pill bg-surface3" />
      </div>
    </div>
  );
}

export function CoursePreview({
  preview,
  color,
  className,
}: {
  preview: Preview;
  color: CoverColor;
  className?: string;
}) {
  const title = preview.kind === 'code' ? preview.file : preview.title;
  return (
    <div
      aria-hidden
      className={cn('relative aspect-[16/10] overflow-hidden', BACKDROP[color], className)}
      style={{ containerType: 'inline-size' }}
    >
      <div
        className="absolute inset-x-[7%] top-[17%] bottom-0 text-text"
        style={{ fontSize: 'clamp(9px, 3.4cqw, 17px)' }}
      >
        <Window title={title}>
          {preview.kind === 'code' && <Lines lines={preview.lines} />}
          {preview.kind === 'terminal' && <Lines lines={preview.lines} terminal />}
          {preview.kind === 'design' && <Design variant={preview.variant} />}
          {preview.kind === 'chart' && <Chart variant={preview.variant} />}
          {preview.kind === 'mobile' && (
            <div className="flex h-full justify-center gap-[1em] overflow-hidden p-[0.9em]">
              <Phone variant={preview.variant} />
              <Phone variant={preview.variant === 'list' ? 'cards' : 'list'} shift />
            </div>
          )}
          {preview.kind === 'pipeline' && <Pipeline variant={preview.variant} />}
        </Window>
      </div>
    </div>
  );
}
