import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { Certificate } from '@/components/learn/Certificate';
import { CertificateActions } from '@/components/learn/CertificateActions';
import { certificateDate, linkedInUrl } from '@/lib/certificate';
import { getCertificate, verifyUrlFor } from '@/lib/certificates.server';
import { requireSession } from '@/lib/session';
import { cn } from '@/lib/utils';

export async function generateMetadata({
  params,
}: PageProps<'/certificates/[serial]'>): Promise<Metadata> {
  const { serial } = await params;
  // Also the file name the browser suggests for the PDF.
  return { title: `Certificate ${serial}`, robots: { index: false } };
}

export default async function CertificatePage({ params }: PageProps<'/certificates/[serial]'>) {
  const { serial } = await params;
  await requireSession(`/certificates/${encodeURIComponent(serial)}`);
  const certificate = await getCertificate(serial);
  const verifyUrl = verifyUrlFor(certificate.serial);
  const rows = [
    ['Issued to', certificate.learnerName],
    ['Course', certificate.courseTitle],
    ['Issued', certificateDate(certificate.issuedAt)],
    ['ID', certificate.serial],
  ];

  return (
    <div className="mx-auto grid max-w-[1288px] items-start gap-8 px-5 py-8 md:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 lg:py-12">
      <h1 className="sr-only">Your certificate for {certificate.courseTitle}</h1>
      <Certificate certificate={certificate} verifyUrl={verifyUrl} />

      <aside aria-label="Certificate details and actions" className="space-y-4">
        <section
          className={cn(
            'rounded-card border p-5',
            certificate.revoked ? 'border-danger/40 bg-danger/10' : 'border-lime/30 bg-lime/10',
          )}
        >
          <h2
            className={cn(
              'flex items-center gap-2.5 text-base font-bold',
              certificate.revoked ? 'text-danger' : 'text-lime',
            )}
          >
            {!certificate.revoked && (
              <span className="flex size-7 items-center justify-center rounded-full bg-lime text-bg">
                <Check aria-hidden className="size-4" strokeWidth={3} />
              </span>
            )}
            {certificate.revoked ? 'Certificate revoked' : 'Verified certificate'}
          </h2>
          <dl className="mt-4 space-y-3 text-[0.9375rem]">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-textMuted">{label}</dt>
                <dd
                  className={cn(
                    'min-w-0 text-right [overflow-wrap:anywhere]',
                    label === 'ID' && 'font-mono text-[0.8125rem] font-semibold',
                  )}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {!certificate.revoked && (
          <CertificateActions
            verifyUrl={verifyUrl}
            linkedIn={linkedInUrl({ ...certificate, verifyUrl })}
          />
        )}
        <Link
          href="/dashboard"
          className="flex min-h-11 items-center justify-center text-textMuted hover:text-text"
        >
          Back to my learning
        </Link>
      </aside>
    </div>
  );
}
