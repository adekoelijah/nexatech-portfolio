'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

export interface TocSection {
  id: string;
  label: string;
}

/** "On this page" list that highlights the section currently being read. */
export function CaseStudyToc({ sections }: { sections: TocSection[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((item) => item.isIntersecting);
        if (entry) setActive(entry.target.id);
      },
      // A band near the top of the screen, so only one section counts at a time.
      { rootMargin: '-20% 0px -70% 0px' },
    );
    for (const { id } of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav aria-label="On this page" className="hidden self-start lg:sticky lg:top-8 lg:block">
      <p className="text-xs tracking-widest text-textMuted uppercase">On this page</p>
      <ul className="mt-3 border-l border-line">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={active === section.id ? 'location' : undefined}
              className={cn(
                '-ml-px block border-l py-2 pl-4 text-sm',
                active === section.id
                  ? 'border-lime text-lime'
                  : 'border-transparent text-textMuted hover:text-text',
              )}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
