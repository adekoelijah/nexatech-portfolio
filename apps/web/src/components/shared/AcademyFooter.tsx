import Link from 'next/link';

import { site, socialLinks } from '@/lib/site';

import { Logo } from './Logo';

const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { href: '/courses', label: 'All courses' },
      { href: '/courses?format=live', label: 'Live classes' },
      { href: '/courses?format=free', label: 'Free courses' },
      { href: '/academy#how', label: 'How it works' },
    ],
  },
  {
    title: 'Teach',
    links: [
      { href: '/teach', label: 'Teach on NexaTech' },
      { href: '/contact?kind=TRAINING', label: 'Team training' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/', label: 'Portfolio' },
      { href: '/about', label: 'About' },
      { href: '/blog', label: 'Blog' },
      { href: '/contact', label: 'Contact' },
    ],
  },
];

const LINK =
  'inline-flex min-h-11 items-center rounded-input text-sm text-textMuted hover:text-text';

export function AcademyFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface2">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo variant="academy" />
          <p className="mt-4 max-w-xs text-sm text-textMuted">
            Live classes, real projects and certificates employers can verify. Learn from the work,
            not the slides.
          </p>
          <p className="mt-4 text-sm text-textMuted">{site.city}</p>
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
          <h2 className="font-sans text-sm font-semibold tracking-normal">Get in touch</h2>
          <ul className="mt-2">
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className={LINK}>
                  {site.email}
                </a>
              </li>
            )}
            {site.whatsapp && (
              <li>
                <a
                  href={`https://wa.me/${site.whatsapp}`}
                  className={LINK}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp
                </a>
              </li>
            )}
            {socialLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href} className={LINK} target="_blank" rel="noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-textMuted">© {new Date().getFullYear()} NexaTech Institute</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6">
            <Link href="/terms" className={LINK}>
              Terms
            </Link>
            <Link href="/privacy" className={LINK}>
              Privacy
            </Link>
            <Link href="/verify" className={LINK}>
              Verify a certificate
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
