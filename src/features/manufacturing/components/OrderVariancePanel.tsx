'use client';

import { useState, useTransition } from 'react';
import { Card, CardContent, Button, Alert, Badge } from '@/components/ui';
import { TrendingUp, TrendingDown, Minus, BarChart3 } from 'lucide-react';
import { orderVarianceAction } from '@/features/manufacturing/actions';
import { formatNumber } from '@/lib/utils';
import type { ProductionVariance } from '@/features/manufacturing/types';

type Props = { tenantId: string; orderId: string };

export function OrderVariancePanel({ tenantId, orderId }: Props) {
  const [data, setData] = useState<ProductionVariance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run() {
    setError(null);
    startTransition(async () => {
      const r = await orderVarianceAction(tenantId, orderId);
      if (r.status === 'error') setError(r.message);
      else setData(r.data);
    });
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2">
            <BarChart3 size={16} /> تحلیل انحراف (برنامه‌ریزی در برابر واقعی)
          </h2>
          <Button variant="outline" size="sm" onClick={run} loading={pending}>
            {data ? 'به‌روزرسانی' : 'محاسبه انحراف'}
          </Button>
        </div>

        {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

        {!data && !error && (
          <p className="text-sm text-[var(--text-muted)] text-center py-3">
            برای مقایسه‌ی مصرف استاندارد فرمول با مصرف واقعی، روی «محاسبه انحراف» بزنید
          </p>
        )}

        {data && (
          <div className="space-y-5">
            {/* انحراف مقدار تولید */}
            <div className="grid grid-cols-3 gap-3">
              <VarBox label="برنامه‌ریزی" value={data.planned_quantity} />
              <VarBox label="تولیدشده" value={data.produced_quantity} />
              <VarBox label="انحراف مقدار" value={data.quantity_variance} variance />
            </div>

            {/* جدول انحراف مواد */}
            <div>
              <h3 className="text-sm font-medium mb-2 text-[var(--text-secondary)]">انحراف مصرف مواد</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-[var(--text-muted)]">
                    <tr className="border-b border-[var(--border-primary)]">
                      <th className="px-2 py-1.5 text-start">کالا</th>
                      <th className="px-2 py-1.5 text-end">استاندارد</th>
                      <th className="px-2 py-1.5 text-end">واقعی</th>
                      <th className="px-2 py-1.5 text-end">انحراف مقدار</th>
                      <th className="px-2 py-1.5 text-end">انحراف هزینه</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.materials.map((m) => {
                      const qv = Number(m.qty_variance);
                      return (
                        <tr key={m.product_id} className="border-b border-[var(--border-primary)]">
                          <td className="px-2 py-1.5">
                            <span className="tabular-nums text-xs text-[var(--text-muted)] me-1">{m.product_code}</span>
                            {m.product_name}
                          </td>
                          <td className="px-2 py-1.5 text-end tabular-nums">{formatNumber(m.standard_qty)}</td>
                          <td className="px-2 py-1.5 text-end tabular-nums">{formatNumber(m.actual_qty)}</td>
                          <td className="px-2 py-1.5 text-end">
                            <VarianceTag value={qv} text={formatNumber(m.qty_variance)} />
                          </td>
                          <td className="px-2 py-1.5 text-end">
                            <VarianceTag value={Number(m.cost_variance)} text={formatNumber(m.cost_variance)} money />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* جمع‌بندی هزینه */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-primary)]">
              <div className="p-3 rounded-lg bg-[var(--bg-secondary)]">
                <p className="text-xs text-[var(--text-muted)] mb-1">بهای استاندارد مواد</p>
                <p className="text-sm font-medium tabular-nums">{formatNumber(data.standard_material_cost)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-secondary)]">
                <p className="text-xs text-[var(--text-muted)] mb-1">بهای واقعی مواد</p>
                <p className="text-sm font-medium tabular-nums">{formatNumber(data.actual_material_cost)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-secondary)]">
                <p className="text-xs text-[var(--text-muted)] mb-1">انحراف کل مواد</p>
                <VarianceTag value={Number(data.material_cost_variance)} text={formatNumber(data.material_cost_variance)} money large />
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function VarBox({ label, value, variance }: { label: string; value: string; variance?: boolean }) {
  const n = Number(value);
  return (
    <div className="p-3 rounded-lg bg-[var(--bg-secondary)]">
      <p className="text-xs text-[var(--text-muted)] mb-1">{label}</p>
      {variance ? (
        <VarianceTag value={n} text={formatNumber(value)} large />
      ) : (
        <p className="text-base font-bold tabular-nums">{formatNumber(value)}</p>
      )}
    </div>
  );
}

function VarianceTag({ value, text, money, large }: { value: number; text: string; money?: boolean; large?: boolean }) {
  const cls = large ? 'text-base font-bold' : 'text-sm font-medium';
  if (value === 0) {
    return <span className={`tabular-nums inline-flex items-center gap-1 text-[var(--text-muted)] ${cls}`}><Minus size={13} /> ۰</span>;
  }
  // انحراف مثبت (مصرف/هزینه‌ی بیشتر) نامطلوب = قرمز؛ منفی (صرفه‌جویی) = سبز
  const color = value > 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]';
  const Icon = value > 0 ? TrendingUp : TrendingDown;
  return (
    <span className={`tabular-nums inline-flex items-center gap-1 ${color} ${cls}`}>
      <Icon size={13} /> {value > 0 ? '+' : ''}{text}{money ? '' : ''}
    </span>
  );
}
