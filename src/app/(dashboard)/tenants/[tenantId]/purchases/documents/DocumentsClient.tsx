'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Receipt } from 'lucide-react';
import {
  DataTable, EmptyState, Input, Select, TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { cn, formatNumber, formatDate, toFa } from '@/lib/utils';
import { PurchaseStatusBadge } from '@/features/purchases/components/PurchaseStatusBadge';
import { getPurchaseDocTypeLabel } from '@/features/purchases/helpers';
import type { PurchaseDocument, Supplier, FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  initialDocuments: PurchaseDocument[];
  suppliers: Supplier[];
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
  initialType: string;
  initialStatus: string;
};

export function DocumentsClient({
  tenantId, initialDocuments, suppliers,
  initialType, initialStatus,
}: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(initialType);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [supplierFilter, setSupplierFilter] = useState('');

  const supplierMap = useMemo(() => {
    const m = new Map<string, Supplier>();
    for (const s of suppliers) m.set(s.id, s);
    return m;
  }, [suppliers]);

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialDocuments.filter((d) => {
      if (typeFilter && d.document_type !== typeFilter) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (supplierFilter && d.supplier_id !== supplierFilter) return false;
      if (!search) return true;
      const supplier = supplierMap.get(d.supplier_id);
      return (
        d.reference?.toLowerCase().includes(lower) ||
        d.description?.toLowerCase().includes(lower) ||
        String(d.document_number).includes(search) ||
        supplier?.name.toLowerCase().includes(lower)
      );
    });
  }, [initialDocuments, search, typeFilter, statusFilter, supplierFilter, supplierMap]);

  const columns: DataTableColumn<PurchaseDocument>[] = [
    {
      key: 'number',
      header: 'شماره',
      width: 'w-20',
      render: (d) => (
        <Link
          href={`/tenants/${tenantId}/purchases/documents/${d.id}`}
          className="font-mono text-xs tabular-nums text-[var(--text-primary)] hover:underline"
        >
          #{toFa(d.document_number)}
        </Link>
      ),
    },
    {
      key: 'type',
      header: 'نوع',
      width: 'w-24',
      render: (d) => <span className="text-xs">{getPurchaseDocTypeLabel(d.document_type)}</span>,
    },
    {
      key: 'date',
      header: 'تاریخ',
      width: 'w-24',
      render: (d) => (
        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {formatDate(d.document_date)}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: 'تامین‌کننده',
      render: (d) => supplierMap.get(d.supplier_id)?.name ?? '—',
    },
    {
      key: 'total',
      header: 'مبلغ کل',
      width: 'w-32',
      numeric: true,
      render: (d) => formatNumber(d.total_amount),
    },
    {
      key: 'paid',
      header: 'پرداخت‌شده',
      width: 'w-32',
      numeric: true,
      render: (d) => {
        const remaining = Number(d.total_amount) - Number(d.paid_amount);
        return Number(d.paid_amount) > 0 ? (
          <span className={cn(remaining > 0 ? 'text-[var(--warning)]' : 'text-[var(--success)]')}>
            {formatNumber(d.paid_amount)}
          </span>
        ) : (
          '—'
        );
      },
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-28',
      align: 'center',
      render: (d) => <PurchaseStatusBadge status={d.status} size="sm" />,
    },
  ];

  return (
    <div className="space-y-4">
      <TableToolbar
        search={
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو شماره، تامین‌کننده، توضیحات..."
            iconStart={<Search size={14} />}
            aria-label="جستجوی اسناد خرید"
          />
        }
        filters={
          <>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="نوع سند"
              wrapperClassName="w-36"
            >
              <option value="">همه انواع</option>
              <option value="order">سفارش</option>
              <option value="invoice">فاکتور</option>
              <option value="return">برگشت</option>
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="وضعیت سند"
              wrapperClassName="w-36"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="draft">پیش‌نویس</option>
              <option value="confirmed">تأیید شده</option>
              <option value="voided">لغوشده</option>
            </Select>
            <Select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              aria-label="تامین‌کننده"
              wrapperClassName="w-44"
            >
              <option value="">همه تامین‌کنندگان</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </>
        }
        resultCount={`${toFa(filtered.length)} از ${toFa(initialDocuments.length)} سند`}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(d) => d.id}
        caption="فهرست اسناد خرید"
        empty={
          <EmptyState
            icon={Receipt}
            title={initialDocuments.length === 0 ? 'هنوز سند خرید ثبت نشده' : 'سندی پیدا نشد'}
            description={
              initialDocuments.length === 0
                ? 'اولین سند خرید خود را ثبت کنید تا اینجا نمایش داده شود.'
                : 'با فیلترها یا عبارت جستجوی دیگری تلاش کنید.'
            }
          />
        }
      />
    </div>
  );
}
