'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, User, Building2, Truck } from 'lucide-react';
import {
  Badge,
  DataTable,
  EmptyState,
  Input,
  Select,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { toFa } from '@/lib/utils';
import type { Supplier } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: Supplier[];
};

export function SuppliersClient({ tenantId, initialList }: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'person' | 'company'>('all');

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialList.filter((s) => {
      if (typeFilter !== 'all' && s.supplier_type !== typeFilter) return false;
      if (!search) return true;
      return (
        s.name.toLowerCase().includes(lower) ||
        s.code.toLowerCase().includes(lower) ||
        s.phone?.includes(search) ||
        s.national_id?.includes(search)
      );
    });
  }, [initialList, search, typeFilter]);

  const columns: DataTableColumn<Supplier>[] = [
    {
      key: 'code',
      header: 'کد',
      width: 'w-20',
      render: (supplier) => (
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
          {supplier.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'نام',
      render: (supplier) => (
        <Link
          href={`/tenants/${tenantId}/purchases/suppliers/${supplier.id}`}
          className="text-[var(--text-primary)] hover:underline"
        >
          {supplier.name}
        </Link>
      ),
    },
    {
      key: 'type',
      header: 'نوع',
      width: 'w-20',
      render: (supplier) => (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
          {supplier.supplier_type === 'company' ? <Building2 size={11} /> : <User size={11} />}
          {supplier.supplier_type === 'company' ? 'حقوقی' : 'حقیقی'}
        </span>
      ),
    },
    {
      key: 'phone',
      header: 'تلفن',
      width: 'w-32',
      render: (supplier) => (
        <span className="text-xs tabular-nums text-[var(--text-secondary)]" dir="ltr">
          {supplier.phone || '—'}
        </span>
      ),
    },
    {
      key: 'terms',
      header: 'مهلت پرداخت',
      width: 'w-32',
      numeric: true,
      render: (supplier) =>
        supplier.payment_terms_days > 0 ? `${supplier.payment_terms_days} روز` : '—',
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-20',
      render: (supplier) =>
        supplier.is_active ? null : <Badge variant="warning">غیرفعال</Badge>,
    },
  ];

  return (
    <div className="space-y-4">
      <TableToolbar
        search={
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="جستجو نام، کد، تلفن، کد ملی..."
            aria-label="جستجوی تامین‌کنندگان"
            iconStart={<Search size={14} />}
          />
        }
        filters={
          <Select
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as 'all' | 'person' | 'company')
            }
            aria-label="نوع تامین‌کننده"
            wrapperClassName="w-36"
          >
            <option value="all">همه</option>
            <option value="person">حقیقی</option>
            <option value="company">حقوقی</option>
          </Select>
        }
        resultCount={`${toFa(filtered.length)} از ${toFa(initialList.length)} تامین‌کننده`}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(supplier) => supplier.id}
        minWidth={700}
        caption="فهرست تامین‌کنندگان"
        empty={
          <EmptyState
            icon={Truck}
            title={
              initialList.length === 0
                ? 'هنوز تامین‌کننده تعریف نشده'
                : 'تامین‌کننده پیدا نشد'
            }
          />
        }
      />
    </div>
  );
}
