import { Calendar, ClipboardCheck, Users, Video, type LucideIcon } from 'lucide-react';

/** Copy for the Teach on NexaTech page. Keep claims here to things the platform really does. */

export const TEACH_FACTS = [
  { value: '5 days', label: 'to hear back on your application' },
  { value: 'Split', label: 'payments through Paystack, no invoices' },
  { value: 'Live', label: 'classes inside the app, recorded for replay' },
] as const;

export interface Perk {
  icon: LucideIcon;
  title: string;
  body: string;
}

export const TEACH_PERKS: Perk[] = [
  {
    icon: Video,
    title: 'A classroom built in',
    body: 'Live video, chat, raised hands and recordings are part of the platform. No tools to stitch together.',
  },
  {
    icon: Users,
    title: 'Learners who show up',
    body: 'Small cohorts and project reviews mean learners finish, and finishing learners tell their friends.',
  },
  {
    icon: ClipboardCheck,
    title: 'Paid automatically',
    body: 'Each enrolment is split at payment time and sent to your bank account. You never chase an invoice.',
  },
  {
    icon: Calendar,
    title: 'Teach on your schedule',
    body: 'Pick your class times and cohort size. We handle reminders, replays and certificates.',
  },
];

export const TEACH_PROCESS = [
  { title: 'You apply', body: 'Tell us about your work and the course you would like to teach.' },
  {
    title: 'We review',
    body: 'We watch your sample and read your idea. You hear back within 5 working days.',
  },
  {
    title: 'A short call',
    body: 'If it is a fit, we talk through the course outline and agree your share.',
  },
  {
    title: 'You publish',
    body: 'Build the course in the instructor dashboard. We review it, then it goes live.',
  },
] as const;

export const TEACH_LOOKING_FOR = [
  'You have shipped real work you can show, such as a product, a client project or open source.',
  'You can explain a hard idea simply, in writing or on video.',
  'You can commit to a cohort: a few live classes a week and project reviews.',
  'You are happy for learners to see your portfolio link next to your course.',
] as const;

export const TEACH_FAQ = [
  {
    question: 'Do I need teaching experience?',
    answer:
      'No. We care more about the work you have shipped and how clearly you explain it. The sample video is how we judge that.',
  },
  {
    question: 'How and when do I get paid?',
    answer:
      'Payments are split automatically at the moment a learner enrols, and your share goes to the bank account you give us. We agree your share with you on the call, before you publish anything.',
  },
  {
    question: 'Who owns my course?',
    answer:
      'You do. We host and sell it on NexaTech Institute, and the instructor terms set out the licence in plain language.',
  },
  {
    question: 'How long does the review take?',
    answer:
      'We reply within 5 working days. If you are approved, we book a short call and set up your instructor account.',
  },
  {
    question: 'Can I teach both live and self-paced?',
    answer:
      'Yes. Most instructors start with a live cohort, then turn the recordings into a self-paced version.',
  },
] as const;
