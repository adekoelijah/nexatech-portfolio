import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Markdown } from './Markdown';

const html = (source: string) => renderToStaticMarkup(<Markdown source={source} />);

describe('Markdown', () => {
  it('draws headings, lists, code and emphasis', () => {
    const out = html(
      '## Title\n- one\n- two\n\nUse `useState` and **bold**.\n```\nconst a = 1;\n```',
    );
    expect(out).toContain('<h3');
    expect(out).toContain('<li>one</li>');
    expect(out).toContain('<strong');
    expect(out).toContain('const a = 1;');
  });

  it('never turns author text into markup', () => {
    const out = html('<script>alert(1)</script> and <img src=x onerror=alert(1)>');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;script&gt;');
  });

  it('links only to web addresses, in a new tab, without sending the referrer', () => {
    const ok = html('[docs](https://react.dev/learn)');
    expect(ok).toContain('href="https://react.dev/learn"');
    expect(ok).toContain('rel="noopener noreferrer"');

    for (const bad of ['[x](javascript:alert(1))', '[x](data:text/html,hi)', '[x](//evil.test)']) {
      expect(html(bad)).not.toContain('<a ');
    }
  });
});
