'use client';

import { useState, useTransition, useMemo } from 'react';
import Link from 'next/link';
import { Filter } from 'lucide-react';
import { Alert, FormField } from '@/components/ui';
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

      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <FormField label="دوره مالی">
          <select value={fyId} onChange={(e) => setFyId(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </FormField>
        <FormField label="نوع">
          <select value={type} onChange={(e) => setType(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            <option value="">همه</option>
            {Object.entries(SALES_DOC_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </FormField>
        <FormField label="وضعیت">
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            <option value="">همه</option>
            <option value="draft">پیش‌نویس</option>
            <option value="confirmed">ثبت شده</option>
            <option value="voided">لغوشده</option>
          </select>
        </FormField>
        <FormField label="مشتری">
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            <option value="">همه</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormField>
        <button type="button" onClick={apply} disabled={pending}
          className={cn(
            'h-10 px-4 rounded-md text-sm bg-[var(--bg-primary)] border border-[var(--border-primary)]',
            'hover:border-[var(--text-primary)] flex items-center justify-center gap-1'
          )}
        >
          <Filter size={14} />
          اعمال
        </button>
      </div>

      {quickFiltered.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <p className="text-sm text-[var(--text-secondary)]">
            {docs.length === 0 ? 'سندی پیدا نشد' : 'با فیلتر فعلی، سندی پیدا نشد'}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">شماره</th>
                <th className="px-3 py-2 text-start w-28">تاریخ</th>
                <th className="px-3 py-2 text-start w-28">نوع</th>
                <th className="px-3 py-2 text-start">مشتری</th>
                <th className="px-3 py-2 text-end w-36">جمع</th>
                <th className="px-3 py-2 text-end w-32">پرداخت‌شده</th>
                <th className="px-3 py-2 w-24">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {quickFiltered.map((d) => {
                const customer = customerMap.get(d.customer_id);
                return (
                  <tr key={d.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 font-mono text-xs tabular-nums">
                      <Link href={`/tenants/${tenantId}/sales/documents/${d.id}`} className="text-[var(--text-primary)] hover:underline">
                        #{toFa(d.document_number)}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-xs tabular-nums" dir="ltr">{formatIsoJalali(d.document_date)}</td>
                    <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{SALES_DOC_TYPE_LABELS[d.document_type]}</td>
                    <td className="px-3 py-2 text-[var(--text-primary)] truncate">{customer?.name ?? d.customer_id.slice(0, 8)}</td>
                    <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(d.total_amount)}</td>
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">{Number(d.paid_amount) > 0 ? formatNumber(d.paid_amount) : '—'}</td>
                    <td className="px-3 py-2"><SalesStatusBadge status={d.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
