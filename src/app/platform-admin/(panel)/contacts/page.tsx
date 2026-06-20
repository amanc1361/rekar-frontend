import { listAdminContactsAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { ContactsList } from './ContactsList';

export const metadata = { title: 'پیام‌های تماس' };

export default async function AdminContactsPage() {
  const r = await listAdminContactsAction();
  if (r.status === 'error') {
    return <Alert variant="danger">{r.message}</Alert>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">پیام‌های تماس با ما</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          مجموع: {r.data.total.toLocaleString('fa-IR')} پیام
        </p>
      </div>
      <ContactsList initialItems={r.data.data ?? []} initialTotal={r.data.total} />
    </div>
  );
}
