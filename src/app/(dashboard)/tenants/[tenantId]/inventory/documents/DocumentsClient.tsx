'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Filter } from 'lucide-react';
import {
  Alert, Card, CardContent, FormField,
} from '@/components/ui';
import { cn, formatNumber, toFa } from '@/lib/utils';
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
  tenantId, initialDocuments, warehouses, fiscalYears,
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

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <FormField label="دوره مالی" htmlFor="d_fy">
          <select id="d_fy" value={fyId} onChange={(e) => setFyId(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </FormField>
        <FormField label="نوع سند" htmlFor="d_type">
          <select id="d_type" value={type} onChange={(e) => setType(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            <option value="">همه</option>
            {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </FormField>
        <FormField label="وضعیت" htmlFor="d_status">
          <select id="d_status" value={status} onChange={(e) => setStatus(e.target.value)}
            className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            <option value="">همه</option>
            {Object.entries(DOC_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </FormField>
        <button
          type="button"
          onClick={apply}
          disabled={pending}
          className={cn(
            'h-10 px-4 rounded-md text-sm bg-[var(--bg-primary)] border border-[var(--border-primary)]',
            'hover:border-[var(--text-primary)] flex items-center justify-center gap-1'
          )}
        >
          <Filter size={14} />
          اعمال
        </button>
      </div>

      {docs.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <p className="text-sm text-[var(--text-secondary)]">سندی پیدا نشد</p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">شماره</th>
                <th className="px-3 py-2 text-start w-28">تاریخ</th>
                <th className="px-3 py-2 text-start w-32">نوع</th>
                <th className="px-3 py-2 text-start">شرح</th>
                <th className="px-3 py-2 text-start w-32">مرجع</th>
                <th className="px-3 py-2 w-24">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    <Link
                      href={`/tenants/${tenantId}/inventory/documents/${d.id}`}
                      className="hover:underline text-[var(--text-primary)]"
                    >
                      #{toFa(d.document_number)}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">{formatIsoJalali(d.document_date)}</td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{DOC_TYPE_SHORT[d.document_type]}</td>
                  <td className="px-3 py-2 text-[var(--text-primary)] truncate max-w-xs">
                    {d.description || <span className="text-[var(--text-tertiary)]">—</span>}
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-tertiary)] truncate">{d.reference || '—'}</td>
                  <td className="px-3 py-2">
                    <DocStatusBadge status={d.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
