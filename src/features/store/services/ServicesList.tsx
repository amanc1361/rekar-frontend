'use client';

import { useStorePath } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { listServicesAction } from './actions';
import type { Service, ServiceStatusFilter } from './types';

const STATUS: { key: ServiceStatusFilter; label: string }[] = [
  { key: '', label: 'همه' }, { key: 'active', label: 'فعال' }, { key: 'inactive', label: 'غیرفعال' },
];
const money = (v: string) => Number(v).toLocaleString('fa-IR');

/** فهرست خدمات: وضعیت (همه/فعال/غیرفعال)، جست‌وجو روی کد و شرح، صفحه‌بندی سمت سرور */
export function ServicesList({ tenantId }: { tenantId: string }) {
  const storePath = useStorePath(tenantId);
  const { can } = usePermissions();
  const [status, setStatus] = useState<ServiceStatusFilter>('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const fetchPage = useCallback((p: ListParams) => listServicesAction(tenantId, p), [tenantId]);
  const base = storePath(`services`);

  const columns: ServerColumn<Service>[] = [
    {
      key: 'code', header: 'کد', width: '7rem',
      render: (s) => <Link href={`${base}/${s.id}`} className="font-mono text-[var(--text-secondary)] hover:underline" dir="ltr">{s.code}</Link>,
    },
    {
      key: 'description', header: 'شرح خدمت', width: '16rem',
      render: (s) => <Link href={`${base}/${s.id}`} className="font-medium text-[var(--text-primary)] hover:underline">{s.description}</Link>,
    },
    { key: 'unit_price', header: 'فی خدمت', kind: 'number', align: 'end', width: '8rem', render: (s) => <span className="tabular-nums">{money(s.unit_price)}</span> },
    { key: 'unit', header: 'واحد', width: '6rem' },
    {
      key: 'is_active', header: 'وضعیت', kind: 'enum', filterable: false, width: '6rem',
      render: (s) => (s.is_active ? <Badge variant="success" size="sm">فعال</Badge> : <Badge variant="default" size="sm">غیرفعال</Badge>),
      value: (s) => (s.is_active ? 'فعال' : 'غیرفعال'),
    },
  ];

  return (
    <ServerDataTable<Service>
      title="فهرست خدمات"
      columns={columns}
      fetchPage={fetchPage}
      rowKey={(s) => s.id}
      defaultSort="code"
      extra={{ status, q: search }}
      emptyText="خدمتی یافت نشد"
      toolbar={
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm"
              placeholder="جست‌وجوی کد یا شرح" value={q} onChange={(e) => setQ(e.target.value)} aria-label="جست‌وجو" />
          </div>
          <div role="tablist" aria-label="وضعیت" className="inline-flex gap-1 rounded-lg bg-[var(--bg-secondary)] p-1">
            {STATUS.map((s) => (
              <button key={s.key || 'all'} type="button" role="tab" aria-selected={status === s.key} onClick={() => setStatus(s.key)}
                className={`h-7 rounded-md px-3 text-xs ${status === s.key ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                {s.label}
              </button>
            ))}
          </div>
          {can('store:service:create') && <Link href={`${base}/new`}><Button type="button" variant="primary" size="sm" iconStart={<Plus size={14} />}>خدمت جدید</Button></Link>}
        </div>
      }
    />
  );
}
