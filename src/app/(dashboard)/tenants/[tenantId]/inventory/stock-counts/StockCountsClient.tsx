'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { ClipboardCheck, Plus, ChevronLeft } from 'lucide-react';
import { startStockCountAction } from '@/features/inventory/actions';
import { toPersianDigits, formatIsoJalali } from '@/lib/utils/jalali';
import type { StockCount, StockCountStatus, Warehouse } from '@/types/api';

const STATUS_LABELS: Record<StockCountStatus, { label: string; variant: 'default' | 'info' | 'success' | 'danger' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  counting: { label: 'در حال شمارش', variant: 'info' },
  completed: { label: 'نهایی‌شده', variant: 'success' },
  cancelled: { label: 'لغو‌شده', variant: 'danger' },
};

type Props = {
  tenantId: string;
  initialCounts: StockCount[];
  warehouses: Warehouse[];
};

export function StockCountsClient({ tenantId, initialCounts, warehouses }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function start() {
    if (!warehouseId) {
      setError('انتخاب انبار الزامی است');
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await startStockCountAction(tenantId, warehouseId, description);
      if (r.status === 'error') {
        setError(r.message);
      } else {
        router.push(`/tenants/${tenantId}/inventory/stock-counts/${r.data.id}`);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        {!showForm ? (
          <Button variant="primary" onClick={() => setShowForm(true)} iconStart={<Plus size={16} />}>
            انبارگردانی جدید
          </Button>
        ) : null}
      </div>

      {showForm && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">شروع انبارگردانی جدید</h3>
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs mb-1 block text-[var(--text-muted)]">انبار</label>
                <select
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs mb-1 block text-[var(--text-muted)]">توضیحات</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثلاً انبارگردانی پایان سال"
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                />
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              با شروع، موجودی فعلی همه کالاهای این انبار به‌عنوان «موجودی سیستم» ثبت می‌شود.
            </p>
            <div className="flex gap-2">
              <Button variant="primary" onClick={start} loading={pending} iconStart={<ClipboardCheck size={16} />}>
                شروع شمارش
              </Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>انصراف</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {initialCounts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-[var(--text-muted)]">
            <ClipboardCheck size={28} className="mx-auto mb-2 opacity-40" />
            هنوز انبارگردانی‌ای ثبت نشده است.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2 text-start">شماره</th>
                    <th className="px-4 py-2 text-start">تاریخ</th>
                    <th className="px-4 py-2 text-start">توضیحات</th>
                    <th className="px-4 py-2 text-center">وضعیت</th>
                    <th className="px-4 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {initialCounts.map((c) => {
                    const st = STATUS_LABELS[c.status];
                    return (
                      <tr key={c.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]">
                        <td className="px-4 py-2 font-mono">{toPersianDigits(c.count_number)}</td>
                        <td className="px-4 py-2">{formatIsoJalali(c.count_date)}</td>
                        <td className="px-4 py-2 text-[var(--text-secondary)]">{c.description || '—'}</td>
                        <td className="px-4 py-2 text-center">
                          <Badge variant={st.variant} size="sm">{st.label}</Badge>
                        </td>
                        <td className="px-4 py-2 text-end">
                          <Link href={`/tenants/${tenantId}/inventory/stock-counts/${c.id}`}>
                            <Button variant="ghost" size="sm" iconEnd={<ChevronLeft size={14} />}>مشاهده</Button>
                          </Link>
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
