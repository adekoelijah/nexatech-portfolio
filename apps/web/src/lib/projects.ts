/**
 * Projects and their case studies. Facts come from the public repositories; keep them that
 * way, and only add a `demo` link after checking that it loads.
 */
export const categories = ['Web app', 'Mobile', 'Open source', 'Teaching'] as const;

export type Category = (typeof categories)[number];

export type CoverColor = 'lime' | 'violet' | 'teal' | 'brown' | 'surface';

export interface Project {
  slug: string;
  repo: string;
  /** The deployed site, when there is one. */
  demo?: string;
  title: string;
  summary: string;
  category: Category;
  year: number;
  tags: string[];
  color: CoverColor;
  /** A real screenshot, used as the case study hero when there is one. */
  screenshot?: { src: string; alt: string };
  caseStudy: {
    role: string;
    timeline: string;
    problem: string;
    /** Three boxes, read left to right. The middle one is highlighted. */
    architecture: [string, string, string];
    features: [Feature, Feature, Feature];
    results: [Result, Result, Result];
    learned: string;
  };
}

interface Feature {
  title: string;
  text: string;
}

interface Result {
  value: string;
  label: string;
}

/** The first three are featured on the home page. */
export const projects: Project[] = [
  {
    slug: 'smartbudget',
    repo: 'smartbudget',
    title: 'SmartBudget',
    summary:
      'A budgeting app for recording income and spending in naira, setting limits and saving towards goals.',
    category: 'Web app',
    year: 2026,
    tags: ['React', 'Express', 'MongoDB', 'Tailwind CSS'],
    color: 'lime',
    screenshot: {
      src: '/images/projects/smartbudget-dashboard.jpg',
      alt: 'SmartBudget dashboard showing balance, income, expenses, cash flow and spending by category, with sample data',
    },
    caseStudy: {
      role: 'Full-stack developer',
      timeline: 'May – December 2026',
      problem:
        'Money arrives by salary, transfer or cash, and it is hard to say where it went. SmartBudget keeps the record: what came in, what went out, what is left in each budget and how much to set aside for a goal. It records money and never holds or moves it, so it needs no bank login.',
      architecture: ['React + Vite client', 'Express REST API', 'MongoDB'],
      features: [
        {
          title: 'Dashboard and reports',
          text: 'Cash flow and spending by category for any period, with CSV and PDF export.',
        },
        {
          title: 'Smart Save',
          text: 'Savings goals, challenges, forecasts and insights, with a history that survives undoing an entry.',
        },
        {
          title: 'Account security',
          text: 'Email verification, password reset, Google sign-in, lockout after repeated failures and signing out other devices.',
        },
      ],
      results: [
        { value: '19', label: 'API route modules' },
        { value: '16', label: 'data models' },
        { value: '20+', label: 'backend test files, run in CI' },
      ],
      learned:
        'Money features are about trust. The interface has to be exact about what a number means, such as a recorded balance not being a bank balance, and the tests have to prove that one user can never see another user’s records.',
    },
  },
  {
    slug: 'driving-school',
    screenshot: {
      src: '/images/projects/driving-school-snapshot.jpg',
      alt: 'Home page of the driving school site: a bold headline, two buttons and photos of learner drivers',
    },
    repo: 'driving-school',
    demo: 'https://adekoelijah.github.io/driving-school/',
    title: 'Driving School',
    summary:
      'A multi-page website for a driving school, with programmes, packages, gallery and FAQs.',
    category: 'Web app',
    year: 2025,
    tags: ['HTML', 'CSS', 'JavaScript'],
    color: 'violet',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'August 2025',
      problem:
        'Someone choosing a driving school wants to know what is taught, how lessons progress and which package fits, before they pick up the phone. The site answers those questions in that order.',
      architecture: ['Browser', 'HTML, CSS and JavaScript pages', 'GitHub Pages'],
      features: [
        { title: 'Programmes', text: 'A page that sets out the different programmes on offer.' },
        {
          title: 'Steps and packages',
          text: 'The path to progress in three steps, followed by a choice of packages.',
        },
        {
          title: 'Trust builders',
          text: 'Testimonials, a gallery, FAQs and a contact page.',
        },
      ],
      results: [
        { value: '6', label: 'pages' },
        { value: '3', label: 'steps in the learner journey' },
        { value: '0', label: 'frameworks' },
      ],
      learned:
        'Plain HTML and CSS go a long way for a content site. The work is mostly in ordering the information so a visitor finds their answer quickly.',
    },
  },
  {
    slug: 'crypto-chart',
    screenshot: {
      src: '/images/projects/crypto-chart-snapshot.jpg',
      alt: 'Crypto wallet dashboard with three payment cards, quick payment tags, a price chart and an investment list',
    },
    repo: 'crypto-chart',
    demo: 'https://adekoelijah.github.io/crypto-chart/',
    title: 'Crypto Chart',
    summary:
      'A responsive crypto investment wallet interface with overview, wallet and transaction screens.',
    category: 'Web app',
    year: 2025,
    tags: ['HTML', 'CSS', 'JavaScript'],
    color: 'teal',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'July 2025',
      problem:
        'A wallet has a lot of numbers competing for attention: holdings, payments, investments and recent activity. The aim was a layout where each has a clear place on any screen size.',
      architecture: ['Browser', 'HTML, CSS and JavaScript pages', 'GitHub Pages'],
      features: [
        {
          title: 'Overview',
          text: 'Holdings at a glance, with quick payment and investment actions.',
        },
        { title: 'Wallet', text: 'A dedicated screen for the wallet.' },
        { title: 'Transactions', text: 'Recent activity, with a full transaction screen.' },
      ],
      results: [
        { value: '3', label: 'screens' },
        { value: '0', label: 'frameworks' },
        { value: '1', label: 'responsive codebase' },
      ],
      learned:
        'Dense financial screens need a strict hierarchy. Deciding what a visitor should read first matters more than decoration. The figures shown are sample data.',
    },
  },
  {
    slug: 'mynewportfolio',
    screenshot: {
      src: '/images/projects/mynewportfolio-snapshot.jpg',
      alt: 'Home page of the portfolio: a dark layout with a greeting, an introduction, a Get In Touch button and a portrait',
    },
    repo: 'mynewportfolio',
    demo: 'https://adekoelijah.github.io/mynewportfolio/',
    title: 'mynewportfolio',
    summary: 'A personal portfolio in React, with projects, testimonials, gallery and FAQs.',
    category: 'Web app',
    year: 2025,
    tags: ['React', 'React Router', 'Swiper'],
    color: 'brown',
    caseStudy: {
      role: 'Designer and developer',
      timeline: 'June – August 2025',
      problem:
        'A CV lists skills. A portfolio has to show them, and let a visitor see projects, read what others said and get in touch without hunting.',
      architecture: ['Browser', 'React single-page app', 'Vercel'],
      features: [
        { title: 'Project gallery', text: 'Projects and a gallery that can be filtered.' },
        { title: 'Testimonials', text: 'A swipeable carousel that works with touch.' },
        { title: 'CV and contact', text: 'A downloadable CV and a contact section.' },
      ],
      results: [
        { value: '9', label: 'interface components' },
        { value: '1', label: 'downloadable CV' },
        { value: 'Live', label: 'on GitHub Pages' },
      ],
      learned:
        'Splitting a page into small components made it much easier to change one section without breaking the others.',
    },
  },
  {
    slug: 'school-blog',
    screenshot: {
      src: '/images/projects/school-blog-snapshot.jpg',
      alt: 'Faculty blog home page: a featured post and a row of post cards on a dark purple layout',
    },
    repo: 'school_blog',
    demo: 'https://school-blog-red.vercel.app',
    title: 'School Blog',
    summary:
      'A faculty blog front end with public pages and admin screens for posts, categories and users.',
    category: 'Open source',
    year: 2023,
    tags: ['HTML', 'CSS', 'JavaScript'],
    color: 'violet',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'September 2023',
      problem:
        'A faculty needs somewhere to publish news, and the people running it need screens to manage what gets published.',
      architecture: ['Browser', 'Public and admin pages', 'Vercel'],
      features: [
        { title: 'Reading', text: 'Blog, category and single post pages.' },
        { title: 'Publishing', text: 'Screens to add, edit and manage posts and categories.' },
        { title: 'People', text: 'Sign in, sign up and user management screens.' },
      ],
      results: [
        { value: '18', label: 'pages' },
        { value: '3', label: 'things to manage: posts, categories, users' },
        { value: '0', label: 'frameworks' },
      ],
      learned:
        'Designing the admin side shows how much of a content product the reader never sees. This version is the interface only; a backend would be the next step.',
    },
  },
  {
    slug: 'edu',
    screenshot: {
      src: '/images/projects/edu-snapshot.jpg',
      alt: 'Education site home page: a headline, a Get Started button and a row of course categories',
    },
    repo: 'edu',
    demo: 'https://edu-cyan-alpha.vercel.app',
    title: 'Edu',
    summary:
      'A responsive education website with course categories, popular courses, FAQs and testimonials.',
    category: 'Web app',
    year: 2025,
    tags: ['HTML', 'CSS', 'JavaScript'],
    color: 'teal',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'June 2025',
      problem:
        'A learner browsing courses on a phone needs to find a subject, judge it and get questions answered without pinching and zooming.',
      architecture: ['Browser', 'HTML, CSS and JavaScript pages', 'Vercel'],
      features: [
        { title: 'Course discovery', text: 'Categories and popular courses up front.' },
        { title: 'Answers', text: 'A frequently asked questions section.' },
        { title: 'Social proof', text: 'Student testimonials.' },
      ],
      results: [
        { value: '4', label: 'pages' },
        { value: '1', label: 'responsive layout for phone to desktop' },
        { value: '0', label: 'frameworks' },
      ],
      learned: 'Starting from the small screen keeps a course catalogue readable as it grows.',
    },
  },
  {
    slug: 'hospital',
    screenshot: {
      src: '/images/projects/hospital-snapshot.jpg',
      alt: 'Hospital website home page: a purple to blue gradient, the headline "Complete health solution for everyone" and an illustration of three doctors',
    },
    repo: 'hospital',
    demo: 'https://adekoelijah.github.io/hospital/',
    title: 'Hospital',
    summary:
      'A single-page hospital website with services, specialists, testimonials and an appointment call to action.',
    category: 'Web app',
    year: 2025,
    tags: ['HTML', 'SASS', 'JavaScript'],
    color: 'violet',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'June 2025',
      problem:
        'Patients looking for a hospital online want to know what it treats, who they will see and how to book, without searching for it. The page puts those three answers in one scroll, with an appointment button always within reach.',
      architecture: ['Browser', 'HTML, SASS and JavaScript page', 'GitHub Pages'],
      features: [
        {
          title: 'Appointment call to action',
          text: 'A "Make Appointment" button in the header and the hero.',
        },
        {
          title: 'Services and specialists',
          text: 'Sections that show what the hospital offers and the people who provide it.',
        },
        {
          title: 'Testimonials',
          text: 'Patient feedback to build trust before booking.',
        },
      ],
      results: [
        { value: '10', label: 'SASS partials, one per section or concern' },
        { value: '1', label: 'responsive page' },
        { value: 'Live', label: 'on GitHub Pages' },
      ],
      learned:
        'Splitting the styles into SASS partials for the header, nav, services, specialists and testimonials kept each section easy to change on its own.',
    },
  },
  {
    slug: 'react-trainings',
    repo: 'react-trainings',
    demo: 'https://adekoelijah.github.io/react-trainings/',
    title: 'React Trainings',
    summary:
      'A multi-page React website for a training business, with programmes, values, trainers, plans and FAQs.',
    category: 'Web app',
    year: 2023,
    tags: ['React', 'React Router', 'CSS'],
    color: 'teal',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'September 2023',
      problem:
        'A training business has to explain what it offers, who teaches it and what it costs, then make it easy to get in touch. Each of those gets its own page and a shared navigation.',
      architecture: ['Browser', 'React app with React Router', 'GitHub Pages'],
      features: [
        {
          title: 'Seven routes',
          text: 'Home, about, gallery, plans, trainers, contact and a not-found page, all behind one navbar.',
        },
        {
          title: 'Reusable sections',
          text: 'Programmes, values, trainers, FAQs and testimonials are separate components fed from one data file.',
        },
        { title: 'Shared layout', text: 'One navbar and footer wrap every page.' },
      ],
      results: [
        { value: '7', label: 'routes' },
        { value: '13', label: 'components' },
        { value: '1', label: 'shared data file' },
      ],
      learned:
        'Routing on GitHub Pages needs the repository name as the router basename. Without it the app cannot match its own home page and shows the not-found view. That is the first fix to make on this project.',
    },
  },
];

export function findProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}
