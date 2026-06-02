'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronLeft, FolderOpen, FileText } from 'lucide-react';
import { Alert, Badge } from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { accountBrowseAction } from '@/features/accounting/actions';
import { formatNumber, cn } from '@/lib/utils';
import type { FiscalYearAccounting, AccountBrowseNode } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
};

export function AccountBrowseClient({ tenantId, fiscalYears }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [filter, setFilter] = useState<ReportFilterValue>({
    fiscalYearId: activeFY?.id ?? fiscalYears[0]?.id ?? '',
    fromDate: '',
    toDate: '',
    includeNonFinal: false,
  });

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [nodes, setNodes] = useState<AccountBrowseNode[] | null>(null);

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await accountBrowseAction(tenantId, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
      });
      if (result.status === 'success') {
        setNodes(result.data);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="account-browse" />
      </div>
      <PrintHeader title="مرور حساب‌ها" />
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        pending={pending}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {nodes && (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start">حساب</th>
                <th className="px-3 py-2 text-end w-32">بدهکار</th>
                <th className="px-3 py-2 text-end w-32">بستانکار</th>
                <th className="px-3 py-2 text-end w-32">مانده</th>
              </tr>
            </thead>
            <tbody>
              {nodes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-sm text-[var(--text-tertiary)]">
                    داده‌ای برای نمایش نیست
                  </td>
                </tr>
              ) : nodes.map((node) => (
                <BrowseRow key={node.account_id} node={node} depth={0} tenantId={tenantId} fyId={filter.fiscalYearId} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function BrowseRow({
  node, depth, tenantId, fyId,
}: {
  node: AccountBrowseNode;
  depth: number;
  tenantId: string;
  fyId: string;
}) {
  const [open, setOpen] = useState(depth < 1);
  const hasChildren = node.children.length > 0;
  const Icon = hasChildren ? FolderOpen : FileText;
  const netBalance = Number(node.net_balance);

  return (
    <>
      <tr className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
        <td className="px-3 py-2">
          <div
            className="flex items-center gap-2"
            style={{ paddingInlineStart: depth * 16 }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="w-5 h-5 flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                {open ? <ChevronDown size={12} /> : <ChevronLeft size={12} />}
              </button>
            ) : (
              <span className="w-5 h-5 inline-block" />
            )}
            <Icon size={14} className="text-[var(--text-tertiary)] shrink-0" />
            <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums shrink-0">{node.account_code}</span>
            {hasChildren ? (
              <span className="text-[var(--text-primary)]">{node.account_name}</span>
            ) : (
              <Link
                href={`/tenants/${tenantId}/accounting/reports/general-ledger?account=${node.account_id}&fy=${fyId}`}
                className="text-[var(--text-primary)] hover:underline"
              >
                {node.account_name}
              </Link>
            )}
          </div>
        </td>
        <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
          {Number(node.closing_debit) > 0 ? formatNumber(node.closing_debit) : '—'}
        </td>
        <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
          {Number(node.closing_credit) > 0 ? formatNumber(node.closing_credit) : '—'}
        </td>
        <td className={cn(
          'px-3 py-2 text-end tabular-nums font-medium',
          netBalance > 0 && 'text-[var(--success)]',
          netBalance < 0 && 'text-[var(--danger)]'
        )}>
          {netBalance === 0 ? '—' : formatNumber(Math.abs(netBalance))}
        </td>
      </tr>
      {open && hasChildren && node.children.map((c) => (
        <BrowseRow key={c.account_id} node={c} depth={depth + 1} tenantId={tenantId} fyId={fyId} />
      ))}
    </>
  );
}
