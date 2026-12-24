'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, Eye, Ban, CheckCircle2, Building2, ShoppingCart, RefreshCw } from 'lucide-react';
import { Alert, Button, FormField, Input, Pagination, Select } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { setAdminTenantActiveAction } from '@/features/platform-admin/actions';
import type { AdminTenantListItem } from '@/features/platform-admin/types';
import { toFa } from '@/lib/utils';

type Props = {
  initialTenants: AdminTenantListItem[];
  total: number;
  initialSearch: string;
  page: number;
  perPage: number;
  status: string;
  sort: string;
};

const SUB_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: 'فعال', color: 'var(--brand-success)' },
  trial: { label: 'آزمایشی', color: 'var(--color-brand-500)' },
  expired: { label: 'منقضی', color: 'var(--brand-danger)' },
  cancelled: { label: 'لغوشده', color: 'var(--text-secondary)' },
};

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fa-IR');
}

export function TenantsManager({ initialTenants: tenants, total, initialSearch, page, perPage, status, sort }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [pending, startTransition] = useTransition();
  const [busyTenant, setBusyTenant] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  useEffect(() => { setSearch(initialSearch); }, [initialSearch]);

  function navigate(patch: Record<string, string>) {
    const params = new URLSearchParams({ q: initialSearch, status, sort, per_page: String(perPage), ...patch });
    for (const [key, value] of Array.from(params.entries())) {
      if (!value || (key === 'sort' && value === 'newest') || (key === 'per_page' && value === '20')) params.delete(key);
    }
    setMsg(null);
    startTransition(() => router.push(`/platform-admin/tenants${params.size ? `?${params}` : ''}`));
  }

  async function toggleActive(t: AdminTenantListItem) {
    const next = !t.is_active;
    const action = next ? 'فعال‌سازی' : 'تعلیق';
    if (!await confirmAction(`شرکت «${t.name}» ${action} شود؟`)) return;
    setMsg(null);
    setBusyTenant(t.id);
    try {
      const result = await setAdminTenantActiveAction(t.id, next);
      if (result.status === 'success') {
        setMsg({ type: 'success', text: `شرکت «${t.name}» ${action} شد` });
        startTransition(() => router.refresh());
      } else {
        setMsg({ type: 'error', text: result.message });
      }
    } catch {
      setMsg({ type: 'error', text: 'تغییر وضعیت شرکت انجام نشد. دوباره تلاش کنید.' });
    } finally {
      setBusyTenant(null);
    }
  }

  const hasFilters = !!initialSearch || !!status || sort !== 'newest' || perPage !== 20;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  const linkClass = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]';

  return (
    <div className="space-y-4" aria-busy={pending}>
      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); navigate({ q: search.trim() }); }}>
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-end">
          <FormField label="جستجوی شرکت یا مالک" htmlFor="tenant-search" className="min-w-0 flex-1">
          <Input id="tenant-search" value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="نام شرکت، شناسه، ساب‌دامین، نام یا شماره موبایل مالک" />
          </FormField>
          <Button type="submit" disabled={pending} iconStart={<Search size={16} />}>جستجو</Button>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select label="وضعیت شرکت" value={status} disabled={pending} onChange={(event) => navigate({ status: event.target.value })} wrapperClassName="min-w-36 flex-1 sm:flex-none">
            <option value="">همه شرکت‌ها</option><option value="active">فعال</option><option value="suspended">معلق</option>
          </Select>
          <Select label="مرتب‌سازی" value={sort} disabled={pending} onChange={(event) => navigate({ sort: event.target.value })} wrapperClassName="min-w-36 flex-1 sm:flex-none">
            <option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="name">نام شرکت</option>
          </Select>
          <Select label="تعداد در صفحه" value={perPage} disabled={pending} onChange={(event) => navigate({ per_page: event.target.value })} wrapperClassName="min-w-28">
            {[20, 50, 100].map((size) => <option key={size} value={size}>{toFa(size)} شرکت</option>)}
          </Select>
          {hasFilters && <Button type="button" variant="ghost" disabled={pending} onClick={() => { setSearch(''); navigate({ q: '', status: '', sort: 'newest', per_page: '20' }); }}>پاک کردن فیلترها</Button>}
          <Button type="button" variant="ghost" disabled={pending} onClick={() => startTransition(() => router.refresh())} iconStart={<RefreshCw size={15} />}>به‌روزرسانی</Button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-secondary)]" role="status" aria-live="polite">
        <p>{total === 0 ? 'هیچ شرکتی یافت نشد' : `نمایش ${toFa(from)} تا ${toFa(to)} از ${toFa(total)} شرکت`}</p>
        {pending && <span>در حال به‌روزرسانی…</span>}
      </div>

      {tenants.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-4 py-12 text-center">
          <Building2 size={32} className="mx-auto mb-3 text-[var(--text-secondary)]" />
          <p className="font-medium">شرکتی یافت نشد</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{hasFilters ? 'عبارت جستجو یا فیلتر وضعیت را تغییر دهید تا شرکت‌های دیگر را ببینید.' : 'پس از ثبت شرکت، اطلاعات آن در این فهرست نمایش داده می‌شود.'}</p>
          {hasFilters && <Button type="button" variant="secondary" className="mt-4" onClick={() => { setSearch(''); navigate({ q: '', status: '', sort: 'newest', per_page: '20' }); }}>نمایش همه شرکت‌ها</Button>}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
          <table className="w-full text-sm max-md:block">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)] max-md:sr-only">
              <tr>
                {['شرکت', 'مالک', 'اشتراک', 'کاربران', 'وضعیت', 'عملیات'].map((title) => <th key={title} scope="col" className="whitespace-nowrap px-4 py-3 text-start font-medium">{title}</th>)}
              </tr>
            </thead>
            <tbody className="max-md:block">
              {tenants.map((t) => {
                const sub = t.plan_name === 'بدون اشتراک' ? { label: 'بدون اشتراک', color: 'var(--text-secondary)' } : SUB_STATUS_LABELS[t.sub_status] ?? { label: t.sub_status || 'نامشخص', color: 'var(--text-secondary)' };
                return (
                  <tr key={t.id} className="border-t border-[var(--border-primary)] align-top hover:bg-[var(--bg-secondary)] max-md:grid max-md:grid-cols-2 max-md:p-3 max-md:first:border-t-0">
                    <td className="px-4 py-3 md:min-w-44 max-md:order-1 max-md:min-w-0 max-md:p-1">
                      <Link href={`/platform-admin/tenants/${t.id}`} className="font-medium text-[var(--text-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent)]">{t.name}</Link>
                      <div className="mt-1 text-start text-xs text-[var(--text-secondary)]" dir="ltr">{t.subdomain || '—'}</div>
                      <div className="mt-1 whitespace-nowrap text-xs text-[var(--text-secondary)]">ثبت: {dateLabel(t.created_at)}</div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)] md:min-w-36 max-md:order-3 max-md:col-span-2 max-md:p-1">
                      <div><span className="md:hidden">مالک: </span>{t.owner_name || 'نام مالک ثبت نشده'}</div>
                      {t.owner_phone && <a className="mt-1 inline-block whitespace-nowrap text-xs hover:underline" dir="ltr" href={`tel:${t.owner_phone}`}>{toFa(t.owner_phone)}</a>}
                    </td>
                    <td className="px-4 py-3 md:min-w-40 max-md:order-4 max-md:p-1">
                      <Link href={`/platform-admin/subscriptions/${t.id}/access`} title={`مدیریت اشتراک شرکت ${t.name}`}
                        className="inline-block rounded-full px-2 py-0.5 text-xs hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        style={{ backgroundColor: `color-mix(in oklch, ${sub.color} 14%, transparent)`, color: sub.color }}>{sub.label}</Link>
                      <div className="mt-1 whitespace-nowrap text-xs text-[var(--text-secondary)]">{t.expires_at ? `انقضا: ${dateLabel(t.expires_at)}` : ['active', 'trial'].includes(t.sub_status) && t.plan_name !== 'بدون اشتراک' ? 'بدون تاریخ انقضا' : '—'}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)] max-md:order-5 max-md:p-1"><span className="md:hidden">کاربران: </span>{toFa(t.user_count)}</td>
                    <td className="whitespace-nowrap px-4 py-3 max-md:order-2 max-md:p-1 max-md:text-end"><span className={t.is_active ? 'text-[var(--brand-success)]' : 'text-[var(--brand-danger)]'}>{t.is_active ? 'فعال' : 'معلق'}</span></td>
                    <td className="px-3 py-2 max-md:order-6 max-md:col-span-2 max-md:mt-2 max-md:border-t max-md:border-[var(--border-primary)] max-md:px-0">
                      <div className="flex flex-wrap gap-1 md:flex-nowrap">
                        <Link className={linkClass} href={`/platform-admin/tenants/${t.id}`}><Eye size={14} />جزئیات</Link>
                        <Link className={linkClass} href={`/platform-admin/tenants/${t.id}#modules`}><ShoppingCart size={14} />ماژول‌ها</Link>
                        <Button type="button" variant="ghost" size="sm" disabled={pending || busyTenant !== null} loading={busyTenant === t.id}
                          onClick={() => toggleActive(t)} aria-label={`${t.is_active ? 'تعلیق' : 'فعال‌سازی'} شرکت ${t.name}`}
                          iconStart={t.is_active ? <Ban size={14} /> : <CheckCircle2 size={14} />}>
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
      <Pagination page={page} perPage={perPage} total={total} />
    </div>
  );
}
