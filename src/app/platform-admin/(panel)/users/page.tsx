import { listAdminUsersAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { UsersTable } from './UsersTable';

export const metadata = { title: 'کاربران' };

export default async function AdminUsersPage() {
  const r = await listAdminUsersAction();
  if (r.status === 'error') {
    return <Alert variant="danger">{r.message}</Alert>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">کاربران ثبت‌نام‌شده</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          مجموع: {r.data.total.toLocaleString('fa-IR')} کاربر
        </p>
      </div>
      <UsersTable initialUsers={r.data.data ?? []} initialTotal={r.data.total} />
    </div>
  );
}
