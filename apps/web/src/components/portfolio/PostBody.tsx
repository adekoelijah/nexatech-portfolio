import { Fragment } from 'react';

import type { Block } from '@/lib/posts';

/** Text with `inline code` spans. Everything else is plain text, so nothing can inject markup. */
function Inline({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith('`') ? (
      <code
        key={i}
        className="rounded-input bg-surface px-1.5 py-0.5 font-mono text-[0.9em] text-lime"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-6 text-lg leading-8 text-textSoft">
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'h2':
            return (
              <h2 key={i} className="pt-6 text-3xl font-bold text-text">
                {block.text}
              </h2>
            );
          case 'ul':
            return (
              <ul key={i} className="list-disc space-y-2 pl-6 marker:text-lime">
                {block.items.map((item) => (
                  <li key={item}>
                    <Inline text={item} />
                  </li>
                ))}
              </ul>
            );
          case 'quote':
            return (
              <blockquote
                key={i}
                className="border-l-2 border-lime pl-5 font-display text-2xl leading-snug text-text"
              >
                {block.text}
              </blockquote>
            );
          case 'code':
            return (
              <figure key={i}>
                <figcaption className="sr-only">{block.lang} code example</figcaption>
                {/* Scrolls sideways inside its own box, so the page never does. */}
                <pre
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard users must be able to scroll long lines
                  tabIndex={0}
                  className="overflow-x-auto rounded-card border border-line bg-surface2 p-5 font-mono text-sm leading-6 text-text"
                >
                  <code>{block.code}</code>
                </pre>
              </figure>
            );
          default:
            return (
              <p key={i}>
                <Inline text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}
