'use client';

// استهلاک: پیش‌نمایش ← تأیید و ثبت (یک سند برای دوره) ← اجراهای گذشته و ابطال آخرین اجرا

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calculator, CheckCircle2, XCircle } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate, toFa } from '@/lib/utils';
import { cancelRunAction, postDepreciationAction, previewDepreciationAction } from '../actions';
import type { Category, DepreciationLine, DepreciationPreview, DepreciationRun, Location } from '../types';
import { NativeSelect, apiDate, money } from './ui';

export function DepreciationWorkbench({ tenantId, runs, categories, locations, canPost }: {
  tenantId: string; runs: DepreciationRun[]; categories: Category[]; locations: Location[]; canPost: boolean;
}) {
  const router = useRouter();
  const [f, setF] = useState({ from: '', to: '', category_id: '', location_id: '' });
  const [preview, setPreview] = useState<DepreciationPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const body = () => ({ from: apiDate(f.from), to: apiDate(f.to), category_id: f.category_id || null, location_id: f.location_id || null });
  const calc = () => {
    setError(null); setOk(null);
    if (!f.from || !f.to) return setError('بازه‌ی استهلاک را تعیین کنید');
    start(async () => {
      const r = await previewDepreciationAction(tenantId, body());
      if (r.status === 'error') return setError(r.message);
      setPreview(r.data);
    });
  };
  const post = async () => {
    if (!preview || !await confirmAction(`استهلاک ${toFa(preview.asset_count)} دارایی به مبلغ ${money(preview.total)} ریال ثبت و سند حسابداری صادر شود؟`)) return;
    start(async () => {
      const r = await postDepreciationAction(tenantId, body());
      if (r.status === 'error') return setError(r.message);
      setPreview(null);
      setOk(`اجرای ${r.data.run_no} ثبت شد`);
      router.refresh();
    });
  };
  const cancel = async (run: DepreciationRun) => {
    if (!await confirmAction(`اجرای ${run.run_no} ابطال شود؟ سند موقت آن حذف و مقادیر برمی‌گردند.`)) return;
    start(async () => {
      const r = await cancelRunAction(tenantId, run.id);
      if (r.status === 'error') return setError(r.message);
      router.refresh();
    });
  };
  return (
    <div className="space-y-5">
      {canPost && (
        <Card><CardContent className="space-y-4 p-5">
          <h2 className="font-semibold">محاسبه‌ی استهلاک دوره</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            <FormField label="از تاریخ" required><JalaliDateInput value={f.from} onChange={(v) => setF({ ...f, from: v })} /></FormField>
            <FormField label="تا تاریخ" required><JalaliDateInput value={f.to} onChange={(v) => setF({ ...f, to: v })} /></FormField>
            <FormField label="گروه"><NativeSelect value={f.category_id} onChange={(v) => setF({ ...f, category_id: v })}>
              <option value="">همه</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect></FormField>
            <FormField label="محل"><NativeSelect value={f.location_id} onChange={(v) => setF({ ...f, location_id: v })}>
              <option value="">همه</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></FormField>
            <div className="flex items-end"><Button onClick={calc} loading={pending} iconStart={<Calculator size={14} />} className="w-full">محاسبه‌ی پیش‌نمایش</Button></div>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">استهلاک روزشمار از روز پس از آخرین استهلاک ثبت‌شده‌ی هر دارایی؛ دارایی‌های در جریان تکمیل و بدون استهلاک شامل نمی‌شوند. استهلاک تکراری ممکن نیست.</p>
          {error && <Alert variant="danger">{error}</Alert>}
          {ok && <Alert variant="success">{ok}</Alert>}
          {preview && (preview.asset_count === 0 ? <Alert variant="info">در این بازه دارایی‌ای برای استهلاک نیست.</Alert> : (
            <>
              <LinesTable lines={preview.lines} />
              <div className="flex items-center justify-between rounded-md bg-[var(--bg-secondary)] px-4 py-3">
                <span className="text-sm">{toFa(preview.asset_count)} دارایی • جمع استهلاک: <b className="tabular-nums">{money(preview.total)}</b> ریال</span>
                <Button onClick={post} loading={pending} iconStart={<CheckCircle2 size={14} />}>ثبت استهلاک</Button>
              </div>
            </>
          ))}
        </CardContent></Card>
      )}
      <Card><CardContent className="p-0">
        <h2 className="px-5 pt-4 font-semibold">اجراهای استهلاک</h2>
        {runs.length === 0 ? <p className="p-6 text-sm text-[var(--text-tertiary)]">هنوز استهلاکی ثبت نشده است.</p> : (
          <table className="mt-3 w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]"><tr>
              <th className="px-4 py-2.5 text-right font-medium">شماره</th><th className="text-right font-medium">دوره</th><th className="text-right font-medium">دارایی‌ها</th>
              <th className="text-end font-medium">مبلغ</th><th className="text-right font-medium ps-4">سند</th><th className="text-right font-medium">وضعیت</th><th />
            </tr></thead>
            <tbody>{runs.map((r) => (
              <tr key={r.id} className="border-t border-[var(--border-secondary)]">
                <td className="px-4 py-2.5 tabular-nums"><Link className="hover:underline" href={`/tenants/${tenantId}/fixed-assets/depreciation/${r.id}`}>{r.run_no}</Link></td>
                <td className="tabular-nums">{formatDate(r.period_from)} تا {formatDate(r.period_to)}</td>
                <td className="tabular-nums">{toFa(r.asset_count)}</td>
                <td className="text-end tabular-nums">{money(r.total_amount)}</td>
                <td className="ps-4">{r.journal_entry_id ? <Link className="text-xs hover:underline" href={`/tenants/${tenantId}/accounting/journal/${r.journal_entry_id}`}>
                  {r.journal_number ? toFa(r.journal_number) : 'سند'}{r.journal_status === 'final' ? ' (قطعی)' : ''}</Link> : ''}</td>
                <td>{r.status === 'posted' ? <Badge size="sm" variant="success">ثبت‌شده</Badge> : <Badge size="sm" variant="danger">ابطال‌شده</Badge>}</td>
                <td className="px-3 text-end">{canPost && r.status === 'posted' && r.journal_status !== 'final' &&
                  <Button size="sm" variant="ghost" onClick={() => cancel(r)} iconStart={<XCircle size={13} />}>ابطال</Button>}</td>
              </tr>))}
            </tbody>
          </table>
        )}
      </CardContent></Card>
    </div>
  );
}

