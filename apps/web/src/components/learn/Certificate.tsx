import type { CertificateDetails } from '@nexatech/shared';
import { Great_Vibes } from 'next/font/google';

import { certificateDate, LEVELS, SIGNATORY } from '@/lib/certificate';
import { cn } from '@/lib/utils';

const script = Great_Vibes({ subsets: ['latin'], weight: '400' });

/**
 * The certificate on paper, 1.414:1 like A4 landscape. Every size is a share of its own width, so
 * the screen, a phone and the printed PDF are the same drawing.
 */
export function Certificate({
  certificate,
  verifyUrl,
}: {
  certificate: CertificateDetails;
  verifyUrl: string;
}) {
  const { learnerName, courseTitle, serial, revoked } = certificate;
  const facts = [
    ['Level', LEVELS[certificate.level]],
    ['Lessons completed', String(certificate.lessonCount)],
    ...(certificate.hours > 0 ? [['Learning time', `${certificate.hours} hours`]] : []),
    ['Instructor', certificate.instructorName],
  ];

  return (
    <div data-certificate className="@container w-full">
      <article
        aria-label={`Certificate of completion for ${learnerName}`}
        className="relative flex aspect-[1.414] w-full flex-col overflow-hidden rounded-[1cqw] bg-paper pt-[6cqw] pr-[6cqw] pb-[5cqw] pl-[7.6cqw] text-paperInk"
      >
        <span aria-hidden className="absolute inset-y-0 left-0 w-[1.6cqw] bg-violet" />
        <span
          aria-hidden
          className="absolute -top-[9cqw] -right-[9cqw] size-[45cqw] rounded-full border-[4.5cqw] border-violet/15"
        />
        <span
          aria-hidden
          className="absolute inset-[2.2cqw] left-[3.8cqw] border border-paperInk/10"
        />

        <header className="relative flex items-start justify-between gap-[2cqw]">
          <div className="flex items-center gap-[1.2cqw]">
            <svg viewBox="0 0 34 34" aria-hidden className="size-[4.8cqw]">
              <rect width="34" height="34" rx="9" className="fill-bg" />
              <path
                d="M11 23V11l12 12V11"
                fill="none"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-lime"
              />
            </svg>
            <p className="font-display leading-none">
              <span className="block text-[2.3cqw] font-bold">NexaTech</span>
              <span className="mt-[0.4cqw] block font-sans text-[1.1cqw] tracking-[0.2em] text-paperMuted uppercase">
                Institute
              </span>
            </p>
          </div>
          <p className="font-mono text-[1.3cqw] text-paperMuted">No. {serial}</p>
        </header>

        <div className="relative mt-[7.5cqw]">
          <p className="text-[1.45cqw] tracking-[0.3em] text-paperMuted uppercase">
            Certificate of completion
          </p>
          <p
            className={cn(
              'mt-[1cqw] font-display leading-[1.1] font-bold [overflow-wrap:anywhere]',
              learnerName.length > 26 ? 'text-[4.4cqw]' : 'text-[6.4cqw]',
            )}
          >
            {learnerName}
          </p>
          <p className="mt-[1.4cqw] max-w-[66cqw] text-[1.9cqw] leading-[1.55]">
            has successfully completed <strong className="font-semibold">{courseTitle}</strong>,
            including all required lessons and coursework, at NexaTech Institute.
          </p>
          <dl className="mt-[2.6cqw] flex flex-wrap gap-x-[4cqw] gap-y-[1cqw]">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[1.05cqw] tracking-[0.18em] text-paperMuted uppercase">
                  {label}
                </dt>
                <dd className="mt-[0.3cqw] text-[1.5cqw] font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <footer className="relative mt-auto flex items-end justify-between gap-[2cqw]">
          <div className="w-[26cqw]">
            <p
              aria-hidden
              className={cn(
                script.className,
                'border-b border-paperInk pb-[0.3cqw] pl-[1cqw] text-[5cqw] leading-[1.05]',
              )}
            >
              {SIGNATORY.signature}
            </p>
            <p className="mt-[0.8cqw] text-[1.45cqw] font-semibold">{SIGNATORY.name}</p>
            <p className="text-[1.25cqw] text-paperMuted">{SIGNATORY.title}, NexaTech Institute</p>
          </div>

          <svg viewBox="0 0 100 100" aria-hidden className="size-[10cqw] shrink-0 text-violet">
            <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <path
              d="M32 51l12 12 25-26"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="max-w-[34cqw] text-right text-[1.3cqw] leading-[1.6] text-paperMuted">
            <p className="text-paperInk">Issued {certificateDate(certificate.issuedAt)}</p>
            <p className="mt-[0.4cqw]">Verify at</p>
            <p className="[overflow-wrap:anywhere]">{verifyUrl.replace(/^https?:\/\//, '')}</p>
          </div>
        </footer>

        {revoked && (
          <p className="absolute inset-0 flex items-center justify-center">
            <span className="-rotate-12 border-[0.5cqw] border-danger bg-paper px-[4cqw] py-[1cqw] font-display text-[9cqw] font-bold text-danger uppercase">
              Revoked
            </span>
          </p>
        )}
      </article>
    </div>
  );
}
