import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verify a certificate',
  description: 'Check that a NexaTech Institute certificate is real.',
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string }>;
}) {
  const serial = ((await searchParams).serial ?? '').trim().toUpperCase().slice(0, 20);
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-4xl font-bold">Verify a certificate</h1>
      <p className="mt-4 text-textSoft">
        Enter the serial number printed on the certificate, for example NXT-2026-0001.
      </p>
      <form action="/verify" method="get" className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="serial" className="sr-only">
          Certificate serial
        </label>
        <input
          id="serial"
          name="serial"
          defaultValue={serial}
          required
          pattern="NXT-[0-9]{4}-[0-9]{4}"
          placeholder="NXT-2026-0001"
          className="min-h-12 flex-1 rounded-input border border-lineStrong bg-surface px-4 font-mono outline-none focus:border-violet focus:ring-4 focus:ring-violet/25"
        />
        <button type="submit" className="min-h-12 rounded-pill bg-lime px-6 font-semibold text-bg">
          Verify
        </button>
      </form>
      {serial && (
        <p
          role="status"
          className="mt-6 rounded-card border border-line bg-surface p-5 text-textSoft"
        >
          No certificate found for <span className="font-mono text-text">{serial}</span>. Check the
          serial and try again.
        </p>
      )}
    </div>
  );
}
