import { ROLES } from '@nexatech/shared';
import type { Metadata } from 'next';

import { Pager } from '@/components/admin/Pager';
import { UsersTable } from '@/components/admin/UsersTable';
import { PageHeader } from '@/components/learn/PageHeader';
import { Button } from '@/components/ui/Button';
import { getAdminUsers } from '@/lib/admin';

export const metadata: Metadata = { title: 'Accounts' };

const CONTROL =
  'min-h-11 rounded-input border border-lineStrong bg-surface px-3 text-base text-text';
const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '');

export default async function UsersPage({ searchParams }: PageProps<'/admin/users'>) {
  const search = await searchParams;
  const q = one(search.q).slice(0, 80);
  const role = ROLES.find((r) => r === search.role);
  const page = Math.max(1, Math.trunc(Number(search.page)) || 1);
  const data = await getAdminUsers({ q, role, page });

  return (
    <>
      <PageHeader title="Learners" intro="Every account on the platform. Suspend or reinstate." />
      <form className="mt-6 flex flex-wrap gap-2.5">
        <input
          name="q"
          type="search"
          defaultValue={q}
          aria-label="Search by name or email"
          placeholder="Search name or email"
          className={`${CONTROL} min-w-0 flex-1 basis-56`}
        />
        <select name="role" aria-label="Role" defaultValue={role ?? ''} className={CONTROL}>
          <option value="">All roles</option>
          <option value="LEARNER">Learners</option>
          <option value="INSTRUCTOR">Instructors</option>
          <option value="ADMIN">Admins</option>
        </select>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      <div className="mt-5 rounded-card border border-line bg-surface p-5">
        <UsersTable users={data.users} />
        <Pager
          page={page}
          total={data.total}
          pageSize={data.pageSize}
          base="/admin/users"
          params={{ q, role }}
        />
      </div>
    </>
  );
}
