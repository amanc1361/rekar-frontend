'use client';

import { useState, useTransition, useMemo } from 'react';
import Link from 'next/link';
import { Filter, Wallet } from 'lucide-react';
import { Badge, FormField } from '@/components/ui';
import { cn, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { listPaymentsAction } from '@/features/sales/actions';
import { PAYMENT_METHOD_LABELS } from '@/features/sales/helpers';
import type {
  SalesPayment, PaymentMethod, Customer, FiscalYearAccounting,
} from '@/types/api';

type Props = {
  tenantId: string;
  initialList: SalesPayment[];
  customers: Customer[];
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
};

export function PaymentsClient({ tenantId, initialList, customers, fiscalYears, initialFyId }: Props) {
  const [fyId, setFyId] = useState(initialFyId);
  const [customerId, setCustomerId] = useState('');
  const [method, setMethod] = useState<'' | PaymentMethod>('');
  const [list, setList] = useState(initialList);
  const [pending, startTransition] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const apply = () => {
    startTransition(async () => {
      const result = await listPaymentsAction(tenantId, {
        fiscal_year_id: fyId,
        customer_id: customerId || undefined,
        method: (method || undefined) as PaymentMethod | undefined,
      });
      if (result.status === 'success') setList(result.data);
    });
  };

  const totalAmount = list.filter((p) => p.status !== 'voided').reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <FormField label="دوره مالی">
          <select value={fyId} onChange={(e) => setFyId(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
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
        <FormField label="روش">
          <select value={method} onChange={(e) => setMethod(e.target.value as any)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            <option value="">همه</option>
            {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </FormField>
        <button type="button" onClick={apply} disabled={pending}
          className={cn(
            'h-10 px-4 rounded-md text-sm bg-[var(--bg-primary)] border border-[var(--border-primary)]',
            'hover:border-[var(--text-primary)] flex items-center justify-center gap-1'
          )}
        >
          <Filter size={14} /> اعمال
        </button>
      </div>

      {/* Summary */}
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 text-sm flex items-center justify-between">
        <p className="text-[var(--text-tertiary)]">{toFa(list.length)} دریافت</p>
        <p>
          <span className="text-[var(--text-tertiary)] me-2">جمع (به‌جز لغوشده‌ها):</span>
          <strong className="tabular-nums">{formatNumber(totalAmount)}</strong>
        </p>
      </div>

      {list.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Wallet size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">هنوز دریافتی ثبت نشده</p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">شماره</th>
                <th className="px-3 py-2 text-start w-28">تاریخ</th>
                <th className="px-3 py-2 text-start">مشتری</th>
                <th className="px-3 py-2 text-start w-32">روش</th>
                <th className="px-3 py-2 text-end w-36">مبلغ</th>
                <th className="px-3 py-2 text-start w-32">فاکتور</th>
                <th className="px-3 py-2 w-20">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const customer = customerMap.get(p.customer_id);
                return (
                  <tr key={p.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 font-mono text-xs tabular-nums">
                      <Link href={`/tenants/${tenantId}/sales/payments/${p.id}`} className="text-[var(--text-primary)] hover:underline">
                        #{toFa(p.payment_number)}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-xs tabular-nums" dir="ltr">{formatIsoJalali(p.payment_date)}</td>
                    <td className="px-3 py-2 text-[var(--text-primary)]">
                      <Link href={`/tenants/${tenantId}/sales/customers/${p.customer_id}`} className="hover:underline">
                        {customer?.name ?? p.customer_id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{PAYMENT_METHOD_LABELS[p.method]}</td>
                    <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(p.amount)}</td>
                    <td className="px-3 py-2 text-xs">
                      {p.sales_document_id ? (
                        <Link href={`/tenants/${tenantId}/sales/documents/${p.sales_document_id}`} className="text-[var(--info)] hover:underline">
                          مشاهده فاکتور
                        </Link>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {p.status === 'voided' ? <Badge variant="danger">لغوشده</Badge> : <Badge variant="success">ثبت شده</Badge>}
                    </td>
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
