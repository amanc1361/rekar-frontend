import { redirect } from 'next/navigation';
import { listAdminTenantsAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { TenantsManager } from '@/features/platform-admin/components/TenantsManager';

export const metadata = { title: 'مدیریت شرکت‌ها' };

type Props = {
  searchParams: Promise<{ q?: string; page?: string; per_page?: string; status?: string; sort?: string }>;
};

export default async function AdminTenantsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const search = typeof sp.q === 'string' ? sp.q.trim() : '';
  const requestedPage = Number(sp.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const perPage = [20, 50, 100].includes(Number(sp.per_page)) ? Number(sp.per_page) : 20;
  const status = sp.status === 'active' || sp.status === 'suspended' ? sp.status : '';
  const sort = sp.sort === 'oldest' || sp.sort === 'name' ? sp.sort : 'newest';
  const r = await listAdminTenantsAction(search, page, perPage, status, sort);

  // Old bookmarks or a smaller result set must never strand the user on an empty page.
  if (r.status === 'success') {
    const lastPage = Math.max(1, Math.ceil(r.data.total / perPage));
    if (page > lastPage) {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (status) params.set('status', status);
      if (sort !== 'newest') params.set('sort', sort);
      if (perPage !== 20) params.set('per_page', String(perPage));
      if (lastPage > 1) params.set('page', String(lastPage));
      redirect(`/platform-admin/tenants${params.size ? `?${params}` : ''}`);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">مدیریت شرکت‌ها</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          جستجوی شرکت‌ها، اطلاعات مالک، وضعیت اشتراک و مدیریت ماژول‌ها
        </p>
      </div>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <TenantsManager initialTenants={r.data.data ?? []} total={r.data.total}
          initialSearch={search} page={page} perPage={perPage} status={status} sort={sort} />
      )}
    </div>
  );
}
