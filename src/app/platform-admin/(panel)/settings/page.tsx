import { getAdminMeAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { AdminSettingsClient } from './AdminSettingsClient';

export const metadata = { title: 'تنظیمات پنل' };

export default async function AdminSettingsPage() {
  const me = await getAdminMeAction();
  if (me.status === 'error') {
    return <Alert variant="danger">{me.message}</Alert>;
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">تنظیمات پنل</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          حساب: {me.data.username} ({me.data.full_name})
        </p>
      </div>
      <AdminSettingsClient />
    </div>
  );
}
