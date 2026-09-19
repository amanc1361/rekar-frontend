'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, Eye, Ban, CheckCircle2, Building2, ShoppingCart } from 'lucide-react';
import { Alert, Button, Input } from '@/components/ui';
import { setAdminTenantActiveAction } from '@/features/platform-admin/actions';
import type { AdminTenantListItem } from '@/features/platform-admin/types';
import { toFa } from '@/lib/utils';

type Props = {
  initialTenants: AdminTenantListItem[];
  total: number;
  initialSearch: string;
  page: number;
};

const SUB_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: 'فعال', color: 'var(--brand-success)' },
  trial: { label: 'آزمایشی', color: 'var(--color-brand-500)' },
  expired: { label: 'منقضی', color: 'var(--brand-danger)' },
  cancelled: { label: 'لغوشده', color: 'var(--text-tertiary)' },
};

export function TenantsManager({ initialTenants, total, initialSearch, page }: Props) {
  const router = useRouter();
  const [tenants, setTenants] = useState(initialTenants);
  const [search, setSearch] = useState(initialSearch);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  function doSearch() {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    router.push(`/platform-admin/tenants${params.toString() ? '?' + params.toString() : ''}`);
  }

  async function toggleActive(t: AdminTenantListItem) {
    const next = !t.is_active;
    const action = next ? 'فعال‌سازی' : 'تعلیق';
    if (!await confirmAction(`شرکت «${t.name}» ${action} شود؟`)) return;
    setMsg(null);
    startTransition(async () => {
      const result = await setAdminTenantActiveAction(t.id, next);
      if (result.status === 'success') {
        setTenants((prev) => prev.map((x) => (x.id === t.id ? { ...x, is_active: next } : x)));
        setMsg({ type: 'success', text: `شرکت «${t.name}» ${action} شد` });
      } else {
        setMsg({ type: 'error', text: result.message });
      }
    });
  }

  const perPage = 20;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-4">
      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}

      {/* جستجو */}
      <div className="flex gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && doSearch()}
          placeholder="جستجو بر اساس نام شرکت، ساب‌دامین یا مالک..."
          className="flex-1"
        />
        <Button onClick={doSearch} iconStart={<Search size={16} />}>جستجو</Button>
      </div>

      <p className="text-xs text-[var(--text-tertiary)]">{toFa(total)} شرکت یافت شد</p>

      {/* جدول */}
      {tenants.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-12 text-center text-[var(--text-tertiary)]">
          <Building2 size={32} className="mx-auto mb-2 opacity-50" />
          شرکتی یافت نشد
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3 text-right font-medium">شرکت</th>
                <th className="px-4 py-3 text-right font-medium">مالک</th>
                <th className="px-4 py-3 text-right font-medium">پلن</th>
                <th className="px-4 py-3 text-center font-medium">اشتراک</th>
                <th className="px-4 py-3 text-center font-medium">کاربران</th>
                <th className="px-4 py-3 text-center font-medium">وضعیت</th>
                <th className="px-4 py-3 text-center font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => {
                const sub = SUB_STATUS_LABELS[t.sub_status] ?? { label: t.sub_status, color: 'var(--text-tertiary)' };
                return (
                  <tr key={t.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">{t.name}</div>
                      <div className="text-xs text-[var(--text-tertiary)]" dir="ltr">{t.subdomain}</div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      <div>{t.owner_name}</div>
                      <div className="text-xs text-[var(--text-tertiary)]" dir="ltr">{t.owner_phone}</div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.plan_name}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className="text-xs rounded-full px-2 py-0.5"
                        style={{ backgroundColor: `color-mix(in oklch, ${sub.color} 14%, transparent)`, color: sub.color }}
                      >
                        {sub.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums text-[var(--text-secondary)]">{toFa(t.user_count)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={t.is_active ? 'text-[var(--brand-success)]' : 'text-[var(--brand-danger)]'}>
                        {t.is_active ? 'فعال' : 'معلق'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <Link href={`/platform-admin/tenants/${t.id}`}>
                          <Button variant="ghost" size="sm" iconStart={<Eye size={14} />}>جزئیات</Button>
                        </Link>
                        <Link href={`/platform-admin/tenants/${t.id}#modules`} title="اعطای ماژول">
                          <Button variant="ghost" size="sm" iconStart={<ShoppingCart size={14} />}>ماژول‌ها</Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() => toggleActive(t)}
                          iconStart={t.is_active ? <Ban size={14} /> : <CheckCircle2 size={14} />}
                        >
                          {t.is_active ? 'تعلیق' : 'فعال‌سازی'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* صفحه‌بندی */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/platform-admin/tenants?${new URLSearchParams({ ...(search ? { q: search } : {}), page: String(p) }).toString()}`}
              className={
                p === page
                  ? 'px-3 py-1.5 rounded-md bg-[var(--color-brand-500)] text-white text-sm'
                  : 'px-3 py-1.5 rounded-md border border-[var(--border-primary)] text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
              }
            >
              {toFa(p)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
