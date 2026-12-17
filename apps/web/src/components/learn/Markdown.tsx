import type { ReactNode } from 'react';

/**
 * Lesson notes written by instructors. A small subset of Markdown, drawn as React elements, so
 * nothing the author types can become markup or script. Links must be https or http.
 */
const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={index} className="rounded bg-surface3 px-1.5 py-0.5 font-mono text-[0.875em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-text">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part);
    if (link) {
      return (
        <a
          key={index}
          href={link[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-violetBody underline underline-offset-2 hover:text-text"
        >
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'paragraph'; text: string };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replaceAll('\r\n', '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    if (line.trim() === '') continue;
    if (line.startsWith('```')) {
      const code: string[] = [];
      for (i++; i < lines.length && !(lines[i] ?? '').startsWith('```'); i++)
        code.push(lines[i] ?? '');
      blocks.push({ kind: 'code', text: code.join('\n') });
    } else if (/^#{1,3} /.test(line)) {
      blocks.push({ kind: 'heading', text: line.replace(/^#{1,3} /, '') });
    } else if (/^[-*] /.test(line)) {
      const items = [line.slice(2)];
      while (/^[-*] /.test(lines[i + 1] ?? '')) items.push((lines[++i] ?? '').slice(2));
      blocks.push({ kind: 'list', items });
    } else {
      const text = [line];
      while (
        (lines[i + 1] ?? '').trim() !== '' &&
        !/^(#{1,3} |[-*] |```)/.test(lines[i + 1] ?? '')
      ) {
        text.push(lines[++i] ?? '');
      }
      blocks.push({ kind: 'paragraph', text: text.join(' ') });
    }
  }
  return blocks;
}

export function Markdown({ source }: { source: string }) {
  return (
    <div className="max-w-[70ch] space-y-4 text-[1.0625rem] leading-relaxed text-textSoft">
      {parse(source).map((block, index) => {
        switch (block.kind) {
          case 'heading':
            return (
              <h3 key={index} className="pt-2 font-display text-lg font-semibold text-text">
                {inline(block.text)}
              </h3>
            );
          case 'code':
            return (
              <pre
                key={index}
                // A scrolling code block must be reachable with the keyboard.
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                className="overflow-x-auto rounded-input border border-line bg-surface2 p-4 font-mono text-sm text-text"
              >
                <code>{block.text}</code>
              </pre>
            );
          case 'list':
            return (
              <ul key={index} className="list-disc space-y-1.5 pl-6 marker:text-textMuted">
                {block.items.map((item, i) => (
                  <li key={i}>{inline(item)}</li>
                ))}
              </ul>
            );
          default:
            return <p key={index}>{inline(block.text)}</p>;
        }
      })}
    </div>
  );
}
