import { CrmUsers } from '@/features/platform-admin/crm/CrmUsers';

export const metadata = { title: 'کاربران' };

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">کاربران</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">فیلتر بر اساس آخرین ورود و اشتراک، مرتب‌سازی، خروجی برای کمپین‌های بازاریابی، و حذف.</p>
      </div>
      <CrmUsers />
    </div>
  );
}
