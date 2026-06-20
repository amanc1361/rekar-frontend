import { listAdminSubscriptionsAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { SubscriptionsTable } from './SubscriptionsTable';

export const metadata = { title: 'اشتراک‌ها' };

export default async function AdminSubscriptionsPage() {
  const r = await listAdminSubscriptionsAction();
  if (r.status === 'error') {
    return <Alert variant="danger">{r.message}</Alert>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">اشتراک‌ها</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          مجموع: {r.data.total.toLocaleString('fa-IR')} اشتراک
        </p>
      </div>
      <SubscriptionsTable initialItems={r.data.data ?? []} initialTotal={r.data.total} />
    </div>
  );
}
