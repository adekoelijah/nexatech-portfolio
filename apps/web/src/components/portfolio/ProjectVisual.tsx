import type { ReactNode } from 'react';

import type { CoverColor, Project } from '@/lib/projects';
import { cn } from '@/lib/utils';

const TINTS: Record<CoverColor, string> = {
  lime: 'bg-coverLime',
  violet: 'bg-violetSurface',
  teal: 'bg-coverTeal',
  brown: 'bg-coverBrown',
  surface: 'bg-surface2',
};

/** A skeleton line of text. */
function Line({ className }: { className?: string }) {
  return <span className={cn('block h-1.5 rounded-pill bg-text/20', className)} />;
}

const PANEL = 'rounded-input border border-text/10 bg-bg/70 p-3';

/* Each mock is a small drawn picture of what the project does. They are decorative, and the
   figures are illustrative, so the whole visual is hidden from assistive technology. */

function SmartBudget() {
  const bars = ['h-[35%]', 'h-[55%]', 'h-[30%]', 'h-[65%]', 'h-full', 'h-[28%]', 'h-[50%]'];
  return (
    <div className={cn(PANEL, 'p-4')}>
      <p className="flex justify-between text-[10px] text-textMuted">
        <span>This month</span>
        <span className="font-semibold text-lime">On track</span>
      </p>
      <p className="mt-1 font-display text-2xl font-bold">₦248,500</p>
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {bars.map((height, i) => (
          <span
            key={i}
            className={cn(
              'flex-1 rounded-t-sm',
              height,
              height === 'h-full' ? 'bg-lime' : 'bg-text/15',
            )}
          />
        ))}
      </div>
    </div>
  );
}

function DrivingSchool() {
  return (
    <div className="space-y-2">
      <p className="text-[10px] text-textMuted">Choose a package</p>
      {[
        ['Starter', '5 lessons', false],
        ['Standard', '10 lessons', true],
      ].map(([name, size, selected]) => (
        <div
          key={String(name)}
          className={cn(
            PANEL,
            'flex items-center justify-between py-2.5',
            selected && 'border-lime bg-lime/10',
          )}
        >
          <span>
            <span className="block text-xs font-semibold">{name}</span>
            <span className="block text-[10px] text-textMuted">{size}</span>
          </span>
          <span
            className={cn(
              'size-3.5 rounded-pill border',
              selected ? 'border-lime bg-lime' : 'border-text/30',
            )}
          />
        </div>
      ))}
      <span className="flex h-8 items-center justify-center rounded-pill bg-lime text-xs font-semibold text-bg">
        Book a lesson
      </span>
    </div>
  );
}

function CryptoChart() {
  return (
    <div className={cn(PANEL, 'p-4')}>
      <p className="flex items-center justify-between text-[10px] text-textMuted">
        <span>Overview · BTC</span>
        <span className="font-semibold text-lime">+4.2%</span>
      </p>
      <svg viewBox="0 0 200 64" className="mt-3 h-16 w-full" fill="none">
        <path
          d="M0 52 L22 44 L44 48 L66 30 L88 36 L110 20 L132 26 L154 12 L176 18 L200 6"
          className="stroke-lime"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M0 62 H200" className="stroke-text/10" strokeWidth="1" />
      </svg>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <span className="rounded-sm bg-text/10 px-2 py-1 text-[10px]">Fast payment</span>
        <span className="rounded-sm bg-text/10 px-2 py-1 text-[10px]">Investment</span>
      </div>
    </div>
  );
}

function Portfolio() {
  return (
    <div className={cn(PANEL, 'p-0')}>
      <div className="flex items-center justify-between border-b border-text/10 px-3 py-2">
        <span className="size-3.5 rounded-sm bg-lime" />
        <span className="flex gap-2">
          <Line className="w-6" />
          <Line className="w-6" />
          <Line className="w-6" />
        </span>
      </div>
      <div className="space-y-2 p-4">
        <Line className="h-2.5 w-4/5 bg-text/60" />
        <Line className="h-2.5 w-3/5 bg-text/60" />
        <Line className="w-2/3" />
        <span className="mt-3 flex h-7 w-24 items-center justify-center rounded-pill bg-lime text-[10px] font-semibold text-bg">
          View my work
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 px-4 pb-4">
        <span className="h-8 rounded-sm bg-text/10" />
        <span className="h-8 rounded-sm bg-text/10" />
        <span className="h-8 rounded-sm bg-violet/40" />
      </div>
    </div>
  );
}

