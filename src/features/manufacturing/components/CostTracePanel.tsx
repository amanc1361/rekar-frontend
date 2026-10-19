'use client';

// ردیابی بهای دستور تولید: هر ردیف مصرف/برگشت ← سند انبار ← بهای واقعی (منبع: انبار)؛ دستمزد/سربار از تولید
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Route } from 'lucide-react';
import { Badge, Card, CardContent } from '@/components/ui';
import { formatDate, formatNumber, toFa } from '@/lib/utils';
import { costTraceAction } from '../actions';
import type { CostTrace } from '../types';

export function CostTracePanel({ tenantId, orderId, version }: { tenantId: string; orderId: string; version?: string }) {
  const [t, setT] = useState<CostTrace | null>(null);
  useEffect(() => {
    costTraceAction(tenantId, orderId).then((r) => r.status === 'success' && setT(r.data));
  }, [tenantId, orderId, version]);
  if (!t) return null;
  const box = (label: string, v: string, strong = false) => (
    <div><p className="text-xs text-[var(--text-tertiary)]">{label}</p><p className={`mt-1 tabular-nums ${strong ? 'font-bold' : ''}`}>{formatNumber(v)}</p></div>
  );
  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2"><Route size={16} /> ردیابی بهای تمام‌شده</h2>
          <Badge variant={t.cost_status === 'final' ? 'success' : 'warning'} size="sm">{t.cost_status === 'final' ? 'بهای نهایی' : 'بهای باز'}</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
          {box('مواد خالص (از انبار)', t.material_cost)}{box('دستمزد', t.labor_cost)}{box('سربار', t.overhead_cost)}
          {box('بهای کل دستور', t.total_cost, true)}{box('تخصیص‌یافته به رسیدها', t.allocated_cost)}{box('در جریان ساخت', t.in_process_cost)}
        </div>
        {t.lines.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-tertiary)]">
                <tr><th className="text-right font-medium pb-2">سند</th><th className="text-right font-medium pb-2">تاریخ</th><th className="text-right font-medium pb-2">ماده</th>
                  <th className="text-end font-medium pb-2">مقدار</th><th className="text-end font-medium pb-2">فی (انبار)</th><th className="text-end font-medium pb-2">مبلغ</th>
                  <th className="text-right font-medium pb-2">سند انبار</th></tr>
              </thead>
              <tbody>
                {t.lines.map((l, i) => (
                  <tr key={i} className="border-t border-[var(--border-secondary)]">
                    <td className="py-1.5"><span className="font-mono text-xs">{l.document_no}</span> <span className="text-xs text-[var(--text-tertiary)]">{l.kind === 'issue' ? 'حواله' : 'برگشت'}</span></td>
                    <td className="py-1.5 text-xs">{formatDate(l.date)}</td>
                    <td className="py-1.5">{l.product_name}</td>
                    <td className="py-1.5 text-end tabular-nums">{formatNumber(l.quantity)}</td>
                    <td className="py-1.5 text-end tabular-nums">{formatNumber(l.unit_cost)}</td>
                    <td className="py-1.5 text-end tabular-nums">{l.kind === 'return' ? '−' : ''}{formatNumber(l.total_cost)}</td>
                    <td className="py-1.5 text-xs">
                      {l.inventory_transaction_id
                        ? <Link className="hover:underline" href={`/tenants/${tenantId}/inventory/documents/${l.inventory_transaction_id}`}>{toFa(l.inventory_number ?? '')}</Link>
                        : l.legacy ? <Badge variant="default" size="sm">قدیمی — بهای دستی</Badge> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
