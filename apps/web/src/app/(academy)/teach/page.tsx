import { teachApplicationStatusSchema } from '@nexatech/shared';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';

import { TeachApplication, type TeachState } from '@/components/academy/TeachApplication';
import { TeachHero } from '@/components/academy/teach/TeachHero';
import {
  TeachCta,
  TeachFaq,
  TeachPerks,
  TeachProcess,
} from '@/components/academy/teach/TeachSections';
import { apiFetch } from '@/lib/api';
import { getOptionalSession } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Teach on NexaTech',
  description:
    'Apply to teach live, in-app classes at NexaTech Institute. We handle the classroom, payments and certificates. You bring the craft.',
  alternates: { canonical: '/teach' },
};

async function getState(): Promise<TeachState> {
  const user = await getOptionalSession();
  if (!user) return { kind: 'guest' };
  if (user.role !== 'LEARNER') return { kind: 'staff' };
  if (!user.emailVerified) return { kind: 'unverified', email: user.email };

  try {
    const { status } = await apiFetch('/instructors/applications/me', {
      schema: teachApplicationStatusSchema,
      cookie: (await cookies()).toString(),
    });
    if (status !== 'NONE') return { kind: 'applied', status };
  } catch {
    // If the status cannot be read, let them fill in the form. A duplicate is rejected on submit.
  }
  return { kind: 'ready', name: user.name };
}

export default async function TeachPage() {
  const state = await getState();

  return (
    <>
      <TeachHero />
      <div className="scroll-mt-8">
        <TeachApplication state={state} />
      </div>
      <TeachPerks />
      <TeachProcess />
      <TeachFaq />
      <TeachCta />
    </>
  );
}
