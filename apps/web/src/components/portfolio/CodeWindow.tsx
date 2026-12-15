import type { ReactNode } from 'react';

const Key = ({ children }: { children: ReactNode }) => (
  <span className="text-violet">{children}</span>
);
const Fn = ({ children }: { children: ReactNode }) => <span className="text-lime">{children}</span>;
const Str = ({ children }: { children: ReactNode }) => (
  <span className="text-warning">{children}</span>
);

/** Decorative code card for the hero. */
export function CodeWindow() {
  return (
    <figure
      aria-label="A code sample that enrols a student after payment is verified"
      className="relative overflow-hidden rounded-card border border-line bg-surface2 shadow-2xl shadow-violet/20"
    >
      <figcaption className="flex items-center gap-2 border-b border-line px-4 py-3 font-mono text-xs text-textMuted">
        <span aria-hidden className="size-2.5 rounded-pill bg-danger" />
        <span aria-hidden className="size-2.5 rounded-pill bg-warning" />
        <span aria-hidden className="size-2.5 rounded-pill bg-lime" />
        <span className="ml-2">enroll.ts</span>
      </figcaption>
      {/* Focusable so keyboard users can scroll the code sideways on narrow screens. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-xs leading-6 sm:text-sm">
        <code>
          <Key>export async function</Key> <Fn>enroll</Fn>(student, course) {'{\n'}
          {'  '}
          <Key>const</Key> payment = <Key>await</Key> paystack.<Fn>verify</Fn>(ref){'\n'}
          {'  '}
          <Key>if</Key> (!payment.paid) <Key>return</Key> <Str>&quot;pending&quot;</Str>
          {'\n\n'}
          {'  '}
          <Key>return</Key> db.enrollment.<Fn>create</Fn>({'{\n'}
          {'    student, course,\n    status: '}
          <Str>&quot;ACTIVE&quot;</Str>
          {',\n  })\n}'}
        </code>
      </pre>
      <div className="flex justify-between border-t border-line px-4 py-3 text-xs text-textMuted">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-pill bg-lime" />
          Build passed · deployed to production
        </span>
        <span className="font-mono">main</span>
      </div>
    </figure>
  );
}
