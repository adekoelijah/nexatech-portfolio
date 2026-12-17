/**
 * Lesson notes, resources and the quiz for the sample courses, so the lesson player has something
 * to show in development. Safe to run again. Lessons without an entry here simply show no notes.
 */
import type { ResourceKind } from '@nexatech/shared';
import { Course } from '../src/modules/catalog/course.model.js';
import { LessonContent } from '../src/modules/learning/lessonContent.model.js';

interface Entry {
  body: string;
  resources?: { label: string; url: string; kind?: ResourceKind }[];
  quiz?: { prompt: string; options: string[]; answerIndex: number }[];
}

const mdn = (label: string, path: string) => ({
  label,
  url: `https://developer.mozilla.org/en-US/docs/${path}`,
});

/** A short clip for trying the player in development. A real course uses Bunny Stream. */
const SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const WITH_VIDEO = new Set(['Components and props', 'State and hooks', 'Semantic HTML']);

const CONTENT: Record<string, Entry> = {
  'Semantic HTML': {
    body: [
      'Semantic HTML says what each part of a page *is*, not only how it looks. Browsers, search engines and screen readers all rely on it.',
      '## In this lesson',
      '- Choosing `header`, `nav`, `main`, `section`, `article` and `footer`',
      '- Using one `h1` and headings in order',
      '- Why a `button` is not a `div` with a click handler',
    ].join('\n'),
    resources: [mdn('HTML elements reference', 'Web/HTML/Element')],
  },
  'Flexbox and grid': {
    body: [
      'Flexbox lays items out along one line. Grid lays them out in rows and columns at once. Most pages use both.',
      '## Rule of thumb',
      '- One direction, content decides the size: **flexbox**',
      '- Two directions, the layout decides the size: **grid**',
      '```css',
      '.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; }',
      '```',
    ].join('\n'),
    resources: [mdn('CSS grid layout', 'Web/CSS/CSS_grid_layout')],
  },
  'Components and props': {
    body: [
      'A component is a function that returns UI. Props are its inputs, and they only flow downward.',
      '```tsx',
      'function Greeting({ name }: { name: string }) {',
      '  return <h1>Hello, {name}</h1>;',
      '}',
      '```',
      '## Try it',
      '- Split a page you built into three components',
      '- Pass each one only the props it needs',
    ].join('\n'),
    resources: [
      { label: 'React: your first component', url: 'https://react.dev/learn/your-first-component' },
    ],
  },
  'State and hooks': {
    body: [
      'State is what a component remembers between renders. `useState` gives you the value and a function to change it.',
      '```tsx',
      'const [count, setCount] = useState(0);',
      '```',
      '## In this lesson',
      '- Updating state from an event',
      '- Why you never change state directly',
      '- Running side effects with `useEffect`, and when you do not need it',
    ].join('\n'),
    resources: [
      {
        label: 'React: state, a component’s memory',
        url: 'https://react.dev/learn/state-a-components-memory',
      },
      {
        label: 'You might not need an effect',
        url: 'https://react.dev/learn/you-might-not-need-an-effect',
      },
    ],
  },
  'Forms and routing': {
    body: [
      'Build a signup form that checks the email and password as the user types, and shows clear error messages.',
      '## Requirements',
      '- Controlled inputs with `useState`',
      '- Errors shown only after a field has been touched',
      '- The submit button stays disabled until the form is valid',
      '- A link back to the home page using your router',
      '## How to hand in',
      'Push your work to a public GitHub repository and submit the link. A live demo link is optional.',
    ].join('\n'),
    resources: [
      {
        label: 'React: reacting to input with state',
        url: 'https://react.dev/learn/reacting-to-input-with-state',
      },
    ],
  },
  'Deploying to Vercel': {
    body: 'Check what you know about shipping a front-end project. You need 70% or more to pass, and you can try again.',
    quiz: [
      {
        prompt: 'Where should an API secret live in a deployed app?',
        options: [
          'In an environment variable on the server',
          'In a file committed to the repository',
          'In the page’s JavaScript, so the browser can use it',
          'In the README, so the team can find it',
        ],
        answerIndex: 0,
      },
      {
        prompt: 'What does a preview deployment give you?',
        options: [
          'A copy of the production database',
          'A unique URL for every branch or pull request',
          'Free hosting for ever',
          'A faster build',
        ],
        answerIndex: 1,
      },
      {
        prompt:
          'A build fails on the host but works on your computer. What is the best first step?',
        options: [
          'Re-run it until it passes',
          'Delete the lockfile',
          'Read the build log for the first error',
          'Switch hosting providers',
        ],
        answerIndex: 2,
      },
      {
        prompt: 'Which environment variables may be exposed to the browser in Next.js?',
        options: [
          'All of them',
          'Only those starting with NEXT_PUBLIC_',
          'None',
          'Only those in .env.local',
        ],
        answerIndex: 1,
      },
    ],
  },
  'Elements and attributes': {
    body: 'Elements are the building blocks of a page, and attributes configure them. Open any page, inspect it, and name five elements and one attribute on each.',
    resources: [mdn('HTML attributes', 'Web/HTML/Attributes')],
  },
};

/** Writes content for every lesson of the sample courses that has an entry above. */
export async function seedLessonContent(): Promise<void> {
  const courses = await Course.find({ status: 'PUBLISHED' });
  for (const course of courses) {
    let changed = false;
    for (const module of course.modules) {
      for (const lesson of module.lessons) {
        const entry = CONTENT[lesson.title];
        if (!entry) continue;
        if (WITH_VIDEO.has(lesson.title) && !lesson.videoId) {
          lesson.videoId = SAMPLE_VIDEO;
          changed = true;
        }
        await LessonContent.updateOne(
          { lessonId: lesson._id },
          {
            $set: {
              courseId: course._id,
              body: entry.body,
              resources: (entry.resources ?? []).map((r) => ({ kind: 'LINK', ...r })),
              ...(entry.quiz && { quiz: { questions: entry.quiz } }),
            },
          },
          { upsert: true },
        );
      }
    }
    if (changed) await course.save();
  }
}
