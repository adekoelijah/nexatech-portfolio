import type { ReactNode } from 'react';

export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold sm:text-[2.125rem]">{title}</h1>
        <p className="mt-2 text-textMuted">{intro}</p>
      </div>
      {children}
    </header>
  );
}
