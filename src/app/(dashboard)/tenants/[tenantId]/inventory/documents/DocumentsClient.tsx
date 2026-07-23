'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { PackageSearch } from 'lucide-react';
import {
  DataTable, EmptyState, FilterBar, Select,
  type DataTableColumn,
} from '@/components/ui';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { listDocumentsAction } from '@/features/inventory/actions';
import { DocStatusBadge } from '@/features/inventory/components/DocStatusBadge';
import {
  DOC_TYPE_LABELS, DOC_TYPE_SHORT, DOC_STATUS_LABELS,
} from '@/features/inventory/helpers';
import type {
  InventoryDocument, InvDocType, InvDocStatus,
  Warehouse, FiscalYearAccounting,
} from '@/types/api';

type Props = {
  tenantId: string;
  initialDocuments: InventoryDocument[];
  warehouses: Warehouse[];
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
  initialType: string;
  initialStatus: string;
};

export function DocumentsClient({
  tenantId, initialDocuments, fiscalYears,
  initialFyId, initialType, initialStatus,
}: Props) {
  const [fyId, setFyId] = useState(initialFyId);
  const [type, setType] = useState(initialType);
  const [status, setStatus] = useState(initialStatus);
  const [docs, setDocs] = useState(initialDocuments);
  const [pending, startTransition] = useTransition();

  const apply = () => {
    startTransition(async () => {
      const result = await listDocumentsAction(tenantId, {
        fiscal_year_id: fyId,
        type: (type || undefined) as InvDocType | undefined,
        status: (status || undefined) as InvDocStatus | undefined,
      });
      if (result.status === 'success') setDocs(result.data);
    });
  };

  const reset = () => {
    setFyId(initialFyId);
    setType('');
    setStatus('');
  };

  const columns: DataTableColumn<InventoryDocument>[] = [
    {
      key: 'number',
      header: 'شماره',
      width: 'w-20',
      render: (d) => (
        <Link
          href={`/tenants/${tenantId}/inventory/documents/${d.id}`}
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
        <span className="text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">
          {formatIsoJalali(d.document_date)}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'نوع',
      width: 'w-32',
      render: (d) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {DOC_TYPE_SHORT[d.document_type]}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'شرح',
      className: 'max-w-xs truncate',
      render: (d) =>
        d.description || <span className="text-[var(--text-tertiary)]">—</span>,
    },
    {
      key: 'reference',
      header: 'مرجع',
      width: 'w-32',
      className: 'truncate',
      render: (d) => (
        <span className="text-xs text-[var(--text-tertiary)]">{d.reference || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-24',
      align: 'center',
      render: (d) => <DocStatusBadge status={d.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      <FilterBar onReset={reset} onSubmit={apply} submitting={pending}>
        <Select
          label="دوره مالی"
          value={fyId}
          onChange={(e) => setFyId(e.target.value)}
        >
          {fiscalYears.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </Select>
        <Select
          label="نوع سند"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">همه</option>
          {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
        <Select
          label="وضعیت"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">همه</option>
          {Object.entries(DOC_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={docs}
        rowKey={(d) => d.id}
        loading={pending}
        caption="فهرست اسناد انبار"
        empty={
          <EmptyState
            icon={PackageSearch}
            title="سندی پیدا نشد"
            description="با فیلترهای دیگری جستجو کنید یا سند انبار جدیدی ثبت کنید."
          />
        }
      />
    </div>
  );
}