export function LinesTable({ lines }: { lines: DepreciationLine[] }) {
  return (
    <div className="overflow-x-auto"><table className="w-full text-sm">
      <thead className="text-xs text-[var(--text-tertiary)]"><tr>
        <th className="py-2 text-right font-medium">کد</th><th className="text-right font-medium">دارایی</th><th className="text-right font-medium">گروه</th>
        <th className="text-right font-medium">مرکز هزینه</th><th className="text-right font-medium">بازه</th><th className="text-end font-medium">ارزش ابتدا</th>
        <th className="text-end font-medium">استهلاک دوره</th><th className="text-end font-medium">استهلاک انباشته</th><th className="text-end font-medium">ارزش پایان</th>
      </tr></thead>
      <tbody>{lines.map((l) => (
        <tr key={l.asset_id} className="border-t border-[var(--border-secondary)]">
          <td className="py-2 tabular-nums">{l.asset_code}</td><td>{l.title}</td><td>{l.category_name}</td><td>{l.cost_center_name || 'پیش‌فرض'}</td>
          <td className="tabular-nums text-xs">{formatDate(l.from)} تا {formatDate(l.to)}</td>
          <td className="text-end tabular-nums">{money(l.opening_book_value)}</td><td className="text-end tabular-nums font-medium">{money(l.amount)}</td>
          <td className="text-end tabular-nums">{money(l.accumulated_after)}</td><td className="text-end tabular-nums">{money(l.closing_book_value)}</td>
        </tr>))}
      </tbody>
    </table></div>
  );
}
