'use client';

import { useEffect, useState, useTransition } from 'react';
import { Plus, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { lineTrackingAction, setLineBatchesAction, setLineSerialsAction } from './actions';
import type { BatchCount, CountLine, SerialCount } from './types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

const toLatin = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٬,]/g, '').trim();
const fmt = (s: string | null) => (s === null || s === '' ? '—' : Number(s).toLocaleString('fa-IR', { maximumFractionDigits: 4 }));
const cell = 'h-8 w-full rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';

type BatchRow = { key: string; batch_number: string; system: string; counted: string; production_date: string; expiration_date: string; isNew: boolean };

/**
 * شمارش بچ‌به‌بچ یا سریال‌به‌سریال (فقط برای کالای ردیابی‌دار — رابط تدریجی).
 * بچ: همه‌ی بچ‌های snapshot باید مقدار بگیرند (صفر یعنی یافت نشد) و بچ تازه‌ی یافت‌شده اضافه می‌شود.
 * سریال: سریال‌های یافت‌شده؛ گم‌شده ← کسری، غیرمنتظره ← فزونی، حتی با تعداد برابر.
 */
export function TrackingPanel({ tenantId, countId, line, readOnly, onClose, onSaved }: {
  tenantId: string; countId: string; line: CountLine; readOnly: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [serials, setSerials] = useState<SerialCount[]>([]);
  const [serialText, setSerialText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pending, start] = useTransition();
  const batch = line.tracking_type === 'batch';

  useEffect(() => {
    let alive = true;
    lineTrackingAction(tenantId, countId, line.id).then((r) => {
      if (!alive) return;
      if (r.status === 'error') return setError(r.message);
      setBatches(r.data.batches.map((b: BatchCount) => ({ key: b.id, batch_number: b.batch_number, system: b.system_quantity_snapshot,
        counted: b.counted_quantity ?? '', production_date: b.production_date ?? '', expiration_date: b.expiration_date ?? '', isNew: false })));
      setSerials(r.data.serials);
      setSerialText(r.data.serials.filter((s) => s.counted).map((s) => s.serial_number).join('\n'));
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [tenantId, countId, line.id]);

  const update = (key: string, patch: Partial<BatchRow>) => setBatches((bs) => bs.map((b) => (b.key === key ? { ...b, ...patch } : b)));
  const save = () => start(async () => {
    setError(null);
    const r = batch
      ? await setLineBatchesAction(tenantId, countId, line.id, line.version, batches.map((b) => ({
          batch_number: b.batch_number.trim(), counted_quantity: toLatin(b.counted) || '',
          production_date: b.production_date || null, expiration_date: b.expiration_date || null })))
      : await setLineSerialsAction(tenantId, countId, line.id, line.version, serialText.split(/[\n,،]/).map((s) => s.trim()).filter(Boolean));
    if (r.status === 'error') return setError(r.message);
    onSaved();
  });

  const counted = new Set(serialText.split(/[\n,،]/).map((s) => s.trim()).filter(Boolean));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-[var(--bg-elevated,var(--bg-primary))] shadow-xl" onMouseDown={(e) => e.stopPropagation()} role="dialog">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-3">
          <h2 className="font-semibold">{batch ? 'شمارش بچ‌ها' : 'شمارش سریال‌ها'} — {line.product_code} {line.product_name}</h2>
          <button type="button" aria-label="بستن" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="space-y-3 p-5">
          {error && <Alert variant="danger">{error}</Alert>}
          {!loaded && !error && <p className="text-sm text-[var(--text-tertiary)]">در حال بارگذاری…</p>}
          {loaded && batch && (
            <>
              <table className="w-full text-sm">
                <thead className="text-xs text-[var(--text-secondary)]"><tr>{['شماره‌ی بچ', 'انقضا', 'موجودی سیستم', 'شمارش‌شده'].map((h) => <th key={h} className="px-2 py-1 text-start font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.key} className="border-t border-[var(--border-primary)]">
                      <td className="px-2 py-1">{b.isNew && !readOnly
                        ? <input className={cell} dir="ltr" value={b.batch_number} placeholder="شماره‌ی بچ" onChange={(e) => update(b.key, { batch_number: e.target.value })} />
                        : <span className="font-mono">{b.batch_number}</span>}</td>
                      <td className="px-2 py-1">{b.isNew && !readOnly
                        ? <JalaliDateInput className={cell} value={b.expiration_date} onChange={(isoDate) => update(b.key, { expiration_date: isoDate })} />
                        : (b.expiration_date ? new Date(b.expiration_date).toLocaleDateString('fa-IR') : '—')}</td>
                      <td className="px-2 py-1 tabular-nums">{fmt(b.system)}</td>
                      <td className="px-2 py-1">{readOnly ? fmt(b.counted) :
                        <input className={cell} dir="ltr" inputMode="decimal" placeholder="شمارش نشده" value={b.counted} onChange={(e) => update(b.key, { counted: e.target.value })} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!readOnly && (
                <button type="button" className="flex items-center gap-1 text-sm text-[var(--color-brand-600)] hover:underline"
                  onClick={() => setBatches((bs) => [...bs, { key: `n${bs.length}-${Date.now()}`, batch_number: '', system: '0', counted: '', production_date: '', expiration_date: '', isNew: true }])}>
                  <Plus size={14} /> بچ یافت‌شده‌ی جدید
                </button>
              )}
              <p className="text-xs text-[var(--text-tertiary)]">مقدار همه‌ی بچ‌ها به واحد اصلی ({line.base_unit}) است؛ صفر یعنی بچ یافت نشد.</p>
            </>
          )}
          {loaded && !batch && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {serials.filter((s) => s.expected).map((s) => (
                  <span key={s.serial_number} className={`rounded px-2 py-0.5 font-mono text-xs ${counted.has(s.serial_number) ? 'bg-[var(--success)]/15 text-[var(--success)]' : 'bg-[var(--danger)]/15 text-[var(--danger)]'}`}>
                    {s.serial_number}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[var(--text-tertiary)]">سبز: یافت شد؛ قرمز: هنوز یافت نشده (کسری). سریال‌های یافت‌شده را هر کدام در یک خط بنویسید یا اسکن کنید؛ سریالِ غیرمنتظره فزونی ثبت می‌شود.</p>
              <textarea className="h-40 w-full rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 font-mono text-sm" dir="ltr"
                readOnly={readOnly} value={serialText} onChange={(e) => setSerialText(e.target.value)} />
            </>
          )}
        </div>
        {!readOnly && loaded && (
          <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] px-5 py-3">
            <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
            <Button type="button" variant="primary" loading={pending} onClick={save}>ذخیره‌ی شمارش</Button>
          </div>
        )}
      </div>
    </div>
  );
}
