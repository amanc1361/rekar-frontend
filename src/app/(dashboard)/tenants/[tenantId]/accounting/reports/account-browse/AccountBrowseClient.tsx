'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronLeft, FolderOpen, FileText } from 'lucide-react';
import { Alert } from '@/components/ui';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { paginateReportRows } from '@/features/accounting/components/reportPagination';
import { accountBrowseAction } from '@/features/accounting/actions';
import { formatNumber, cn, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, AccountBrowseNode } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

export function AccountBrowseClient({ tenantId, fiscalYears, tenantName, tenantSubtitle }: Props) {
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

  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === filter.fiscalYearId);
  const periodText = [
    selectedFiscalYear?.name,
    filter.fromDate ? `از ${formatIsoJalali(filter.fromDate)}` : null,
    filter.toDate ? `تا ${formatIsoJalali(filter.toDate)}` : null,
  ].filter(Boolean).join(' - ');
  const flatNodes = nodes ? flattenBrowseNodes(nodes) : [];
  const pages = paginateReportRows(flatNodes, 32, (row) => ({
    debit: Number(row.node.closing_debit),
    credit: Number(row.node.closing_credit),
    balance: Math.abs(Number(row.node.net_balance)),
  }));

  const download = () => {
    exportPersianExcel({
      fileName: `مرور حساب‌ها ${selectedFiscalYear?.name ?? ''}`,
      sheetName: 'مرور حساب‌ها',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'مرور حساب‌ها'],
        ['دوره مالی', periodText],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: [{
        headers: ['کد حساب', 'نام حساب', 'بدهکار', 'بستانکار', 'مانده'],
        rows: flatNodes.map(({ node }) => [
          node.account_code,
          node.account_name,
          Number(node.closing_debit),
          Number(node.closing_credit),
          Math.abs(Number(node.net_balance)),
        ]),
      }],
    });
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        pending={pending}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {nodes && (
        <>
        <ReportToolbar onExport={download} exportDisabled={!nodes} />
        <PrintableReportShell tenantName={tenantName} tenantSubtitle={tenantSubtitle} reportTitle="مرور حساب‌ها" periodText={periodText}>
        {(pages.length > 0 ? pages : [{ rows: flatNodes, pageNumber: 1, previousTotal: {}, pageTotal: {}, cumulativeTotal: {} }]).map((page) => (
        <ReportSheet
          key={page.pageNumber}
          tenantName={tenantName}
          tenantSubtitle={tenantSubtitle}
          reportTitle="مرور حساب‌ها"
          periodText={periodText}
          pageLabel={`صفحه ${toFa(page.pageNumber)} از ${toFa(Math.max(pages.length, 1))}`}
        >
        <div className="overflow-hidden">
          <table className="report-table w-full border-collapse text-sm print:text-[11px]">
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
              ) : (
                <>
                {page.pageNumber > 1 && <BrowseSummaryRow label="جمع منتقل از صفحه قبل" totals={page.previousTotal} />}
                {page.rows.map(({ node, depth }) => (
                  <BrowseRow key={node.account_id} node={node} depth={depth} tenantId={tenantId} fyId={filter.fiscalYearId} />
                ))}
                <BrowseSummaryRow label="جمع این صفحه" totals={page.pageTotal} />
                <BrowseSummaryRow label="جمع تا پایان این صفحه" totals={page.cumulativeTotal} />
                </>
              )}
            </tbody>
          </table>
        </div>
        </ReportSheet>
        ))}
        </PrintableReportShell>
        </>
      )}
    </div>
  );
}

function flattenBrowseNodes(nodes: AccountBrowseNode[], depth = 0): Array<{ node: AccountBrowseNode; depth: number }> {
  return nodes.flatMap((node) => [{ node, depth }, ...flattenBrowseNodes(node.children, depth + 1)]);
}

function BrowseSummaryRow({ label, totals }: { label: string; totals: Record<string, number> }) {
  return (
    <tr className="border-y border-slate-300 bg-slate-50 font-bold">
      <td className="px-3 py-2 text-end text-xs">{label}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.debit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.credit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.balance ?? 0)}</td>
    </tr>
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
    </>
  );
}
