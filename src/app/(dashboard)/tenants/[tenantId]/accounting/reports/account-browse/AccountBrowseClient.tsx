'use client';

import { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { ChevronLeft, FolderOpen, FileText, Loader2, Eye, Pencil, Home } from 'lucide-react';
import { Alert } from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { accountBrowseAction, generalLedgerAction } from '@/features/accounting/actions';
import { formatNumber, cn, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, AccountBrowseNode, GLRow } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
};

const LEVEL_LABELS: Record<number, string> = {
  0: 'گروه',
  1: 'کل',
  2: 'معین',
  3: 'تفصیلی',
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
  const [roots, setRoots] = useState<AccountBrowseNode[] | null>(null);
  // مسیر پیمایش: آرایه‌ی حساب‌هایی که واردشان شده‌ایم
  const [path, setPath] = useState<AccountBrowseNode[]>([]);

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
        setRoots(result.data);
        setPath([]); // بازگشت به ابتدا با هر اعمال جدید
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  // گره‌ی فعلی (آخرین عضو مسیر) و فرزندانی که باید نمایش داده شوند
  const current = path.length > 0 ? path[path.length - 1] : null;
  const displayNodes = current ? current.children : (roots ?? []);
  const isLeafLevel = current !== null && current.children.length === 0;

  const enter = (node: AccountBrowseNode) => {
    setPath((p) => [...p, node]);
  };
  const goToIndex = (idx: number) => {
    // idx = -1 یعنی ریشه (گروه‌ها)
    setPath((p) => p.slice(0, idx + 1));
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

      {roots && (
        <>
          {/* مسیر بازگشت (breadcrumb) */}
          <nav className="flex items-center gap-1.5 flex-wrap text-sm" data-no-print>
            <button
              type="button"
              onClick={() => goToIndex(-1)}
              className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors',
                path.length === 0
                  ? 'bg-[var(--accent)] text-[var(--text-on-brand)] font-medium'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
              )}
            >
              <Home size={14} /> گروه‌ها
            </button>
            {path.map((node, idx) => (
              <span key={node.account_id} className="inline-flex items-center gap-1.5">
                <ChevronLeft size={14} className="text-[var(--text-tertiary)]" />
                <button
                  type="button"
                  onClick={() => goToIndex(idx)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors max-w-[200px] truncate',
                    idx === path.length - 1
                      ? 'bg-[var(--accent)] text-[var(--text-on-brand)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                  )}
                >
                  <span className="font-mono text-xs tabular-nums">{node.account_code}</span>
                  <span className="truncate">{node.account_name}</span>
                </button>
              </span>
            ))}
          </nav>

          {/* عنوان سطح فعلی */}
          {current && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[var(--text-tertiary)]">
                {isLeafLevel ? 'ردیف‌های سند حساب' : `زیرمجموعه‌های ${LEVEL_LABELS[current.level] ?? ''}`}:
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{current.account_code}</span>
              <span className="font-medium text-[var(--text-primary)]">{current.account_name}</span>
            </div>
          )}

          {/* محتوای سطح فعلی */}
          {isLeafLevel ? (
            <LeafLedger tenantId={tenantId} account={current!} filter={filter} />
          ) : (
            <AccountList nodes={displayNodes} onEnter={enter} />
          )}
        </>
      )}
    </div>
  );
}

// فهرست حساب‌های یک سطح (گروه/کل/معین)
function AccountList({
  nodes, onEnter,
}: {
  nodes: AccountBrowseNode[];
  onEnter: (node: AccountBrowseNode) => void;
}) {
  if (nodes.length === 0) {
    return (
      <div className="rounded-md border border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
        زیرمجموعه‌ای وجود ندارد
      </div>
    );
  }

  return (
    <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
          <tr className="border-b border-[var(--border-primary)]">
            <th className="px-3 py-2 text-start">حساب</th>
            <th className="px-3 py-2 text-end w-32">بدهکار</th>
            <th className="px-3 py-2 text-end w-32">بستانکار</th>
            <th className="px-3 py-2 text-end w-32">مانده</th>
            <th className="px-3 py-2 w-8"></th>
          </tr>
        </thead>
        <tbody>
          {nodes.map((node) => {
            const netBalance = Number(node.net_balance);
            const hasChildren = node.children.length > 0;
            const Icon = hasChildren ? FolderOpen : FileText;
            return (
              <tr
                key={node.account_id}
                onClick={() => onEnter(node)}
                className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)] cursor-pointer"
              >
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Icon size={15} className="text-[var(--text-tertiary)] shrink-0" />
                    <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums shrink-0">{node.account_code}</span>
                    <span className="text-[var(--text-primary)]">{node.account_name}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-secondary)]">
                  {Number(node.closing_debit) > 0 ? formatNumber(node.closing_debit) : '—'}
                </td>
                <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-secondary)]">
                  {Number(node.closing_credit) > 0 ? formatNumber(node.closing_credit) : '—'}
                </td>
                <td className={cn(
                  'px-3 py-2.5 text-end tabular-nums font-medium',
                  netBalance > 0 && 'text-[var(--success)]',
                  netBalance < 0 && 'text-[var(--danger)]'
                )}>
                  {netBalance === 0 ? '—' : formatNumber(Math.abs(netBalance))}
                </td>
                <td className="px-3 py-2.5 text-[var(--text-tertiary)]">
                  <ChevronLeft size={16} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ردیف‌های سند یک حساب تفصیلی + لینک مشاهده/ویرایش سند
