import Link from 'next/link';

import { site, socialLinks } from '@/lib/site';

import { Logo } from './Logo';

const COLUMNS = [
  {
    title: 'Portfolio',
    links: [
      { href: '/projects', label: 'Work' },
      { href: '/#about', label: 'About' },
      { href: '/#writing', label: 'Writing' },
      { href: '/#contact', label: 'Contact' },
    ],
  },
  {
    title: 'Institute',
    links: [
      { href: '/#academy', label: 'Courses' },
      { href: '/signup?intent=teach', label: 'Teach with us' },
      { href: '/signup', label: 'Create account' },
      { href: '/login', label: 'Sign in' },
    ],
  },
];

const LINK =
  'inline-flex min-h-11 items-center rounded-input text-sm text-textMuted hover:text-text';

export function Footer() {
  return (
    <footer className="mt-12 border-t border-line bg-surface2">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo variant="portfolio" />
          <p className="mt-3 max-w-xs text-sm text-textMuted">
            Software that works, and practical courses that teach you to build it.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="font-sans text-sm font-semibold tracking-normal">{column.title}</h2>
            <ul className="mt-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <h2 className="font-sans text-sm font-semibold tracking-normal">Connect</h2>
          <ul className="mt-2">
            {socialLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href} className={LINK} rel="noreferrer" target="_blank">
                  {link.label}
                </a>
              </li>
            ))}
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className={LINK}>
                  Email
                </a>
              </li>
            )}
            <li className="text-sm text-textMuted">{site.city}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-textMuted">
          © {new Date().getFullYear()} NexaTech Institute. Built by {site.name}. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
}
