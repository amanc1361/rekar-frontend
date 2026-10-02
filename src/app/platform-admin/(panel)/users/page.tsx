import { UsersBoard } from '@/features/platform-admin/crm/UsersBoard';

export const metadata = { title: 'کاربران' };

export default function AdminUsersPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-[var(--text-primary)]">کاربران</h1>
      <UsersBoard />
    </div>
  );
}
