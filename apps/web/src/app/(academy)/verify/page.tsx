import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Verify a certificate',
  description: 'Check that a NexaTech Institute certificate is real.',
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string }>;
}) {
  const serial = ((await searchParams).serial ?? '').trim().toUpperCase().slice(0, 40);
  if (serial) redirect(`/verify/${encodeURIComponent(serial)}`);
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-4xl font-bold">Verify a certificate</h1>
      <p className="mt-4 text-textSoft">
        Enter the serial number printed on the certificate, for example NXT-2026-0001-7F3K9Q.
      </p>
      <form action="/verify" method="get" className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="serial" className="sr-only">
          Certificate serial
        </label>
        <input
          id="serial"
          name="serial"
          required
          maxLength={40}
          placeholder="NXT-2026-0001-7F3K9Q"
          className="min-h-12 flex-1 rounded-input border border-lineStrong bg-surface px-4 font-mono outline-none focus:border-violet focus:ring-4 focus:ring-violet/25"
        />
        <button type="submit" className="min-h-12 rounded-pill bg-lime px-6 font-semibold text-bg">
          Verify
        </button>
      </form>
    </div>
  );
}
