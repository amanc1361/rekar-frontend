'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { Save, CheckCircle2, XCircle, Search } from 'lucide-react';
import {
  recordStockCountAction, finalizeStockCountAction, cancelStockCountAction,
} from '@/features/inventory/actions';
import { toPersianDigits } from '@/lib/utils/jalali';
import type { StockCount, StockCountStatus } from '@/types/api';

const STATUS: Record<StockCountStatus, { label: string; variant: 'default' | 'info' | 'success' | 'danger' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  counting: { label: 'در حال شمارش', variant: 'info' },
  completed: { label: 'نهایی‌شده', variant: 'success' },
  cancelled: { label: 'لغو‌شده', variant: 'danger' },
};

function num(s: string | null): number {
  return s == null ? 0 : Number(s);
}

type Props = { tenantId: string; initialCount: StockCount };

export function StockCountDetailClient({ tenantId, initialCount }: Props) {
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [counted, setCounted] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    (initialCount.lines ?? []).forEach((l) => {
      if (l.counted_quantity != null) init[l.variant_id] = l.counted_quantity;
    });
    return init;
  });
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const editable = count.status === 'counting';
  const lines = count.lines ?? [];

  const filtered = useMemo(() => {
    if (!search.trim()) return lines;
    const q = search.trim().toLowerCase();
    return lines.filter((l) =>
      l.product_name.toLowerCase().includes(q) || l.product_code.toLowerCase().includes(q)
    );
  }, [lines, search]);

  // خلاصه‌ی مغایرت بر اساس مقادیر وارد‌شده‌ی فعلی
  const summary = useMemo(() => {
    let surplus = 0, shortage = 0, countedItems = 0;
    lines.forEach((l) => {
      const c = counted[l.variant_id];
      if (c === undefined || c === '') return;
      countedItems += 1;
      const v = Number(c) - num(l.system_quantity);
      if (v > 0) surplus += v;
      else if (v < 0) shortage += Math.abs(v);
    });
    return { surplus, shortage, countedItems };
  }, [lines, counted]);

  function save() {
    setError(null); setSuccess(null);
    const payload = Object.entries(counted)
      .filter(([, v]) => v !== '')
      .map(([product_id, v]) => ({ product_id, counted_quantity: v }));
    if (payload.length === 0) {
      setError('حداقل یک کالا را بشمارید');
      return;
    }
    startTransition(async () => {
      const r = await recordStockCountAction(tenantId, count.id, payload);
      if (r.status === 'error') setError(r.message);
      else {
        setCount(r.data);
        setSuccess('شمارش ذخیره شد');
      }
    });
  }

  function finalize() {
    setError(null); setSuccess(null);
    startTransition(async () => {
      // اول ذخیره، بعد نهایی‌سازی
      const payload = Object.entries(counted)
        .filter(([, v]) => v !== '')
        .map(([product_id, v]) => ({ product_id, counted_quantity: v }));
      if (payload.length > 0) {
        const rec = await recordStockCountAction(tenantId, count.id, payload);
        if (rec.status === 'error') { setError(rec.message); return; }
      }
      const r = await finalizeStockCountAction(tenantId, count.id);
      if (r.status === 'error') setError(r.message);
      else {
        setCount(r.data);
        setSuccess('انبارگردانی نهایی شد و سند تعدیل ثبت گردید');
        router.refresh();
      }
    });
  }

  function cancel() {
    startTransition(async () => {
      const r = await cancelStockCountAction(tenantId, count.id);
      if (r.status === 'error') setError(r.message);
      else router.push(`/tenants/${tenantId}/inventory/stock-counts`);
    });
  }

  const st = STATUS[count.status];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mt-1">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            انبارگردانی {toPersianDigits(count.count_number)}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{count.description || '—'}</p>
        </div>
        <Badge variant={st.variant}>{st.label}</Badge>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {/* خلاصه‌ی مغایرت */}
      {editable && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card><CardContent className="p-3 text-center">
            <p className="text-xs text-[var(--text-muted)]">شمرده‌شده</p>
            <p className="text-lg font-bold tabular-nums">{toPersianDigits(summary.countedItems)} / {toPersianDigits(lines.length)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-3 text-center">
            <p className="text-xs text-[var(--text-muted)]">جمع اضافات</p>
            <p className="text-lg font-bold tabular-nums text-[var(--success)]">+{toPersianDigits(summary.surplus)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-3 text-center">
            <p className="text-xs text-[var(--text-muted)]">جمع کسورات</p>
            <p className="text-lg font-bold tabular-nums text-[var(--danger)]">−{toPersianDigits(summary.shortage)}</p>
          </CardContent></Card>
        </div>
      )}

      {/* جستجو */}
      <div className="relative">
        <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-[var(--text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجوی کالا..."
          className="w-full ps-9 pe-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
        />
      </div>

      {/* جدول شمارش */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2 text-start">کالا</th>
                  <th className="px-3 py-2 text-center w-24">موجودی سیستم</th>
                  <th className="px-3 py-2 text-center w-32">شمارش</th>
                  <th className="px-3 py-2 text-center w-24">مغایرت</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => {
                  const cv = counted[l.variant_id] ?? '';
                  const variance = cv === '' ? null : Number(cv) - num(l.system_quantity);
                  return (
                    <tr key={l.id} className="border-t border-[var(--border-primary)]">
                      <td className="px-3 py-2">
                        <div className="font-medium">{l.product_name}</div>
                        <div className="text-xs text-[var(--text-muted)] font-mono">{l.product_code}</div>
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">{toPersianDigits(num(l.system_quantity))}</td>
                      <td className="px-3 py-2 text-center">
                        {editable ? (
                          <input
                            type="number"
                            inputMode="decimal"
                            value={cv}
                            onChange={(e) => setCounted((p) => ({ ...p, [l.variant_id]: e.target.value }))}
                            dir="ltr"
                            className="w-24 px-2 py-1 text-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)]"
                          />
                        ) : (
                          <span className="tabular-nums">{l.counted_quantity != null ? toPersianDigits(num(l.counted_quantity)) : '—'}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {variance === null ? (
                          <span className="text-[var(--text-muted)]">—</span>
                        ) : variance === 0 ? (
                          <span className="text-[var(--text-muted)]">۰</span>
                        ) : variance > 0 ? (
                          <span className="text-[var(--success)]">+{toPersianDigits(variance)}</span>
                        ) : (
                          <span className="text-[var(--danger)]">−{toPersianDigits(Math.abs(variance))}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* اقدامات */}
      {editable && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={save} loading={pending} iconStart={<Save size={16} />}>
            ذخیره شمارش
          </Button>
          <Button variant="primary" onClick={finalize} loading={pending} iconStart={<CheckCircle2 size={16} />}>
            نهایی‌سازی و ثبت سند تعدیل
          </Button>
          <Button variant="ghost" onClick={cancel} loading={pending} iconStart={<XCircle size={16} />}>
            لغو انبارگردانی
          </Button>
        </div>
      )}
    </div>
  );
}