function LeafLedger({
  tenantId, account, filter,
}: {
  tenantId: string;
  account: AccountBrowseNode;
  filter: ReportFilterValue;
}) {
  const [rows, setRows] = useState<GLRow[] | null>(null);
  const [glError, setGlError] = useState<string | null>(null);
  const [pending, startGl] = useTransition();
  const [glPage, setGlPage] = useState(1);
  const GL_PER_PAGE = 50;

  // بارگذاری ردیف‌ها هنگام ورود به این حساب
  useEffect(() => {
    setRows(null);
    setGlError(null);
    setGlPage(1);
    startGl(async () => {
      const result = await generalLedgerAction(tenantId, account.account_id, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
      });
      if (result.status === 'success') {
        setRows(result.data.rows);
      } else {
        setGlError(result.message ?? 'خطا در بارگذاری ردیف‌های سند');
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.account_id]);

  if (pending) {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--text-tertiary)] py-8 justify-center">
        <Loader2 size={16} className="animate-spin" /> در حال بارگذاری ردیف‌های سند…
      </div>
    );
  }
  if (glError) return <Alert variant="danger">{glError}</Alert>;
  if (rows && rows.length === 0) {
    return (
      <div className="rounded-md border border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
        گردشی برای این حساب در این دوره ثبت نشده است.
      </div>
    );
  }
  if (!rows) return null;

  const glTotalPages = Math.max(1, Math.ceil(rows.length / GL_PER_PAGE));
  const safePage = Math.min(glPage, glTotalPages);
  const pagedRows = rows.slice((safePage - 1) * GL_PER_PAGE, safePage * GL_PER_PAGE);
  const glFrom = (safePage - 1) * GL_PER_PAGE;

  return (
    <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
          <tr className="border-b border-[var(--border-primary)]">
            <th className="px-3 py-2 text-start w-28">تاریخ</th>
            <th className="px-3 py-2 text-start w-20">سند</th>
            <th className="px-3 py-2 text-start">شرح</th>
            <th className="px-3 py-2 text-end w-32">بدهکار</th>
            <th className="px-3 py-2 text-end w-32">بستانکار</th>
            <th className="px-3 py-2 text-end w-32">مانده</th>
            <th className="px-3 py-2 text-center w-28">عملیات</th>
          </tr>
        </thead>
        <tbody>
          {pagedRows.map((row, idx) => (
            <tr key={glFrom + idx} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
              <td className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">
                {formatIsoJalali(row.entry_date)}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
                #{toFa(row.document_number)}
              </td>
              <td className="px-3 py-2 text-[var(--text-secondary)]">
                <span className="text-[var(--text-primary)]">{row.entry_description}</span>
                {row.line_description && (
                  <span className="text-xs text-[var(--text-tertiary)]"> — {row.line_description}</span>
                )}
              </td>
              <td className="px-3 py-2 text-end tabular-nums">
                {Number(row.debit) > 0 ? formatNumber(row.debit) : '—'}
              </td>
              <td className="px-3 py-2 text-end tabular-nums">
                {Number(row.credit) > 0 ? formatNumber(row.credit) : '—'}
              </td>
              <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                {formatNumber(row.running_balance)}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center justify-center gap-2">
                  <Link
                    href={`/tenants/${tenantId}/accounting/journal/${row.entry_id}`}
                    className="inline-flex items-center gap-1 text-[var(--text-tertiary)] hover:text-[var(--accent)]"
                    title="مشاهده سند"
                  >
                    <Eye size={14} />
                  </Link>
                  <Link
                    href={`/tenants/${tenantId}/accounting/journal/${row.entry_id}/edit`}
                    className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline text-xs"
                    title="ویرایش سند"
                  >
                    <Pencil size={13} /> ویرایش
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > GL_PER_PAGE && (
        <div className="flex items-center justify-between gap-3 flex-wrap p-3 border-t border-[var(--border-primary)] no-print">
          <div className="text-xs text-[var(--text-tertiary)]">
            نمایش {toFa(glFrom + 1)}–{toFa(Math.min(safePage * GL_PER_PAGE, rows.length))} از {toFa(rows.length)} ردیف
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGlPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center justify-center h-8 px-3 rounded-lg text-sm border border-[var(--border-primary)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              قبلی
            </button>
            <span className="text-sm text-[var(--text-secondary)] tabular-nums px-2">
              صفحه {toFa(safePage)} از {toFa(glTotalPages)}
            </span>
            <button
              type="button"
              onClick={() => setGlPage((p) => Math.min(glTotalPages, p + 1))}
              disabled={safePage >= glTotalPages}
              className="inline-flex items-center justify-center h-8 px-3 rounded-lg text-sm border border-[var(--border-primary)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              بعدی
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
