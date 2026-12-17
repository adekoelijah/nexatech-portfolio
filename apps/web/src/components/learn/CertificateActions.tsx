'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/Button';

export function CertificateActions({
  verifyUrl,
  linkedIn,
}: {
  verifyUrl: string;
  linkedIn: string;
}) {
  const [copied, setCopied] = useState<'yes' | 'failed'>();

  async function copy() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Button block className="min-h-14 text-base" onClick={() => window.print()}>
          Download PDF
        </Button>
        <p className="mt-1.5 text-center text-[0.8125rem] text-textMuted">
          Choose “Save as PDF” in the window that opens.
        </p>
      </div>
      <a
        href={linkedIn}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-14 items-center justify-center rounded-pill bg-linkedin px-5 font-semibold text-text hover:opacity-90"
      >
        Add to LinkedIn profile
      </a>
      <Button variant="secondary" block className="min-h-14 text-base" onClick={copy}>
        {copied === 'yes' ? 'Link copied ✓' : 'Copy verification link'}
      </Button>
      <p role="status" className="text-sm text-textMuted [overflow-wrap:anywhere]">
        {copied === 'failed' && `Copy this link: ${verifyUrl}`}
      </p>
    </div>
  );
}
