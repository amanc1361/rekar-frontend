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
import { listPurchasePaymentsAction } from '@/features/purchases/actions';
import { getPaymentMethodLabel } from '@/features/purchases/helpers';
import type {
  PurchasePayment, PaymentMethod, Supplier, FiscalYearAccounting,
} from '@/types/api';

type Props = {
  tenantId: string;
  initialList: PurchasePayment[];
  customers: Supplier[];
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
};

export function PurchasePaymentsClient({ tenantId, initialList, customers, fiscalYears, initialFyId }: Props) {
  const [fyId, setFyId] = useState(initialFyId);
  const [customerId, setCustomerId] = useState('');
  const [method, setMethod] = useState<'' | PaymentMethod>('');
  const [list, setList] = useState(initialList);
  const [pending, startTransition] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const apply = () => {
    startTransition(async () => {
      const result = await listPurchasePaymentsAction(tenantId, {
        fiscal_year_id: fyId,
        supplier_id: customerId || undefined,
      });
      if (result.status === 'success') setList(result.data);
    });
  };

  const totalAmount = list.filter((p) => (p.is_voided ? 'voided' : 'active') !== 'voided').reduce((sum, p) => sum + Number(p.amount), 0);

  const columns: DataTableColumn<PurchasePayment>[] = [
    {
      key: 'number',
      header: 'شماره',
      width: 'w-20',
      render: (payment) => (
        <Link
          href={`/tenants/${tenantId}/purchases/payments/${payment.id}`}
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
        <span className="text-xs tabular-nums" dir="ltr">{payment.payment_date}</span>
      ),
    },
    {
      key: 'supplier',
      header: 'تامین‌کننده',
      render: (payment) => {
        const supplier = customerMap.get(payment.supplier_id);
        return (
          <Link
            href={`/tenants/${tenantId}/purchases/suppliers/${payment.supplier_id}`}
            className="text-[var(--text-primary)] hover:underline"
          >
            {supplier?.name ?? payment.supplier_id.slice(0, 8)}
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
          {getPaymentMethodLabel(payment.method)}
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
        payment.purchase_document_id ? (
          <Link
            href={`/tenants/${tenantId}/purchases/documents/${payment.purchase_document_id}`}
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
        payment.is_voided ? (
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
          label="تامین‌کننده"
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
          {Object.entries(getPaymentMethodLabel).map(([key, label]) => (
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
        caption="فهرست پرداخت‌های خرید"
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