function SchoolBlog() {
  return (
    <div className="space-y-2">
      <p className="flex gap-1.5 text-[9px]">
        {['All', 'News', 'Events'].map((tab, i) => (
          <span
            key={tab}
            className={cn(
              'rounded-pill px-2 py-0.5',
              i === 0 ? 'bg-lime font-semibold text-bg' : 'border border-text/20',
            )}
          >
            {tab}
          </span>
        ))}
      </p>
      {[0, 1, 2].map((row) => (
        <div key={row} className={cn(PANEL, 'flex items-center gap-3 p-2')}>
          <span className="size-9 shrink-0 rounded-sm bg-text/10" />
          <span className="flex-1 space-y-1.5">
            <Line className="h-2 w-4/5 bg-text/50" />
            <Line className="w-2/3" />
          </span>
        </div>
      ))}
    </div>
  );
}

function Edu() {
  return (
    <div className={cn(PANEL, 'p-4')}>
      <p className="flex gap-1.5 text-[9px]">
        {['Design', 'Code', 'Business'].map((tab, i) => (
          <span
            key={tab}
            className={cn(
              'rounded-pill px-2 py-0.5',
              i === 1 ? 'bg-lime font-semibold text-bg' : 'border border-text/20',
            )}
          >
            {tab}
          </span>
        ))}
      </p>
      <div className="mt-3 flex gap-3">
        <span className="h-14 w-16 shrink-0 rounded-sm bg-text/10" />
        <span className="flex-1 space-y-1.5 pt-1">
          <Line className="h-2 w-full bg-text/50" />
          <Line className="w-2/3" />
          <span className="mt-2 block h-1.5 rounded-pill bg-text/10">
            <span className="block h-full w-3/5 rounded-pill bg-lime" />
          </span>
        </span>
      </div>
      <span className="mt-3 flex h-7 items-center justify-center rounded-pill bg-violet text-[10px] font-semibold text-bg">
        Enroll now
      </span>
    </div>
  );
}

function Trainers() {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {['Coach A', 'Coach B', 'Coach C'].map((name) => (
          <div key={name} className={cn(PANEL, 'p-2 text-center')}>
            <span className="mx-auto block size-9 rounded-pill bg-text/15" />
            <span className="mt-2 block text-[9px] font-semibold">{name}</span>
            <Line className="mx-auto mt-1.5 w-2/3" />
          </div>
        ))}
      </div>
      <div className={cn(PANEL, 'flex items-center justify-between py-2')}>
        <span className="text-[10px]">Monthly plan</span>
        <span className="rounded-pill bg-lime px-2.5 py-0.5 text-[9px] font-semibold text-bg">
          Join
        </span>
      </div>
    </div>
  );
}

function Hospital() {
  return (
    <div className="space-y-2">
      <div className={cn(PANEL, 'p-3')}>
        <Line className="h-2.5 w-4/5 bg-text/60" />
        <Line className="mt-2 w-3/5" />
        <span className="mt-3 inline-flex h-7 items-center rounded-input bg-lime px-3 text-[10px] font-semibold text-bg">
          Make appointment
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['Dr. A', 'Dr. B', 'Dr. C'].map((name) => (
          <div key={name} className={cn(PANEL, 'p-2 text-center')}>
            <span className="mx-auto block size-8 rounded-pill bg-violet/50" />
            <span className="mt-1.5 block text-[9px]">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const VISUALS: Record<string, () => ReactNode> = {
  smartbudget: SmartBudget,
  'driving-school': DrivingSchool,
  'crypto-chart': CryptoChart,
  mynewportfolio: Portfolio,
  'school-blog': SchoolBlog,
  edu: Edu,
  'react-trainings': Trainers,
  hospital: Hospital,
};

/** A drawn preview of the project: a tinted field, a faint initial and a mini interface. */
export function ProjectVisual({ project, className }: { project: Project; className?: string }) {
  const Mock = VISUALS[project.slug];
  return (
    <div
      aria-hidden
      className={cn(
        'relative flex items-center justify-center overflow-hidden px-6 py-5',
        TINTS[project.color],
        className,
      )}
    >
      <span className="absolute -top-8 -right-2 font-display text-[11rem] leading-none font-bold text-text/5 select-none">
        {project.title[0]?.toUpperCase()}
      </span>
      <div className="relative w-full max-w-72">{Mock && <Mock />}</div>
    </div>
  );
}
