'use client';

import { useState, useTransition, useMemo } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import {
  DataTable, EmptyState, FilterBar, Select,
  type DataTableColumn,
} from '@/components/ui';
import { cn, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { listSalesDocsAction } from '@/features/sales/actions';
import { SalesStatusBadge } from '@/features/sales/components/SalesStatusBadge';
import { SALES_DOC_TYPE_LABELS } from '@/features/sales/helpers';
import type {
  SalesDocument, SalesDocType, SalesDocStatus, Customer, FiscalYearAccounting,
} from '@/types/api';

type Props = {
  tenantId: string;
  initialDocuments: SalesDocument[];
  customers: Customer[];
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
  initialType: string;
  initialStatus: string;
};

export function DocumentsClient({
  tenantId, initialDocuments, customers, fiscalYears,
  initialFyId, initialType, initialStatus,
}: Props) {
  const [fyId, setFyId] = useState(initialFyId);
  const [type, setType] = useState(initialType);
  const [status, setStatus] = useState(initialStatus);
  const [customerId, setCustomerId] = useState('');
  const [docs, setDocs] = useState(initialDocuments);
  const [pending, startTransition] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const apply = () => {
    startTransition(async () => {
      const result = await listSalesDocsAction(tenantId, {
        fiscal_year_id: fyId,
        type: (type || undefined) as SalesDocType | undefined,
        status: (status || undefined) as SalesDocStatus | undefined,
        customer_id: customerId || undefined,
      });
      if (result.status === 'success') setDocs(result.data);
    });
  };

  const reset = () => {
    setFyId(initialFyId);
    setType('');
    setStatus('');
    setCustomerId('');
  };

  // Apply quick filter — local filter without API call
  const [quickFilter, setQuickFilter] = useState<'all' | 'unpaid' | 'partial' | 'paid' | 'overdue'>('all');

  const quickFiltered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return docs.filter((d) => {
      if (d.document_type !== 'invoice') return quickFilter === 'all';
      const balance = Number(d.total_amount) - Number(d.paid_amount);
      if (quickFilter === 'unpaid') return d.status === 'confirmed' && Number(d.paid_amount) === 0;
      if (quickFilter === 'partial') return d.status === 'confirmed' && Number(d.paid_amount) > 0 && balance > 0;
      if (quickFilter === 'paid') return d.status === 'confirmed' && balance <= 0 && Number(d.paid_amount) > 0;
      if (quickFilter === 'overdue') return d.status === 'confirmed' && balance > 0 && d.due_date != null && d.due_date < today;
      return true;
    });
  }, [docs, quickFilter]);

  const quickChips: Array<{ key: typeof quickFilter; label: string; count: number; variant?: string }> = [
    { key: 'all', label: 'همه', count: docs.length },
    { key: 'unpaid', label: 'پرداخت‌نشده', count: docs.filter((d) => d.document_type === 'invoice' && d.status === 'confirmed' && Number(d.paid_amount) === 0).length },
    { key: 'partial', label: 'پرداخت ناقص', count: docs.filter((d) => d.document_type === 'invoice' && d.status === 'confirmed' && Number(d.paid_amount) > 0 && Number(d.total_amount) > Number(d.paid_amount)).length },
    { key: 'paid', label: 'تسویه شده', count: docs.filter((d) => d.document_type === 'invoice' && d.status === 'confirmed' && Number(d.paid_amount) > 0 && Number(d.total_amount) <= Number(d.paid_amount)).length },
    { key: 'overdue', label: 'معوق', count: docs.filter((d) => {
      const today = new Date().toISOString().slice(0, 10);
      const balance = Number(d.total_amount) - Number(d.paid_amount);
      return d.document_type === 'invoice' && d.status === 'confirmed' && balance > 0 && d.due_date != null && d.due_date < today;
    }).length },
  ];

  const columns: DataTableColumn<SalesDocument>[] = [
    {
      key: 'number',
      header: 'شماره',
      width: 'w-20',
      render: (d) => (
        <Link
          href={`/tenants/${tenantId}/sales/documents/${d.id}`}
          className="font-mono text-xs tabular-nums text-[var(--text-primary)] hover:underline"
        >
          #{toFa(d.document_number)}
        </Link>
      ),
    },
    {
      key: 'date',
      header: 'تاریخ',
      width: 'w-28',
      render: (d) => (
        <span className="text-xs tabular-nums" dir="ltr">{formatIsoJalali(d.document_date)}</span>
      ),
    },
    {
      key: 'type',
      header: 'نوع',
      width: 'w-28',
      render: (d) => (
        <span className="text-xs text-[var(--text-secondary)]">{SALES_DOC_TYPE_LABELS[d.document_type]}</span>
      ),
    },
    {
      key: 'customer',
      header: 'مشتری',
      className: 'truncate',
      render: (d) => customerMap.get(d.customer_id)?.name ?? d.customer_id.slice(0, 8),
    },
    {
      key: 'total',
      header: 'جمع',
      width: 'w-36',
      numeric: true,
      className: 'font-medium',
      render: (d) => formatNumber(d.total_amount),
    },
    {
      key: 'paid',
      header: 'پرداخت‌شده',
      width: 'w-32',
      numeric: true,
      render: (d) => (
        <span className="text-[var(--text-secondary)]">
          {Number(d.paid_amount) > 0 ? formatNumber(d.paid_amount) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-24',
      align: 'center',
      render: (d) => <SalesStatusBadge status={d.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Quick filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {quickChips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => setQuickFilter(chip.key)}
            className={cn(
              'h-8 px-3 rounded-md border-2 text-xs font-medium transition-all flex items-center gap-2',
              quickFilter === chip.key
                ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] shadow-sm'
                : 'border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)]'
            )}
          >
            {chip.label}
            <span className={cn(
              'tabular-nums text-[10px] rounded px-1.5',
              quickFilter === chip.key
                ? 'bg-[color-mix(in_oklch,var(--color-brand-500)_16%,var(--bg-elevated))] text-[var(--color-brand-600)]'
                : 'bg-[var(--bg-tertiary)]'
            )}>{toFa(chip.count)}</span>
          </button>
        ))}
      </div>

      <FilterBar columns={4} onReset={reset} onSubmit={apply} submitting={pending}>
        <Select label="دوره مالی" value={fyId} onChange={(e) => setFyId(e.target.value)}>
          {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Select label="نوع" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">همه</option>
          {Object.entries(SALES_DOC_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select label="وضعیت" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">همه</option>
          <option value="draft">پیش‌نویس</option>
          <option value="confirmed">ثبت شده</option>
          <option value="voided">لغوشده</option>
        </Select>
        <Select label="مشتری" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">همه</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={quickFiltered}
        rowKey={(d) => d.id}
        loading={pending}
        caption="فهرست اسناد فروش"
        empty={
          <EmptyState
            icon={FileText}
            title={docs.length === 0 ? 'سندی پیدا نشد' : 'با فیلتر فعلی، سندی پیدا نشد'}
            description={
              docs.length === 0
                ? 'با تغییر دوره مالی یا فیلترها دوباره جستجو کنید.'
                : 'فیلتر سریع یا فیلترهای بالا را تغییر دهید.'
            }
          />
        }
      />
    </div>
  );
}
