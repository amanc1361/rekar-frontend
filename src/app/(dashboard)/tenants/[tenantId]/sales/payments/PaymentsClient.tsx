'use client';

import { useState, useTransition, useMemo } from 'react';
import Link from 'next/link';
import { Wallet } from 'lucide-react';
import {
  Badge,
  DataTable,
  EmptyState,
  FilterBar,
  Select,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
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

  const columns: DataTableColumn<SalesPayment>[] = [
    {
      key: 'number',
      header: 'شماره',
      width: 'w-20',
      render: (payment) => (
        <Link
          href={`/tenants/${tenantId}/sales/payments/${payment.id}`}
          className="font-mono text-xs tabular-nums text-[var(--text-primary)] hover:underline"
        >
          #{toFa(payment.payment_number)}
        </Link>
      ),
    },
    {
      key: 'date',
      header: 'تاریخ',
      width: 'w-28',
      render: (payment) => (
        <span className="text-xs tabular-nums" dir="ltr">
          {formatIsoJalali(payment.payment_date)}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'مشتری',
      render: (payment) => {
        const customer = customerMap.get(payment.customer_id);
        return (
          <Link
            href={`/tenants/${tenantId}/sales/customers/${payment.customer_id}`}
            className="text-[var(--text-primary)] hover:underline"
          >
            {customer?.name ?? payment.customer_id.slice(0, 8)}
          </Link>
        );
      },
    },
    {
      key: 'method',
      header: 'روش',
      width: 'w-32',
      render: (payment) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {PAYMENT_METHOD_LABELS[payment.method]}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'مبلغ',
      width: 'w-36',
      numeric: true,
      render: (payment) => (
        <span className="font-medium">{formatNumber(payment.amount)}</span>
      ),
    },
    {
      key: 'invoice',
      header: 'فاکتور',
      width: 'w-32',
      render: (payment) =>
        payment.sales_document_id ? (
          <Link
            href={`/tenants/${tenantId}/sales/documents/${payment.sales_document_id}`}
            className="text-xs text-[var(--info)] hover:underline"
          >
            مشاهده فاکتور
          </Link>
        ) : (
          '—'
        ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-20',
      render: (payment) =>
        payment.status === 'voided' ? (
          <Badge variant="danger">لغوشده</Badge>
        ) : (
          <Badge variant="success">ثبت شده</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <FilterBar
        columns={3}
        onSubmit={apply}
        submitLabel="اعمال"
        submitting={pending}
      >
        <Select
          label="دوره مالی"
          value={fyId}
          onChange={(event) => setFyId(event.target.value)}
        >
          {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Select
          label="مشتری"
          value={customerId}
          onChange={(event) => setCustomerId(event.target.value)}
        >
          <option value="">همه</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select
          label="روش"
          value={method}
          onChange={(event) => setMethod(event.target.value as '' | PaymentMethod)}
        >
          <option value="">همه</option>
          {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </Select>
      </FilterBar>

      <TableToolbar
        resultCount={`${toFa(list.length)} دریافت · جمع (به‌جز لغوشده‌ها): ${formatNumber(totalAmount)}`}
      />

      <DataTable
        columns={columns}
        rows={list}
        rowKey={(payment) => payment.id}
        loading={pending}
        minWidth={900}
        caption="فهرست دریافت‌ها"
        empty={
          <EmptyState
            icon={Wallet}
            title="هنوز دریافتی ثبت نشده"
          />
        }
      />
    </div>
  );
}
