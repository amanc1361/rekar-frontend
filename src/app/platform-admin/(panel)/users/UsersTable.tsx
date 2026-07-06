'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { Search, ShieldCheck, ShieldAlert, Power } from 'lucide-react';
import { Badge, Input } from '@/components/ui';
import { listAdminUsersAction, setUserActiveAction } from '@/features/platform-admin/actions';
import { formatDate, toFa } from '@/lib/utils';
import type { AdminUserListItem } from '@/features/platform-admin/types';

export function UsersTable({
  initialUsers, initialTotal,
}: { initialUsers: AdminUserListItem[]; initialTotal: number }) {
  const [users, setUsers] = useState(initialUsers);
  const [total, setTotal] = useState(initialTotal);
  const [query, setQuery] = useState('');
  const [pending, startTransition] = useTransition();
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function onSearch(q: string) {
    setQuery(q);
    startTransition(async () => {
      const r = await listAdminUsersAction(q, 1);
      if (r.status === 'success') {
        setUsers(r.data.data ?? []);
        setTotal(r.data.total);
      }
    });
  }

  async function onToggleActive(u: AdminUserListItem) {
    const next = !u.is_active;
    const verb = next ? 'فعال' : 'غیرفعال';
    if (!await confirmAction(`کاربر «${u.full_name}» ${verb} شود؟`)) return;
    setError(null);
    setTogglingId(u.id);
    startTransition(async () => {
      const r = await setUserActiveAction(u.id, next);
      setTogglingId(null);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      // به‌روزرسانی محلی state
      setUsers((prev) =>
        prev.map((x) => (x.id === u.id ? { ...x, is_active: next } : x))
      );
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-[var(--brand-danger)] bg-[color-mix(in_oklch,var(--brand-danger)_8%,transparent)] px-4 py-2.5 text-sm text-[var(--brand-danger)]">
          {error}
        </div>
      )}

      <div className="relative max-w-sm">
        <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
        <Input
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="جستجو بر اساس نام، موبایل یا ایمیل..."
          className="pr-9"
        />
      </div>

      <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
            <tr>
              <th className="text-right font-medium px-4 py-3">نام</th>
              <th className="text-right font-medium px-4 py-3">موبایل</th>
              <th className="text-right font-medium px-4 py-3">ایمیل</th>
              <th className="text-center font-medium px-4 py-3">شرکت‌ها</th>
              <th className="text-center font-medium px-4 py-3">تأیید</th>
              <th className="text-center font-medium px-4 py-3">وضعیت</th>
              <th className="text-right font-medium px-4 py-3">عضویت</th>
              <th className="text-center font-medium px-4 py-3">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-[var(--text-tertiary)]">
                  {pending ? 'در حال جستجو...' : 'کاربری یافت نشد'}
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="border-t border-[var(--border-secondary)]">
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{u.full_name}</td>
                  <td className="px-4 py-3 ltr-content tabular-nums text-[var(--text-secondary)]">
                    {u.phone ? toFa(u.phone) : '—'}
                  </td>
                  <td className="px-4 py-3 ltr-content text-[var(--text-secondary)]">{u.email || '—'}</td>
                  <td className="px-4 py-3 text-center tabular-nums">{toFa(u.tenant_count)}</td>
                  <td className="px-4 py-3 text-center">
                    {u.is_verified ? (
                      <Badge variant="success" size="sm"><ShieldCheck size={11} /> تأیید</Badge>
                    ) : (
                      <Badge variant="warning" size="sm"><ShieldAlert size={11} /> تأیید نشده</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {u.is_active ? (
                      <Badge variant="success" size="sm">فعال</Badge>
                    ) : (
                      <Badge variant="danger" size="sm">مسدود</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => onToggleActive(u)}
                      disabled={togglingId === u.id}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition-colors disabled:opacity-50 ${
                        u.is_active
                          ? 'text-[var(--brand-danger)] hover:bg-[color-mix(in_oklch,var(--brand-danger)_10%,transparent)]'
                          : 'text-[var(--brand-success)] hover:bg-[color-mix(in_oklch,var(--brand-success)_10%,transparent)]'
                      }`}
                      title={u.is_active ? 'غیرفعال کردن' : 'فعال کردن'}
                    >
                      <Power size={13} />
                      {u.is_active ? 'غیرفعال' : 'فعال'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[var(--text-tertiary)]">مجموع: {toFa(total)} کاربر</p>
    </div>
  );
}
