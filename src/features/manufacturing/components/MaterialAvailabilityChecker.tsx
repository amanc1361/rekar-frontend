'use client';

import { useState, useTransition } from 'react';
import { Card, CardContent, Button, Alert, Badge, Input } from '@/components/ui';
import { PackageCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { checkAvailabilityAction } from '@/features/manufacturing/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { MaterialAvailability } from '@/features/manufacturing/types';

type Props = {
  tenantId: string; bomId: string;
  /** انبارها برای محدودکردن بررسی؛ بی‌انتخاب = مجموع همه‌ی انبارها */
  warehouses?: { id: string; name: string }[];
  defaultWarehouseId?: string | null;
  defaultQuantity?: string;
  /** توضیح جایگزین (مثلاً «انبار مبدأ این سفارش») */
  hint?: string;
};

export function MaterialAvailabilityChecker({ tenantId, bomId, warehouses = [], defaultWarehouseId, defaultQuantity, hint }: Props) {
  const [quantity, setQuantity] = useState(defaultQuantity ?? '1');
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId ?? '');
  const [result, setResult] = useState<MaterialAvailability | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run() {
    setError(null);
    startTransition(async () => {
      const r = await checkAvailabilityAction(tenantId, bomId, quantity.trim() || '1', warehouseId || undefined);
      if (r.status === 'error') setError(r.message);
      else setResult(r.data);
    });
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="font-semibold flex items-center gap-2">
            <PackageCheck size={16} /> بررسی کفایت مواد
          </h2>
          <div className="flex items-end gap-2">
            {warehouses.length > 0 && (
              <div>
                <label className="text-xs mb-1 block text-[var(--text-tertiary)]">انبار</label>
                <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}
                  className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
                  <option value="">همه‌ی انبارها</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="text-xs mb-1 block text-[var(--text-tertiary)]">مقدار تولید</label>
              <Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" className="max-w-[120px]" />
            </div>
            <Button variant="primary" size="sm" onClick={run} loading={pending} iconStart={<PackageCheck size={14} />}>
              بررسی موجودی
            </Button>
          </div>
        </div>

        <p className="text-sm text-[var(--text-tertiary)] mb-4">
          {hint ?? 'مواد موردنیاز برای این مقدار تولید (به واحد اصلی کالا) با موجودی فعلی انبار مقایسه می‌شود تا کمبودها مشخص شوند'}
        </p>

        {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

        {result && (
          <div className="space-y-4">
            {/* خلاصه */}
            <div className="flex flex-wrap items-center gap-3">
              {result.all_sufficient ? (
                <Badge variant="success" size="sm">
                  <CheckCircle2 size={13} className="ms-1" /> موجودی برای تولید {toFa(result.target_quantity)} واحد کافی است
                </Badge>
              ) : (
                <Badge variant="danger" size="sm">
                  <AlertTriangle size={13} className="ms-1" /> موجودی کافی نیست
                </Badge>
              )}
              <span className="text-sm text-[var(--text-secondary)]">
                حداکثر قابل تولید با موجودی فعلی:{' '}
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{toFa(result.can_produce)}</span> واحد
              </span>
            </div>

            {/* جدول مواد */}
            <div className="rounded-lg border border-[var(--border-primary)] overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] text-xs">
                    <th className="text-start p-2.5 font-medium">ماده</th>
                    <th className="text-center p-2.5 font-medium">موردنیاز</th>
                    <th className="text-center p-2.5 font-medium">موجودی</th>
                    <th className="text-center p-2.5 font-medium">کمبود</th>
                    <th className="text-center p-2.5 font-medium">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.product_id} className="border-t border-[var(--border-primary)]">
                      <td className="p-2.5">
                        <div className="font-medium text-[var(--text-primary)]">{row.product_name}</div>
                        <div className="text-xs text-[var(--text-tertiary)]" dir="ltr">{row.product_code}</div>
                      </td>
                      <td className="p-2.5 text-center tabular-nums">{formatNumber(row.required)} {row.unit}</td>
                      <td className="p-2.5 text-center tabular-nums">{formatNumber(row.available)} {row.unit}</td>
                      <td className="p-2.5 text-center tabular-nums">
                        {row.sufficient ? '—' : (
                          <span className="text-[var(--danger)]">{formatNumber(row.shortage)} {row.unit}</span>
                        )}
                      </td>
                      <td className="p-2.5 text-center">
                        {row.sufficient ? (
                          <span className="inline-flex items-center gap-1 text-[var(--success)] text-xs">
                            <CheckCircle2 size={13} /> کافی
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[var(--danger)] text-xs">
                            <AlertTriangle size={13} /> کمبود
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
