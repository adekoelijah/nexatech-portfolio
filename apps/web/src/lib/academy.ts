import type { Preview } from '@/components/academy/CoursePreview';
import type { CoverColor } from './projects';

/**
 * Academy content: tracks, the course catalogue, search and the home page copy.
 */
export const TRACKS = [
  { slug: 'frontend', name: 'Frontend', icon: 'Code', tint: 'bg-coverLime text-lime' },
  { slug: 'backend', name: 'Backend', icon: 'Braces', tint: 'bg-violetSurface text-violet' },
  { slug: 'ui-ux', name: 'UI/UX design', icon: 'Palette', tint: 'bg-coverBrown text-warning' },
  { slug: 'data', name: 'Data and Python', icon: 'Database', tint: 'bg-coverTeal text-info' },
  { slug: 'mobile', name: 'Mobile apps', icon: 'Smartphone', tint: 'bg-coverLime text-lime' },
  { slug: 'cloud', name: 'Cloud and DevOps', icon: 'Cloud', tint: 'bg-violetSurface text-violet' },
] as const;

export type TrackSlug = (typeof TRACKS)[number]['slug'];

export type CourseFormat = 'Live cohort' | 'Self-paced';
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AcademyCourse {
  slug: string;
  title: string;
  summary: string;
  format: CourseFormat;
  level: CourseLevel;
  weeks: number;
  /** Price in naira. 0 means free. */
  priceNgn: number;
  /** ISO date of the next cohort. Null for self-paced courses and unscheduled cohorts. */
  startsOn: string | null;
  instructor: string;
  tracks: TrackSlug[];
  color: CoverColor;
  /** Words people search for that are not in the title. */
  keywords: string[];
  /** What learners build, and an original drawing of it for the card. */
  project: string;
  preview: Preview;
  featured: boolean;
  outcomes: string[];
  modules: { title: string; lessons: string[] }[];
}

export const formatNaira = (amount: number) =>
  amount === 0 ? 'Free' : `₦${amount.toLocaleString('en-NG')}`;

export const lengthLabel = (course: AcademyCourse) =>
  `${course.weeks} ${course.weeks === 1 ? 'week' : 'weeks'}`;

export function startsLabel(course: AcademyCourse) {
  if (course.format === 'Self-paced') return 'Start any time';
  if (!course.startsOn) return 'Dates soon';
  const date = new Date(`${course.startsOn}T00:00:00Z`);
  return `Starts ${date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })}`;
}

export { academyCourses } from './course-catalogue';
import { academyCourses } from './course-catalogue';

export function findCourse(slug: string) {
  return academyCourses.find((course) => course.slug === slug);
}

export function courseCount(track: TrackSlug) {
  return academyCourses.filter((course) => course.tracks.includes(track)).length;
}

export const LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const SORTS = [
  { value: 'soonest', label: 'Starting soonest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'title', label: 'Title: A to Z' },
] as const;
export type SortValue = (typeof SORTS)[number]['value'];

export const PRICES = [
  { value: 'any', label: 'Any price' },
  { value: 'free', label: 'Free' },
  { value: 'under100', label: 'Under ₦100,000' },
  { value: 'paid', label: 'Paid' },
] as const;

export const FORMATS = [
  { value: 'live', label: 'Live cohort' },
  { value: 'self', label: 'Self-paced' },
  { value: 'free', label: 'Free' },
] as const;

export const PAGE_SIZE = 12;

export interface CatalogueQuery {
  q: string;
  tracks: TrackSlug[];
  levels: CourseLevel[];
  price: (typeof PRICES)[number]['value'];
  format: '' | (typeof FORMATS)[number]['value'];
  sort: SortValue;
  page: number;
}

type Raw = Record<string, string | string[] | undefined>;
const many = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value : value ? [value] : []).flatMap((v) => v.split(','));
const one = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? '';

