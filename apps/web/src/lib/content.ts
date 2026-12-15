import { academyCourses, formatNaira, lengthLabel } from './academy';

/**
 * Copy for the portfolio. Testimonials, course prices and cohort dates are sample values:
 * replace them with real ones before the site goes live.
 */
export const stack = [
  'TypeScript',
  'React',
  'Next.js',
  'Node.js',
  'Express',
  'MongoDB',
  'Tailwind CSS',
  'Docker',
  'Figma',
];

/** The three courses on the portfolio home page. They come from the academy catalogue. */
export const courses = academyCourses.slice(0, 3).map((course) => ({
  format: course.format,
  level: course.level,
  title: course.title,
  summary: course.summary,
  price: formatNaira(course.priceNgn),
  length: lengthLabel(course),
}));
export const cohort = {
  title: 'Full-Stack Web Development, live cohort',
  starts: 'Next cohort starts 1 February 2027',
  seats: '20 seats available',
};

export const services = [
  {
    title: 'Web applications',
    text: 'Dashboards, SaaS products and internal tools, designed and built end to end.',
  },
  {
    title: 'Websites that convert',
    text: 'Fast, mobile-first sites with payments, bookings and content you can edit.',
  },
  {
    title: 'Team training',
    text: 'Workshops and mentorship for teams through NexaTech Institute.',
  },
];

export const testimonials = [
  {
    quote:
      'The booking system replaced our paper diary and endless phone calls. Customers now pick a slot themselves, and we spend that time teaching.',
    name: 'Tunde Bakare',
    role: 'Owner, a driving school',
    accent: 'lime',
  },
  {
    quote:
      'I joined knowing only a little HTML. By the end I had deployed three projects and could explain every line of them in an interview.',
    name: 'Chiamaka Eze',
    role: 'NexaTech graduate',
    accent: 'violet',
  },
] as const;
