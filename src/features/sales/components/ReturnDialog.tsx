'use client';

import { useState, useEffect, useTransition, useMemo } from 'react';
import { RotateCcw, X, AlertTriangle, Save, Package } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import {
  getReturnableQuantitiesAction, createReturnFromInvoiceAction,
} from '@/features/sales/actions';
import { formatNumber, toFa, toEn } from '@/lib/utils';
import type { ReturnableQuantity } from '@/features/sales/api';
import type { Product } from '@/types/api';

type Props = {
  tenantId: string;
  invoiceId: string;
  invoiceNumber: number;
  productMap: Map<string, Product>;
  onClose: () => void;
  onSuccess: (returnId: string) => void;
};

type LineState = {
  product_id: string;
  product_name: string;
  product_code: string;
  original: string;
  already_returned: string;
  max_returnable: string;
  unit_price: string;
  // user input
  quantity: string;
};

export function ReturnDialog({
  tenantId, invoiceId, invoiceNumber, productMap, onClose, onSuccess,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [lines, setLines] = useState<LineState[]>([]);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const r = await getReturnableQuantitiesAction(tenantId, invoiceId);
      if (cancelled) return;
      if (r.status === 'error') {
        setError(r.message);
        setLoading(false);
        return;
      }
      setLines(
        r.data.map((q: ReturnableQuantity) => {
          const p = productMap.get(q.product_id);
          return {
            product_id: q.product_id,
            product_name: p?.name ?? '—',
            product_code: p?.code ?? '—',
            original: q.original_quantity,
            already_returned: q.returned_quantity,
            max_returnable: q.returnable_quantity,
            unit_price: q.unit_price,
            quantity: '0',
          };
        }),
      );
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId, invoiceId, productMap]);

  // محاسبه مبلغ تخمینی برگشت
  const estimatedAmount = useMemo(() => {
    return lines.reduce((sum, l) => {
      const q = Number(l.quantity) || 0;
      const p = Number(l.unit_price) || 0;
      return sum + q * p;
    }, 0);
  }, [lines]);

  const handleQtyChange = (productId: string, value: string) => {
    setLines((cur) =>
      cur.map((l) => {
        if (l.product_id !== productId) return l;
        // clamp to max
        const v = toEn(value);
        const n = Number(v);
        const max = Number(l.max_returnable);
        if (n > max) return { ...l, quantity: l.max_returnable };
        if (n < 0) return { ...l, quantity: '0' };
        return { ...l, quantity: v };
      }),
    );
  };

  const handleSubmit = () => {
    setError(null);

    const lineInputs = lines
      .filter((l) => Number(l.quantity) > 0)
      .map((l) => ({ product_id: l.product_id, quantity: l.quantity }));

    if (lineInputs.length === 0) {
      setError('حداقل یک ردیف با مقدار مثبت برای برگشت لازم است');
      return;
    }

    startTransition(async () => {
      const r = await createReturnFromInvoiceAction(tenantId, invoiceId, {
        reason: reason.trim(),
        lines: lineInputs,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      onSuccess(r.data.id);
    });
  };

  const allReturnable = lines.length > 0 && lines.every((l) => Number(l.max_returnable) === 0);
  const noneSelected = lines.every((l) => Number(l.quantity) === 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <Card
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto"
        onClick={(e: any) => e.stopPropagation()}
      >
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <RotateCcw size={16} />
              برگشت از فاکتور شماره {toFa(invoiceNumber)}
            </h3>
            <button onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
              <X size={14} />
            </button>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-[var(--text-tertiary)]">
              در حال بارگذاری اطلاعات فاکتور…
            </div>
          ) : (
            <>
              {error && <Alert variant="danger">{error}</Alert>}

              {allReturnable && (
                <Alert variant="info">
                  <div className="flex items-start gap-2 text-xs">
                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                    <p>
                      تمام مقادیر این فاکتور قبلاً برگشت داده شده‌اند. امکان برگشت بیشتر وجود ندارد.
                    </p>
                  </div>
                </Alert>
              )}

              <div className="text-xs text-[var(--text-tertiary)]">
                <Package size={11} className="inline me-1" />
                مقدار قابل برگشت = مقدار اصلی − مقدار برگشت‌های قبلی. می‌توانید برای هر محصول مقدار دلخواه (≤ قابل برگشت) وارد کنید.
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                    <tr>
                      <th className="p-2 text-start">محصول</th>
                      <th className="p-2 text-end">مقدار اصلی</th>
                      <th className="p-2 text-end">برگشتی قبلی</th>
                      <th className="p-2 text-end">قابل برگشت</th>
                      <th className="p-2 text-end">قیمت واحد</th>
                      <th className="p-2 text-end">برگشت این بار</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l) => (
                      <tr
                        key={l.product_id}
                        className="border-b border-[var(--border-primary)] last:border-0"
                      >
                        <td className="p-2">
                          <div className="text-xs">
                            <span className="tabular-nums" dir="ltr">{l.product_code}</span>
                            <span className="mx-1">—</span>
                            <span>{l.product_name}</span>
                          </div>
                        </td>
                        <td className="p-2 text-end tabular-nums text-xs">
                          {toFa(l.original)}
                        </td>
                        <td className="p-2 text-end tabular-nums text-xs text-[var(--text-tertiary)]">
                          {Number(l.already_returned) > 0 ? toFa(l.already_returned) : '—'}
                        </td>
                        <td className="p-2 text-end tabular-nums text-xs font-medium">
                          {Number(l.max_returnable) > 0 ? (
                            <span className="text-[var(--success,#15803d)]">
                              {toFa(l.max_returnable)}
                            </span>
                          ) : (
                            <span className="text-[var(--text-tertiary)]">۰</span>
                          )}
                        </td>
                        <td className="p-2 text-end tabular-nums text-xs">
                          {formatNumber(l.unit_price)}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={toFa(l.quantity)}
                            onChange={(e) => handleQtyChange(l.product_id, e.target.value)}
                            disabled={Number(l.max_returnable) === 0 || pending}
                            className="w-24 h-8 px-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums text-end disabled:opacity-50"
                            dir="ltr"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                  دلیل برگشت (اختیاری)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  disabled={pending}
                  placeholder="مثلاً: ناقص بودن کالا، اعتراض مشتری…"
                  className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                />
              </div>

              {/* خلاصه */}
              {estimatedAmount > 0 && (
                <div className="p-3 rounded-md bg-[var(--bg-secondary)]/40 border border-[var(--border-primary)]">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">مبلغ تخمینی برگشت:</span>
                    <span className="font-bold tabular-nums">
                      {formatNumber(estimatedAmount)} ریال
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)] mt-1">
                    مبلغ نهایی پس از محاسبه تخفیف و مالیات دائم می‌شود
                  </p>
                </div>
              )}

              <Alert variant="info">
                <div className="text-xs space-y-0.5">
                  <p>• یک سند برگشت در حالت <strong>پیش‌نویس</strong> ساخته می‌شود.</p>
                  <p>• پس از تأیید دائم: موجودی کالاها به انبار <strong>برمی‌گردد</strong> و سند حسابداری معکوس به‌صورت خودکار ثبت می‌شود.</p>
                </div>
              </Alert>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
                <Button variant="ghost" onClick={onClose} disabled={pending}>
                  انصراف
                </Button>
                <Button
                  variant="primary"
                  iconStart={<Save size={14} />}
                  onClick={handleSubmit}
                  loading={pending}
                  disabled={noneSelected || allReturnable}
                >
                  ایجاد سند برگشت
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
