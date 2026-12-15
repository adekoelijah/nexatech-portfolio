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
    repo: 'mynewportfolio',
    demo: 'https://mynewportfolio-alpha.vercel.app',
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
        { value: 'Live', label: 'on Vercel' },
      ],
      learned:
        'Splitting a page into small components made it much easier to change one section without breaking the others.',
    },
  },
  {
    slug: 'garden-restaurant',
    repo: 'garden-restaurant',
    demo: 'https://adekoelijah.github.io/garden-restaurant/',
    title: 'Garden Restaurant',
    summary: 'An online storefront for a restaurant, built as a set of React components.',
    category: 'Web app',
    year: 2025,
    tags: ['React', 'Swiper', 'React Icons'],
    color: 'surface',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'May – June 2025',
      problem:
        'A restaurant’s page has to make food look worth ordering and tell the story behind it, without burying the menu.',
      architecture: ['Browser', 'React single-page app', 'GitHub Pages'],
      features: [
        { title: 'Products', text: 'Dishes presented from a shared data file.' },
        {
          title: 'Story and partners',
          text: 'Sections that introduce the business and who it works with.',
        },
        { title: 'Sliders', text: 'Touch-friendly carousels built with Swiper.' },
      ],
      results: [
        { value: '7', label: 'page sections' },
        { value: '1', label: 'data file for content' },
        { value: 'Live', label: 'on GitHub Pages' },
      ],
      learned:
        'Keeping content in a data file, away from the markup, makes a menu quick to update.',
    },
  },
  {
    slug: 'school-blog',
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
    slug: 'react-trainers',
    repo: 'react-trainers',
    demo: 'https://adekoelijah.github.io/react-trainers/',
    title: 'React Trainers',
    summary: 'A front end for a fitness gym, with programmes, plans, trainers and a gallery.',
    category: 'Web app',
    year: 2023,
    tags: ['React', 'React Router', 'React Icons'],
    color: 'brown',
    caseStudy: {
      role: 'Frontend developer',
      timeline: 'September 2023',
      problem:
        'A gym has several things to sell at once: programmes, membership plans and its trainers. Each needs its own space.',
      architecture: ['Browser', 'React app', 'GitHub Pages'],
      features: [
        { title: 'Programmes and plans', text: 'Cards generated from a shared data file.' },
        { title: 'Trainers', text: 'A section that introduces the team.' },
        { title: 'Gallery and contact', text: 'Photos of the gym and a way to get in touch.' },
      ],
      results: [
        { value: '6', label: 'page views' },
        { value: '4', label: 'programme cards' },
        { value: '1', label: 'shared data file' },
      ],
      learned:
        'An early React project, still using sample copy. The next step is to put each page on its own route, because they currently render one after another.',
    },
  },
];

export function findProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}
