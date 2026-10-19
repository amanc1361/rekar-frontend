'use client';

// شمارش فیزیکی اموال

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Plus } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate, toFa } from '@/lib/utils';
import { closeCountAction, createCountAction, updateCountLineAction } from '../actions';
import type { Count, CountLine, Location } from '../types';
import { COUNT_RESULT } from './labels';
import { FADialog, NativeSelect, apiDate, todayISO } from './ui';

export function CountsList({ tenantId, counts, locations, canManage }: { tenantId: string; counts: Count[]; locations: Location[]; canManage: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ date: todayISO(), location_id: '', notes: '' });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const create = () => start(async () => {
    const r = await createCountAction(tenantId, { date: apiDate(f.date), location_id: f.location_id || null, notes: f.notes });
    if (r.status === 'error') return setError(r.message);
    router.push(`/tenants/${tenantId}/fixed-assets/counts/${r.data.id}`);
  });
  return (
    <div className="space-y-4">
      {canManage && <Button onClick={() => setOpen(true)} iconStart={<Plus size={14} />}>شمارش جدید</Button>}
      <Card><CardContent className="p-0">
        {counts.length === 0 ? <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">هنوز شمارشی ثبت نشده است.</p> : (
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]"><tr>
              <th className="px-4 py-2.5 text-right font-medium">شماره</th><th className="text-right font-medium">تاریخ</th><th className="text-right font-medium">محل</th>
              <th className="text-right font-medium">بررسی‌شده</th><th className="text-right font-medium">مغایرت</th><th className="text-right font-medium">وضعیت</th>
            </tr></thead>
            <tbody>{counts.map((c) => (
              <tr key={c.id} className="border-t border-[var(--border-secondary)]">
                <td className="px-4 py-2.5"><Link className="hover:underline" href={`/tenants/${tenantId}/fixed-assets/counts/${c.id}`}>{c.count_no}</Link></td>
                <td className="tabular-nums">{formatDate(c.count_date)}</td><td>{c.location_name || 'همه‌ی محل‌ها'}</td>
                <td className="tabular-nums">{toFa(c.checked)} از {toFa(c.total)}</td>
                <td className="tabular-nums">{c.variances ? <Badge size="sm" variant="warning">{toFa(c.variances)}</Badge> : '—'}</td>
                <td>{c.status === 'open' ? <Badge size="sm" variant="info">باز</Badge> : <Badge size="sm">بسته</Badge>}</td>
              </tr>))}
            </tbody>
          </table>
        )}
      </CardContent></Card>
      {open && (
        <FADialog title="شمارش فیزیکی جدید" onClose={() => setOpen(false)}>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="grid grid-cols-2 gap-4">
            <FormField label="تاریخ شمارش" required><JalaliDateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} /></FormField>
            <FormField label="محل" hint="خالی = همه‌ی دارایی‌ها"><NativeSelect value={f.location_id} onChange={(v) => setF({ ...f, location_id: v })}>
              <option value="">همه</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></FormField>
            <div className="col-span-2"><FormField label="توضیح"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></FormField></div>
          </div>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>انصراف</Button><Button onClick={create} loading={pending}>ایجاد</Button></div>
        </FADialog>
      )}
    </div>
  );
}

export function CountSheet({ tenantId, count, locations, canManage }: { tenantId: string; count: Count; locations: Location[]; canManage: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const editable = canManage && count.status === 'open';
  const save = (l: CountLine, patch: Partial<{ result: string; found_location_id: string | null; note: string }>) => {
    const body = { result: patch.result ?? l.result ?? 'found', found_location_id: patch.found_location_id !== undefined ? patch.found_location_id : l.found_location_id, note: patch.note ?? l.note };
    if (body.result === 'moved' && !body.found_location_id) body.found_location_id = locations[0]?.id ?? null;
    start(async () => {
      const r = await updateCountLineAction(tenantId, count.id, l.id, body);
      if (r.status === 'error') return setError(r.message);
      router.refresh();
    });
  };
  const close = async () => {
    if (!await confirmAction(`شمارش ${count.count_no} بسته شود؟ پس از بستن قابل ویرایش نیست.`)) return;
    start(async () => {
      const r = await closeCountAction(tenantId, count.id);
      if (r.status === 'error') return setError(r.message);
      router.refresh();
    });
  };
  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--text-secondary)]">{formatDate(count.count_date)} • {count.location_name || 'همه‌ی محل‌ها'} • بررسی‌شده {toFa(count.checked)} از {toFa(count.total)} • مغایرت {toFa(count.variances)}</p>
        {editable && <Button variant="outline" onClick={close} loading={pending} iconStart={<Lock size={14} />}>بستن شمارش</Button>}
      </div>
      <Card><CardContent className="p-0">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]"><tr>
            <th className="px-4 py-2.5 text-right font-medium">کد</th><th className="text-right font-medium">پلاک</th><th className="text-right font-medium">دارایی</th>
            <th className="text-right font-medium">محل مورد انتظار</th><th className="text-right font-medium">نتیجه</th><th className="text-right font-medium">محل یافت‌شده</th><th className="text-right font-medium">توضیح</th>
          </tr></thead>
          <tbody>{(count.lines ?? []).map((l) => (
            <tr key={l.id} className="border-t border-[var(--border-secondary)]">
              <td className="px-4 py-2 tabular-nums">{l.asset_code}</td><td className="tabular-nums">{l.asset_tag}</td><td>{l.title}</td><td>{l.expected_location}</td>
              <td className="w-40">{editable ? (
                <NativeSelect value={l.result ?? ''} onChange={(v) => save(l, { result: v })} ariaLabel={`نتیجه‌ی ${l.title}`}>
                  <option value="">—</option>{Object.entries(COUNT_RESULT).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}
                </NativeSelect>) : l.result ? <Badge size="sm" variant={COUNT_RESULT[l.result].variant}>{COUNT_RESULT[l.result].label}</Badge> : '—'}</td>
              <td className="w-40">{editable && l.result === 'moved' ? (
                <NativeSelect value={l.found_location_id ?? ''} onChange={(v) => save(l, { found_location_id: v || null })} ariaLabel="محل یافت‌شده">
                  {locations.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </NativeSelect>) : l.found_location_name}</td>
              <td>{editable ? <Input defaultValue={l.note} onBlur={(e) => e.target.value !== l.note && save(l, { note: e.target.value })} aria-label="توضیح" /> : l.note}</td>
            </tr>))}
          </tbody>
        </table>
      </CardContent></Card>
      <p className="text-xs text-[var(--text-tertiary)]"><Link className="underline" href={`/tenants/${tenantId}/fixed-assets/reports/count_variances`}>گزارش مغایرت شمارش</Link></p>
    </div>
  );
}
