import type { Metadata } from 'next';
import Link from 'next/link';

import { certificateDate } from '@/lib/certificate';
import { getDashboard } from '@/lib/dashboard';

export const metadata: Metadata = { title: 'Certificates' };

export default async function CertificatesPage() {
  const { certificates } = await getDashboard();

  return (
    <>
      <h1 className="text-3xl font-bold">Certificates</h1>
      {certificates.length === 0 ? (
        <p className="mt-3 text-textMuted">Finish a course and its certificate appears here.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {certificates.map((item) => (
            <li key={item.serial}>
              <Link
                href={`/certificates/${item.serial}`}
                className="block rounded-card border border-line bg-surface p-5 hover:border-violet"
              >
                <span className="block font-semibold">{item.courseTitle}</span>
                <span className="mt-1 block text-sm text-textMuted">
                  Issued {certificateDate(item.issuedAt)} ·{' '}
                  <span className="font-mono">{item.serial}</span>
                </span>
                <span className="mt-2 block text-sm font-semibold text-violetBody">
                  View, download and share →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
