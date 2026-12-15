/**
 * Blog posts. Each one is typed content, so a typo fails the build instead of the page.
 * To publish, add an object here (newest first). The index, RSS feed and sitemap update themselves.
 */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'code'; lang: string; code: string };

export interface Post {
  slug: string;
  title: string;
  summary: string;
  tag: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  body: Block[];
}

export const posts: Post[] = [
  {
    slug: 'how-the-work-page-filters-without-a-server',
    title: 'How the Work page filters without a server round trip',
    summary:
      'Filter pills that update the URL, keep every project in the server HTML and still work when you share the link.',
    tag: 'Next.js',
    date: '2026-12-15',
    body: [
      {
        type: 'p',
        text: 'The Work page on this site has filter pills: All, Web app, Mobile, Open source, Teaching. I wanted three things from them. A visitor can share a filtered link. Search engines see every project. And clicking a pill is instant.',
      },
      { type: 'h2', text: 'Keep the state in the URL' },
      {
        type: 'p',
        text: 'The selected filter lives in `?type=` and nowhere else. There is no separate piece of React state to fall out of step with the address bar. The component reads the query string, filters an array that is already in the page, and renders.',
      },
      {
        type: 'code',
        lang: 'tsx',
        code: `const type = useSearchParams().get('type');
const active = categories.find((c) => toParam(c) === type);

const select = (category?: Category) => {
  const query = category ? \`?type=\${toParam(category)}\` : '';
  window.history.replaceState(null, '', \`\${window.location.pathname}\${query}\`);
};`,
      },
      {
        type: 'p',
        text: 'Next.js keeps `useSearchParams` in step with the History API, so calling `replaceState` re-renders the grid with no network request. I use `replaceState` rather than `pushState` so that ten clicks on pills do not leave ten entries in the back button history.',
      },
      { type: 'h2', text: 'Render everything first' },
      {
        type: 'p',
        text: 'A component that reads search parameters has to sit inside a `Suspense` boundary. The fallback I give it is the full, unfiltered grid. That means the server HTML contains every project card, so crawlers and visitors on slow connections see all the work before any JavaScript runs.',
      },
      { type: 'h2', text: 'Say what is empty' },
      {
        type: 'p',
        text: 'Not every category has projects. Instead of hiding the pill, the grid says "No mobile projects published yet." An honest empty state tells a visitor the filter works and the work does not exist yet, which is better than a page that looks broken.',
      },
      {
        type: 'ul',
        items: [
          'The URL is the single source of truth for the filter.',
          'The fallback is the complete page, not a spinner.',
          'Empty results get a sentence, not a blank space.',
        ],
      },
    ],
  },
  {
    slug: 'why-smartbudget-stores-money-as-kobo',
    title: 'Why SmartBudget stores every naira amount as kobo',
    summary:
      'Floating point cannot hold money. Here is the rule I use for storing, rounding and displaying naira.',
    tag: 'Databases',
    date: '2026-12-10',
    body: [
      {
        type: 'p',
        text: 'In SmartBudget, no stored amount is ever a decimal. Every value is an integer number of kobo, the smallest unit of the naira. ₦1,500.50 is stored as `150050`.',
      },
      { type: 'h2', text: 'The problem with decimals' },
      {
        type: 'p',
        text: 'JavaScript numbers are binary floating point. Many decimal fractions cannot be represented exactly, so sums drift in ways nobody expects.',
      },
      {
        type: 'code',
        lang: 'js',
        code: `0.1 + 0.2;        // 0.30000000000000004
19.99 * 100;      // 1998.9999999999998`,
      },
      {
        type: 'p',
        text: 'A budgeting app is a long chain of additions and subtractions. A rounding error of a fraction of a kobo is invisible once, and visible after a few hundred transactions, when a total no longer matches the list it came from.',
      },
      { type: 'h2', text: 'Integers in, formatting out' },
      {
        type: 'p',
        text: 'Amounts are converted to kobo at the edge, when the user types them, and converted back only to display. All arithmetic in between is integer arithmetic.',
      },
      {
        type: 'code',
        lang: 'ts',
        code: `const toKobo = (naira: number) => Math.round(naira * 100);

const formatNaira = (kobo: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(kobo / 100);`,
      },
      { type: 'h2', text: 'Decide how to round, and write it down' },
      {
        type: 'p',
        text: 'Division is where fractions come back. If a goal needs ₦100,000 in three months, the monthly amount is ₦33,333.33. The rule I follow depends on which way the number is used:',
      },
      {
        type: 'ul',
        items: [
          'An amount the user must save rounds up, so they never finish short. Here that is ₦33,334 a month.',
          'An amount shown as achieved rounds down, so the app never claims progress that has not happened.',
        ],
      },
      {
        type: 'p',
        text: 'Whichever rule you pick, put it in one function with a comment explaining why. Rounding decisions scattered through a codebase are how two screens end up showing different totals.',
      },
    ],
  },
  {
    slug: 'a-budgeting-app-should-record-money-not-move-it',
    title: 'A budgeting app should record money, not move it',
    summary:
      'SmartBudget never holds or debits money. That one decision shapes its security, its wording and its data.',
    tag: 'Product',
    date: '2026-12-02',
    body: [
      {
        type: 'p',
        text: 'The first decision I made about SmartBudget was about what it would not do. It does not hold your money, it does not debit your bank account, and it does not ask for your bank login. It keeps a record, and it does the sums.',
      },
      { type: 'h2', text: 'What that buys you' },
      {
        type: 'ul',
        items: [
          'Less to protect. There are no bank credentials to leak because the app never receives them.',
          'Less to promise. Nothing can go wrong with a payment the app never makes.',
          'Honest numbers. The dashboard calls the total a recorded balance and says it is not a bank balance, because it is not.',
        ],
      },
      { type: 'h2', text: 'How a saving goal works instead' },
      {
        type: 'p',
        text: 'A goal tells you how much you need to set aside to finish on time. You move the money yourself, in your own bank, then record it on the goal. If you take it out, you record that too.',
      },
      { type: 'h2', text: 'Undo without erasing' },
      {
        type: 'p',
        text: 'When someone reverses a savings entry, the app does not delete the original. It adds a reversing entry and keeps both. Financial records are append-only: a history that can be edited is a history nobody can trust, including the person who owns it.',
      },
      {
        type: 'quote',
        text: 'Write the "does not" list before the feature list. It is the part users read most carefully.',
      },
      {
        type: 'p',
        text: 'SmartBudget’s landing page has exactly such a list: it does not hold or invest your money, debit your account, ask for your bank login, or run saving plans on a timer. Every line on that page has to stay true of the code, and that constraint has kept the product honest.',
      },
    ],
  },
];

export function findPost(slug: string) {
  return posts.find((post) => post.slug === slug);
}

export const postTags = [...new Set(posts.map((post) => post.tag))];

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function textOf(block: Block): string {
  if (block.type === 'ul') return block.items.join(' ');
  return block.type === 'code' ? '' : block.text;
}

/** Whole minutes at 200 words a minute, never less than one. Code is not counted. */
export function readingMinutes(post: Post) {
  const words = post.body.map(textOf).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
