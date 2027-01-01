'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { orderVarianceAction } from '@/features/manufacturing/actions';
import { cn, formatNumber, toFa } from '@/lib/utils';
import type { ProductionVariance } from '@/types/api';

type Props = { tenantId: string; orderId: string; hasProduction: boolean };

/**
 * VariancePanel — «برنامه چه بود و واقعاً چه شد؟»
 *
 * دو انحراف: مقدار تولید (تولیدشده − برنامه) و مصرف مواد
 * (مقدار استاندارد برای تولید واقعی، در برابر مصرف واقعی).
 * مصرف بیشتر از استاندارد قرمز، کمتر سبز.
 */
export function VariancePanel({ tenantId, orderId, hasProduction }: Props) {
  const [data, setData] = useState<ProductionVariance | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || data || loading) return;
    setLoading(true);
    orderVarianceAction(tenantId, orderId)
      .then((r) => { if (r.status === 'success') setData(r.data); else setError(r.message); })
      .finally(() => setLoading(false));
  }, [open, data, loading, tenantId, orderId]);

  if (!hasProduction) return null;

  const sign = (v: string) => {
    const n = Number(v || 0);
    if (n > 0) return { cls: 'text-[var(--danger)]', icon: <TrendingUp size={12} />, txt: `+${formatNumber(String(Math.abs(n)))}` };
    if (n < 0) return { cls: 'text-[var(--success)]', icon: <TrendingDown size={12} />, txt: `−${formatNumber(String(Math.abs(n)))}` };
    return { cls: 'text-[var(--text-tertiary)]', icon: null, txt: '۰' };
  };

  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-5 py-4 text-start"
      >
        <span className="flex items-center gap-2">
          <Scale size={18} className="text-[var(--color-brand-600)]" />
          <span>
            <span className="block text-base font-semibold text-[var(--text-primary)]">تحلیل انحراف</span>
            <span className="block text-xs text-[var(--text-tertiary)]">
              برنامه در برابر واقعی — مقدار تولید و مصرف مواد
            </span>
          </span>
        </span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-[var(--border-primary)] pt-4">
          {loading && <div className="py-6 text-center"><Loader2 size={18} className="mx-auto animate-spin text-[var(--text-tertiary)]" /></div>}
          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

          {data && (
            <div className="space-y-4">
              {/* خلاصه‌ی مقدار */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="برنامه" value={formatNumber(data.planned_quantity)} />
                <Stat label="تولیدشده" value={formatNumber(data.produced_quantity)} />
                <Stat label="ضایعات" value={formatNumber(data.wasted_quantity)} />
                <Stat
                  label="انحراف مقدار"
                  value={sign(data.quantity_variance).txt}
                  cls={Number(data.quantity_variance) < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'}
                />
              </div>

              {/* جدول مواد */}
              {(data.materials?.length ?? 0) > 0 ? (
                <div className="rounded-lg border border-[var(--border-primary)] overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-3 py-2 text-start font-medium">ماده</th>
                        <th className="px-3 py-2 text-end font-medium">استاندارد</th>
                        <th className="px-3 py-2 text-end font-medium">واقعی</th>
                        <th className="px-3 py-2 text-end font-medium">انحراف مقدار</th>
                        <th className="px-3 py-2 text-end font-medium">انحراف بها</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.materials ?? []).map((m) => {
                        const q = sign(m.qty_variance);
                        const c = sign(m.cost_variance);
                        return (
                          <tr key={m.product_id} className="border-t border-[var(--border-primary)]">
                            <td className="px-3 py-2">
                              <div className="text-[var(--text-primary)]">{m.product_name}</div>
                              <div className="text-[11px] text-[var(--text-tertiary)] font-mono">{m.product_code}</div>
                            </td>
                            <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                              {formatNumber(m.standard_qty)}<span className="text-[11px] text-[var(--text-tertiary)]"> {m.unit}</span>
                            </td>
                            <td className="px-3 py-2 text-end tabular-nums">{formatNumber(m.actual_qty)}</td>
                            <td className={cn('px-3 py-2 text-end tabular-nums', q.cls)}>
                              <span className="inline-flex items-center gap-1 justify-end">{q.icon}{q.txt}</span>
                            </td>
                            <td className={cn('px-3 py-2 text-end tabular-nums', c.cls)}>{c.txt}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-semibold">
                        <td className="px-3 py-2">جمع مواد</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(data.standard_material_cost)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(data.actual_material_cost)}</td>
                        <td className="px-3 py-2" />
                        <td className={cn('px-3 py-2 text-end tabular-nums', sign(data.material_cost_variance).cls)}>
                          {sign(data.material_cost_variance).txt}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-tertiary)] py-4 text-center">
                  هنوز حواله‌ی موادی برای این سفارش ثبت نشده
                </p>
              )}

              <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
                <span className="text-[var(--text-secondary)]">
                  بهای تمام‌شده واقعی: <b className="text-[var(--text-primary)] tabular-nums">{formatNumber(data.total_actual_cost)}</b>
                  {Number(data.overhead_cost) > 0 && (
                    <span className="text-xs text-[var(--text-tertiary)]"> (شامل سربار {formatNumber(data.overhead_cost)})</span>
                  )}
                </span>
                <ExcelButton tenantId={tenantId} url={`/api/v1/manufacturing/orders/${orderId}/variance?format=xlsx`} />
              </div>

              <p className="text-xs text-[var(--text-tertiary)]">
                مقدار استاندارد بر مبنای <b>تولید واقعی</b> ({toFa(formatNumber(data.produced_quantity))}) محاسبه شده،
                نه مقدار برنامه‌ریزی‌شده — تا انحراف مصرف از انحراف مقدار تولید جدا بماند.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, cls }: { label: string; value: string; cls?: string }) {
  return (
    <div className="rounded-lg bg-[var(--bg-secondary)] p-3">
      <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
      <div className={cn('mt-0.5 text-lg font-semibold tabular-nums', cls ?? 'text-[var(--text-primary)]')}>{value}</div>
    </div>
  );
}
