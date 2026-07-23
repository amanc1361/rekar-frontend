'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  DataTable,
  EmptyState,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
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

  const columns: DataTableColumn<StockCount>[] = [
    {
      key: 'number',
      header: 'شماره',
      render: (count) => (
        <span className="font-mono">{toPersianDigits(count.count_number)}</span>
      ),
    },
    {
      key: 'date',
      header: 'تاریخ',
      render: (count) => formatIsoJalali(count.count_date),
    },
    {
      key: 'description',
      header: 'توضیحات',
      render: (count) => (
        <span className="text-[var(--text-secondary)]">{count.description || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      align: 'center',
      render: (count) => {
        const status = STATUS_LABELS[count.status];
        return <Badge variant={status.variant} size="sm">{status.label}</Badge>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <TableToolbar
        resultCount={`${toPersianDigits(initialCounts.length)} انبارگردانی`}
        actions={
          !showForm ? (
            <Button
              variant="primary"
              onClick={() => setShowForm(true)}
              iconStart={<Plus size={16} />}
            >
              انبارگردانی جدید
            </Button>
          ) : undefined
        }
      />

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

      <DataTable
        columns={columns}
        rows={initialCounts}
        rowKey={(count) => count.id}
        caption="فهرست انبارگردانی‌ها"
        rowActionsLabel="مشاهده انبارگردانی"
        rowActions={(count) => (
          <Link href={`/tenants/${tenantId}/inventory/stock-counts/${count.id}`}>
            <Button variant="ghost" size="sm" iconEnd={<ChevronLeft size={14} />}>
              مشاهده
            </Button>
          </Link>
        )}
        empty={
          <EmptyState
            icon={ClipboardCheck}
            title="هنوز انبارگردانی‌ای ثبت نشده است."
          />
        }
      />
    </div>
  );
}
