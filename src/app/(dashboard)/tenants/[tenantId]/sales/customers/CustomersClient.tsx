'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, User, Building2 } from 'lucide-react';
import {
  Badge,
  DataTable,
  EmptyState,
  Input,
  Select,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import type { Customer } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: Customer[];
};

export function CustomersClient({ tenantId, initialList }: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'person' | 'company'>('all');

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialList.filter((c) => {
      if (typeFilter !== 'all' && c.customer_type !== typeFilter) return false;
      if (!search) return true;
      return (
        c.name.toLowerCase().includes(lower) ||
        c.code.toLowerCase().includes(lower) ||
        c.phone?.includes(search) ||
        c.national_id?.includes(search)
      );
    });
  }, [initialList, search, typeFilter]);

  const columns: DataTableColumn<Customer>[] = [
    {
      key: 'code',
      header: 'کد',
      width: 'w-20',
      render: (customer) => (
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
          {customer.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'نام',
      render: (customer) => (
        <Link
          href={`/tenants/${tenantId}/sales/customers/${customer.id}`}
          className="text-[var(--text-primary)] hover:underline"
        >
          {customer.name}
        </Link>
      ),
    },
    {
      key: 'type',
      header: 'نوع',
      width: 'w-20',
      render: (customer) => (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
          {customer.customer_type === 'company' ? <Building2 size={11} /> : <User size={11} />}
          {customer.customer_type === 'company' ? 'حقوقی' : 'حقیقی'}
        </span>
      ),
    },
    {
      key: 'phone',
      header: 'تلفن',
      width: 'w-32',
      render: (customer) => (
        <span className="text-xs tabular-nums text-[var(--text-secondary)]" dir="ltr">
          {customer.phone || '—'}
        </span>
      ),
    },
    {
      key: 'credit',
      header: 'سقف اعتبار',
      width: 'w-36',
      numeric: true,
      render: (customer) =>
        Number(customer.credit_limit) > 0 ? formatNumber(customer.credit_limit) : '—',
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-20',
      render: (customer) =>
        customer.is_active ? null : <Badge variant="warning">غیرفعال</Badge>,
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
            aria-label="جستجوی مشتریان"
            iconStart={<Search size={14} />}
          />
        }
        filters={
          <Select
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as 'all' | 'person' | 'company')
            }
            aria-label="نوع مشتری"
            wrapperClassName="w-36"
          >
            <option value="all">همه</option>
            <option value="person">حقیقی</option>
            <option value="company">حقوقی</option>
          </Select>
        }
        resultCount={`${toFa(filtered.length)} از ${toFa(initialList.length)} مشتری`}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(customer) => customer.id}
        minWidth={700}
        caption="فهرست مشتریان"
        empty={
          <EmptyState
            icon={User}
            title={initialList.length === 0 ? 'هنوز مشتری تعریف نشده' : 'مشتری پیدا نشد'}
          />
        }
      />
    </div>
  );
}
