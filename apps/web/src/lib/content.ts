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

export const courses = [
  {
    format: 'Live cohort',
    level: 'Beginner',
    title: 'Frontend Development with React',
    summary: 'HTML, CSS, JavaScript and React. Build and deploy three portfolio projects.',
    price: '₦120,000',
    length: '12 weeks',
  },
  {
    format: 'Self-paced',
    level: 'Intermediate',
    title: 'Backend with Node.js and MongoDB',
    summary: 'APIs, databases, authentication and payments, taught through one real product.',
    price: '₦85,000',
    length: '8 weeks',
  },
  {
    format: 'Live cohort',
    level: 'Bootcamp',
    title: 'Full-Stack Web Development',
    summary:
      'From first line of code to a shipped product, with weekly live classes and code reviews.',
    price: '₦250,000',
    length: '24 weeks',
  },
];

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

export const articles = [
  { title: 'How I designed the data model for Smartbudget', tag: 'Databases' },
  { title: 'Split payments with Paystack subaccounts in Next.js', tag: 'Payments' },
  { title: 'Designing mobile-first for learners on 4G', tag: 'UX' },
];
