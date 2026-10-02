import { UsersBoard } from '@/features/platform-admin/crm/UsersBoard';

export const metadata = { title: 'کاربران' };

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">کاربران</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">بخش‌بندی برای بازاریابی، مرتب‌سازی و فیلتر هر ستون، چاپ و خروجی اکسل.</p>
      </div>
      <UsersBoard />
    </div>
  );
}
