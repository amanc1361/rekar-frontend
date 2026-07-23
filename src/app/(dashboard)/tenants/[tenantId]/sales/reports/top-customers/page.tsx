import Link from 'next/link';
import { Users } from 'lucide-react';
import {
  PageHeader,
  RouteBreadcrumbs,
  TenantModulePageContainer,
} from '@/components/layout';
import {
  Alert,
  DataTable,
  EmptyState,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { topCustomersAction } from '@/features/sales/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { TopCustomerRow } from '@/types/api';
import { TopCustomersExport } from './TopCustomersExport';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'مشتریان برتر' };

export default async function TopCustomersPage({ params }: Props) {
  const { tenantId } = await params;
  const activeFYResult = await getActiveFiscalYearAction(tenantId);
  const activeFY =
    activeFYResult.status === 'success' ? activeFYResult.data : null;
  const result = activeFY
    ? await topCustomersAction(tenantId, {
        fiscal_year_id: activeFY.id,
        limit: 50,
      })
    : { status: 'success' as const, data: [] };

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = result.data;
  const grandTotal = rows.reduce((sum, row) => sum + Number(row.total_amount), 0);

  const columns: DataTableColumn<TopCustomerRow>[] = [
    {
      key: 'rank',
      header: 'رتبه',
      width: 'w-12',
      render: (_row, index) => (
        <span className="text-xs tabular-nums text-[var(--text-tertiary)]">
          {toFa(index + 1)}
        </span>
      ),
    },
    {
      key: 'code',
      header: 'کد',
      width: 'w-20',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
          {row.customer_code}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'مشتری',
      render: (row) => (
        <Link
          href={`/tenants/${tenantId}/sales/customers/${row.customer_id}`}
          className="text-[var(--text-primary)] hover:underline"
        >
          {row.customer_name}
        </Link>
      ),
    },
    {
      key: 'invoices',
      header: 'فاکتور',
      width: 'w-20',
      numeric: true,
      render: (row) => toFa(row.invoice_count),
    },
    {
      key: 'total',
      header: 'جمع خرید',
      width: 'w-36',
      numeric: true,
      render: (row) => <span className="font-medium">{formatNumber(row.total_amount)}</span>,
    },
    {
      key: 'paid',
      header: 'دریافت‌شده',
      width: 'w-32',
      numeric: true,
      render: (row) => (
        <span className="text-[var(--success)]">{formatNumber(row.paid_amount)}</span>
      ),
    },
    {
      key: 'balance',
      header: 'مانده',
      width: 'w-32',
      numeric: true,
      render: (row) => Number(row.balance) > 0 ? formatNumber(row.balance) : '—',
    },
    {
      key: 'share',
      header: 'سهم',
      width: 'w-20',
      numeric: true,
      render: (row) => (
        <span className="text-xs text-[var(--text-tertiary)]">
          {(grandTotal > 0 ? (Number(row.total_amount) / grandTotal) * 100 : 0).toFixed(1)}٪
        </span>
      ),
    },
  ];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <PageHeader
        title="مشتریان برتر"
        description={activeFY ? `دوره مالی: ${activeFY.name}` : undefined}
        className="mt-4 mb-6"
      />

      <TableToolbar
        resultCount={`${toFa(rows.length)} مشتری`}
        actions={<TopCustomersExport rows={rows} />}
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.customer_id}
        minWidth={900}
        caption="گزارش مشتریان برتر"
        empty={
          <EmptyState
            icon={Users}
            title="داده‌ای برای نمایش وجود ندارد"
          />
        }
      />
    </TenantModulePageContainer>
  );
}
