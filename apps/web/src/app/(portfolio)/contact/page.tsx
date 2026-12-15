import { CONTACT_KINDS } from '@nexatech/shared';
import type { Metadata } from 'next';

import { ContactForm } from '@/components/portfolio/ContactForm';
import { contactChannels, site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Contact',
  description: `Start a project with ${site.name}, ask about team training or NexaTech Institute courses.`,
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  const initialKind = CONTACT_KINDS.find((option) => option === kind);
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:py-24 lg:grid-cols-[5fr_6fr]">
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-widest text-lime uppercase">Contact</p>
        <h1 className="mt-4 text-[2.75rem] font-bold sm:text-6xl md:text-7xl">
          Let&apos;s build something.
        </h1>
        <p className="mt-6 max-w-md text-lg text-textMuted">
          Tell me about your project, a training request for your team, or a question about NexaTech
          courses.
        </p>

        <ul className="mt-10 border-t border-line">
          {contactChannels.map((channel) => (
            <li key={channel.label} className="border-b border-line">
              <a
                href={channel.href}
                {...(channel.href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}
                className="flex min-h-16 items-center justify-between gap-4 py-3 hover:text-lime"
              >
                <span className="min-w-0">
                  <span className="block text-sm text-textMuted">{channel.label}</span>
                  <span className="block truncate font-medium">{channel.value}</span>
                </span>
                <span aria-hidden>↗</span>
              </a>
            </li>
          ))}
        </ul>

        {site.replyTime && (
          <p className="mt-6 flex items-center gap-3 text-textMuted">
            <span aria-hidden className="size-2 rounded-pill bg-lime" />
            Usually replies within {site.replyTime}
          </p>
        )}
      </div>

      <div className="min-w-0 self-start rounded-panel border border-line bg-surface p-6 md:p-10">
        <ContactForm initialKind={initialKind} />
      </div>
    </div>
  );
}
