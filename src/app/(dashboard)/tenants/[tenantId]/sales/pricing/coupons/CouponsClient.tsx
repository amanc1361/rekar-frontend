'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Ticket, Plus, ArrowRight, Edit2, Trash2, Percent } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { deleteCouponAction } from '@/features/pricing/actions';
import { toFa, formatNumber } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Coupon } from '@/features/pricing/api';

type Props = {
  tenantId: string;
  initialCoupons: Coupon[];
};

export function CouponsClient({ tenantId, initialCoupons }: Props) {
  const [coupons, setCoupons] = useState(initialCoupons);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const today = new Date().toISOString().slice(0, 10);

  const handleDelete = async (id: string, code: string) => {
    if (!await confirmAction(`کوپن «${code}» حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteCouponAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setCoupons((cur) => cur.filter((c) => c.id !== id));
    });
  };

  const getCouponStatus = (c: Coupon): { label: string; variant: 'success' | 'warning' | 'danger' | 'default' } => {
    if (!c.is_active) return { label: 'غیرفعال', variant: 'default' };
    if (c.valid_to < today) return { label: 'منقضی', variant: 'warning' };
    if (c.valid_from > today) return { label: 'منتظر فعال‌سازی', variant: 'default' };
    if (c.max_usage_total !== null && c.current_usage_count >= c.max_usage_total) {
      return { label: 'تمام', variant: 'danger' };
    }
    return { label: 'فعال', variant: 'success' };
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            کوپن‌های تخفیف
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مجموع: {toFa(coupons.length)} کوپن
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="coupons" />
          <Link href={`/tenants/${tenantId}/sales/pricing`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/sales/pricing/coupons/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>کوپن جدید</Button>
          </Link>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {coupons.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Ticket size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <h3 className="font-semibold mb-1">کوپنی تعریف نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              کوپن‌های تخفیف با کد منحصربه‌فرد و اعتبار زمانی
            </p>
            <Link href={`/tenants/${tenantId}/sales/pricing/coupons/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>اولین کوپن</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="p-2 text-start">کد</th>
                    <th className="p-2 text-start">نام</th>
                    <th className="p-2 text-start">نوع</th>
                    <th className="p-2 text-end">مقدار</th>
                    <th className="p-2 text-start">اعتبار</th>
                    <th className="p-2 text-end">استفاده</th>
                    <th className="p-2 text-start">وضعیت</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => {
                    const status = getCouponStatus(c);
                    return (
                      <tr key={c.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--bg-secondary)]/30">
                        <td className="p-2">
                          <code className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-secondary)] tabular-nums" dir="ltr">
                            {c.code}
                          </code>
                        </td>
                        <td className="p-2 text-xs">{c.name}</td>
                        <td className="p-2 text-xs">
                          {c.discount_type === 'percentage' ? (
                            <Badge variant="info" size="sm">
                              <span className="inline-flex items-center gap-0.5">
                                <Percent size={9} />
                                درصدی
                              </span>
                            </Badge>
                          ) : (
                            <Badge variant="default" size="sm">مبلغ ثابت</Badge>
                          )}
                        </td>
                        <td className="p-2 text-end tabular-nums font-medium">
                          {c.discount_type === 'percentage'
                            ? `${toFa(c.discount_value)}٪`
                            : formatNumber(c.discount_value)}
                        </td>
                        <td className="p-2 text-xs tabular-nums" dir="ltr">
                          {formatIsoJalali(c.valid_from)} — {formatIsoJalali(c.valid_to)}
                        </td>
                        <td className="p-2 text-end tabular-nums text-xs">
                          {toFa(c.current_usage_count)}
                          {c.max_usage_total !== null && (
                            <span className="text-[var(--text-tertiary)]">/{toFa(c.max_usage_total)}</span>
                          )}
                        </td>
                        <td className="p-2">
                          <Badge variant={status.variant} size="sm">{status.label}</Badge>
                        </td>
                        <td className="p-2">
                          <div className="flex items-center gap-1 justify-end">
                            <Link href={`/tenants/${tenantId}/sales/pricing/coupons/${c.id}/edit`}>
                              <button
                                type="button" title="ویرایش"
                                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)]"
                              >
                                <Edit2 size={11} />
                              </button>
                            </Link>
                            <button
                              type="button" title="حذف"
                              onClick={() => handleDelete(c.id, c.code)} disabled={pending}
                              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