/** Reads the URL into a safe query. Unknown values are ignored, never trusted. */
export function parseQuery(raw: Raw): CatalogueQuery {
  const trackSlugs: string[] = TRACKS.map((t) => t.slug);
  const price = one(raw.price);
  const format = one(raw.format);
  const sort = one(raw.sort);
  const page = Number.parseInt(one(raw.page), 10);
  return {
    q: one(raw.q).trim().slice(0, 80),
    tracks: many(raw.track).filter((v): v is TrackSlug => trackSlugs.includes(v)),
    levels: many(raw.level).filter((v): v is CourseLevel => (LEVELS as string[]).includes(v)),
    price: PRICES.find((p) => p.value === price)?.value ?? 'any',
    format: FORMATS.find((f) => f.value === format)?.value ?? '',
    sort: SORTS.find((s) => s.value === sort)?.value ?? 'soonest',
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

export function searchCourses(query: CatalogueQuery) {
  const needle = query.q.toLowerCase();
  const matches = academyCourses.filter((course) => {
    if (needle) {
      const haystack = [
        course.title,
        course.summary,
        ...course.keywords,
        ...course.tracks.map((slug) => TRACKS.find((t) => t.slug === slug)?.name ?? ''),
      ]
        .join(' ')
        .toLowerCase();
      if (!needle.split(/\s+/).every((word) => haystack.includes(word))) return false;
    }
    if (query.tracks.length && !query.tracks.some((t) => course.tracks.includes(t))) return false;
    if (query.levels.length && !query.levels.includes(course.level)) return false;
    if (query.price === 'free' && course.priceNgn !== 0) return false;
    if (query.price === 'paid' && course.priceNgn === 0) return false;
    if (query.price === 'under100' && course.priceNgn >= 100000) return false;
    if (query.format === 'live' && course.format !== 'Live cohort') return false;
    if (query.format === 'self' && course.format !== 'Self-paced') return false;
    if (query.format === 'free' && course.priceNgn !== 0) return false;
    return true;
  });

  const start = (course: AcademyCourse) =>
    course.startsOn ? Date.parse(course.startsOn) : Number.POSITIVE_INFINITY;
  const sorted = [...matches].sort((a, b) => {
    switch (query.sort) {
      case 'price-asc':
        return a.priceNgn - b.priceNgn;
      case 'price-desc':
        return b.priceNgn - a.priceNgn;
      case 'title':
        return a.title.localeCompare(b.title);
      default:
        // Dated cohorts first, then self-paced and unscheduled courses by title.
        return start(a) === start(b) ? 0 : start(a) - start(b);
    }
  });

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  return {
    total: sorted.length,
    pages,
    page,
    items: sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  };
}

/** The URL for a query, leaving out anything that is still at its default. */
export function queryString(query: Partial<CatalogueQuery>) {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  query.tracks?.forEach((t) => params.append('track', t));
  query.levels?.forEach((l) => params.append('level', l));
  if (query.price && query.price !== 'any') params.set('price', query.price);
  if (query.format) params.set('format', query.format);
  if (query.sort && query.sort !== 'soonest') params.set('sort', query.sort);
  if (query.page && query.page > 1) params.set('page', String(query.page));
  const text = params.toString();
  return text ? `?${text}` : '';
}
export const POPULAR = ['React', 'Node.js', 'UI/UX design', 'Python'];

export const STEPS = [
  {
    title: 'Enroll and pay securely',
    text: 'Pay by card, bank transfer or USSD through Paystack. Access opens right away.',
  },
  {
    title: 'Learn live, inside the app',
    text: 'Join classes with one click. No Zoom links. Replays are saved to your course.',
  },
  {
    title: 'Ship projects, get certified',
    text: 'Instructors review your projects. Finish the course to earn a verifiable certificate.',
  },
];

export const FAQ = [
  {
    question: 'Do I need any experience to start?',
    answer:
      'No. Beginner courses start from zero; each course page lists what you need to know first.',
  },
  {
    question: 'How do live classes work?',
    answer:
      'You join from your dashboard with one click, inside the app. Classes are recorded, and the replay is saved to your course so you can catch up if you miss one.',
  },
  {
    question: 'How can I pay?',
    answer:
      'Pay by card, bank transfer or USSD through Paystack. Your access opens as soon as the payment is confirmed.',
  },
  {
    question: 'Can I get a refund?',
    answer: 'The refund terms are shown on the checkout page for each course, before you pay.',
  },
];
