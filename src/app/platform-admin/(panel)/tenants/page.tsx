import { listAdminTenantsAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { TenantsManager } from '@/features/platform-admin/components/TenantsManager';

export const metadata = { title: 'مدیریت شرکت‌ها' };

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export default async function AdminTenantsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const search = sp.q ?? '';
  const page = Number(sp.page ?? '1') || 1;

  const r = await listAdminTenantsAction(search, page);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">مدیریت شرکت‌ها</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          فهرست همه‌ی شرکت‌های ثبت‌شده در پلتفرم — مشاهده، جستجو، تعلیق و فعال‌سازی
        </p>
      </div>

      {r.status === 'error' ? (
        <Alert variant="danger">{r.message}</Alert>
      ) : (
        <TenantsManager
          initialTenants={r.data.data ?? []}
          total={r.data.total}
          initialSearch={search}
          page={page}
        />
      )}
    </div>
  );
}
