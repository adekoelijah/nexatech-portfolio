import { Check, X } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { certificateDate } from '@/lib/certificate';
import { checkCertificate } from '@/lib/certificates.server';
import { cn } from '@/lib/utils';

// The page names a person, so search engines are asked to leave it alone.
export const metadata: Metadata = { title: 'Certificate check', robots: { index: false } };

export default async function VerifyCertificatePage({ params }: PageProps<'/verify/[serial]'>) {
  const certificate = await checkCertificate((await params).serial);
  const rows = [
    ['Name', certificate.learnerName],
    ['Course', certificate.courseTitle],
    ['Issued', certificateDate(certificate.issuedAt)],
    ['Serial', certificate.serial],
  ];

  return (
    <div className="mx-auto max-w-xl px-5 py-16">
      <span
        className={cn(
          'flex size-14 items-center justify-center rounded-full text-bg',
          certificate.revoked ? 'bg-danger' : 'bg-lime',
        )}
      >
        {certificate.revoked ? (
          <X aria-hidden className="size-7" strokeWidth={3} />
        ) : (
          <Check aria-hidden className="size-7" strokeWidth={3} />
        )}
      </span>
      <h1 className="mt-5 text-3xl font-bold">
        {certificate.revoked ? 'This certificate was revoked' : 'This certificate is genuine'}
      </h1>
      <p className="mt-2 text-textMuted">
        {certificate.revoked
          ? 'NexaTech Institute issued it and has since withdrawn it. Do not rely on it.'
          : 'NexaTech Institute issued it. Check that these details match what you were shown.'}
      </p>
      <dl className="mt-8 divide-y divide-line rounded-card border border-line bg-surface px-5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-textMuted">{label}</dt>
            <dd className="font-semibold [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/verify" className="mt-6 flex min-h-11 items-center text-violetBody underline">
        Check another certificate
      </Link>
    </div>
  );
}
