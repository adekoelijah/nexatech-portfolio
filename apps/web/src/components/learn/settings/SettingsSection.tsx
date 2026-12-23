import type { ReactNode } from 'react';

/** One card per topic: what it is, then the controls. */
export function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-6 rounded-card border border-line bg-surface"
    >
      <header className="border-b border-line px-5 py-4 sm:px-6">
        <h2 id={`${id}-title`} className="text-lg font-bold">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-textMuted">{description}</p>
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
