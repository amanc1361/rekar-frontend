'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { listAdminUsersAction, transferAdminTenantOwnershipAction } from '../actions';
import type { AdminUserListItem } from '../types';
import { toFa } from '@/lib/utils';

type Props = { tenantId: string; tenantName: string; ownerId: string; ownerName: string };

export function TenantOwnershipManager({ tenantId, tenantName, ownerId, ownerName }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [selected, setSelected] = useState<AdminUserListItem | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function search(nextPage = 1) {
    setSearching(true);
    setMessage(null);
    try {
      const result = await listAdminUsersAction(query.trim(), nextPage);
      if (result.status === 'error') { setMessage({ ok: false, text: result.message }); return; }
      setUsers(result.data.data ?? []);
      setTotal(result.data.total);
      setPage(nextPage);
      setSearched(true);
    } finally { setSearching(false); }
  }

  async function transfer() {
    if (!selected || savingRef.current) return;
    const target = selected;
    savingRef.current = true;
    setSaving(true);
    try {
      if (!await confirmAction(
        `مالکیت شرکت «${tenantName}» از «${ownerName}» به «${target.full_name}» با شماره ${target.phone} منتقل شود؟ مالک قبلی با نقش مدیر باقی می‌ماند. تنظیمات مودیان و کلید خصوصی این شرکت حفظ می‌شوند.`,
        { title: 'انتقال مالکیت شرکت', confirmLabel: 'انتقال مالکیت' },
      )) return;
      setMessage(null);
      const result = await transferAdminTenantOwnershipAction(tenantId, target.id, ownerId);
      if (result.status === 'error') { setMessage({ ok: false, text: result.message }); return; }
      setSelected(null);
      setMessage({ ok: true, text: `مالکیت شرکت به «${target.full_name}» منتقل شد.` });
      router.refresh();
    } finally { savingRef.current = false; setSaving(false); }
  }

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">انتقال مالکیت شرکت</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          مالک فعلی: {ownerName}. کاربر مقصد را انتخاب کنید تا این شرکت در حساب او نمایش داده شود. یک کاربر می‌تواند مالک چند شرکت باشد.
        </p>
        <p className="mt-2 text-sm text-[var(--text-tertiary)]">
          اطلاعات، اشتراک و تنظیمات مودیان شامل کلید خصوصی همین شرکت حفظ می‌شوند. مالک قبلی با نقش مدیر باقی می‌ماند.
        </p>
      </div>
      {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); void search(); }}>
        <Input aria-label="جستجوی کاربر مقصد" placeholder="نام، شماره موبایل یا ایمیل کاربر" value={query} disabled={searching || saving}
          onChange={(event) => { setQuery(event.target.value); setSelected(null); setSearched(false); setUsers([]); }} />
        <Button type="submit" variant="outline" loading={searching} disabled={saving}>جستجوی کاربر</Button>
      </form>
      {searched && users.length === 0 && <p className="text-sm text-[var(--text-tertiary)]">کاربری یافت نشد؛ کاربر مقصد باید قبلاً در سامانه ثبت‌نام کرده باشد.</p>}
      {users.length > 0 && (
        <fieldset disabled={saving || searching} className="space-y-2">
          <legend className="mb-2 text-sm text-[var(--text-secondary)]">انتخاب مالک جدید</legend>
          {users.map((user) => {
            const disabled = !user.is_active || user.id === ownerId;
            return (
              <label key={user.id} className={`flex items-center gap-3 rounded-lg border p-3 text-sm ${selected?.id === user.id ? 'border-[var(--color-brand-500)]' : 'border-[var(--border-primary)]'} ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
                <input type="radio" name={`owner-${tenantId}`} value={user.id} checked={selected?.id === user.id} disabled={disabled} onChange={() => setSelected(user)} />
                <span className="min-w-0 flex-1 text-[var(--text-primary)]">{user.full_name} <bdi className="ms-2">{user.phone || user.email}</bdi></span>
                <span className="text-xs text-[var(--text-tertiary)]">{user.id === ownerId ? 'مالک فعلی' : !user.is_active ? 'غیرفعال' : `${toFa(user.tenant_count)} شرکت`}</span>
              </label>
            );
          })}
          {total > 20 && <div className="flex items-center gap-3">
            <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => void search(page - 1)}>قبلی</Button>
            <span className="text-sm">صفحه {toFa(page)} از {toFa(Math.ceil(total / 20))}</span>
            <Button type="button" size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => void search(page + 1)}>بعدی</Button>
          </div>}
        </fieldset>
      )}
      {selected && <p className="text-sm text-[var(--text-secondary)]">مالک جدید: {selected.full_name} — <bdi>{selected.phone}</bdi></p>}
      <Button type="button" disabled={!selected || searching} loading={saving} onClick={() => void transfer()}>انتقال مالکیت</Button>
    </section>
  );
}
