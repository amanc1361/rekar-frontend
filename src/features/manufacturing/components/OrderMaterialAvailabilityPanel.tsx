'use client';
import { useEffect, useState, useTransition } from 'react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { orderAvailabilityAction } from '../actions';
import type { OrderMaterialAvailability } from '../api/routing';
import { formatNumber } from '@/lib/utils';
export function OrderMaterialAvailabilityPanel({ tenantId, orderId, version }: { tenantId: string; orderId: string; version: string }) {
  const [opened, setOpened] = useState(false);
  const [result, setResult] = useState<OrderMaterialAvailability | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, transition] = useTransition();
  useEffect(() => {
    if (!opened) return;
    let active = true;
    transition(async () => {
      const r = await orderAvailabilityAction(tenantId, orderId);
      if (!active) return;
      if (r.status === 'error') setError(r.message); else { setResult(r.data); setError(null); }
    });
    return () => { active = false; };
  }, [tenantId, orderId, version, opened]);
  return <Card><CardContent className="p-4 space-y-3">
    <div className="flex justify-between gap-2 items-center"><h2 className="font-semibold">تأمین مواد همین دستور</h2><Button size="sm" variant="outline" loading={pending} onClick={() => setOpened((v) => !v)}>{opened ? 'بستن بررسی' : 'بررسی تأمین'}</Button></div>
    <p className="text-xs text-[var(--text-tertiary)]">نیاز نسخه فرمول دستور، پس از کسر مصرف خالص ثبت‌شده، با موجودی و رزروهای فعلی انبار مقایسه می‌شود. این بررسی به‌تنهایی موجودی را رزرو نمی‌کند.</p>
    {error && <Alert variant="danger">{error}</Alert>}
    {opened && result && <>
      <Alert variant={result.all_sufficient ? 'success' : 'warning'}>{result.all_sufficient ? 'مواد موردنیاز فعلاً قابل تأمین است.' : 'کمبود مواد وجود دارد؛ پیش از آزادسازی تأمین را تعیین تکلیف کنید.'}</Alert>
      <div className="overflow-x-auto"><table className="w-full text-sm min-w-[640px]"><thead className="text-xs text-[var(--text-tertiary)]"><tr>{['ماده', 'واحد', 'نیاز ناخالص', 'مصرف خالص', 'نیاز باقی‌مانده', 'موجودی', 'رزرو', 'در دسترس', 'کمبود'].map((h) => <th key={h} className="p-2 text-start font-medium">{h}</th>)}</tr></thead><tbody>{result.rows.map((r) => <tr key={r.variant_id} className="border-t border-[var(--border-secondary)]"><td className="p-2">{r.product_name}<span className="block text-xs text-[var(--text-tertiary)]">{r.product_code}</span></td><td className="p-2">{r.unit}</td>{[r.gross_required, r.issued, r.required, r.on_hand, r.reserved, r.available, r.shortage].map((v, i) => <td key={i} className="p-2 tabular-nums">{formatNumber(v)}</td>)}</tr>)}</tbody></table></div>
    </>}
  </CardContent></Card>;
}
