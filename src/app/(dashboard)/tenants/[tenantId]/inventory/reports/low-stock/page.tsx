import Link from 'next/link';
import { Package } from 'lucide-react';
import {
  PageHeader,
  RouteBreadcrumbs,
  TenantModulePageContainer,
} from '@/components/layout';
import {
  Alert,
  Badge,
  DataTable,
  EmptyState,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { lowStockAction } from '@/features/inventory/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { StockBalance } from '@/types/api';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'هشدار کمبود موجودی' };

export default async function LowStockPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await lowStockAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const columns: DataTableColumn<StockBalance>[] = [
    {
      key: 'code',
      header: 'کد',
      width: 'w-24',
      render: (stock) => (
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
          {stock.product_code}
        </span>
      ),
    },
    {
      key: 'product',
      header: 'کالا',
      render: (stock) => (
        <Link
          href={`/tenants/${tenantId}/inventory/reports/kardex?product=${stock.product_id}`}
          className="text-[var(--text-primary)] hover:underline"
        >
          {stock.product_name}
        </Link>
      ),
    },
    {
      key: 'warehouse',
      header: 'انبار',
      render: (stock) => (
        <span className="text-[var(--text-secondary)]">{stock.warehouse_name}</span>
      ),
    },
    {
      key: 'quantity',
      header: 'موجودی فعلی',
      width: 'w-32',
      numeric: true,
      render: (stock) => (
        <span className="font-medium text-[var(--danger)]">
          {formatNumber(Number(stock.quantity))}{' '}
          <span className="text-xs text-[var(--text-tertiary)]">{stock.base_unit}</span>
        </span>
      ),
    },
    {
      key: 'minimum',
      header: 'حداقل',
      width: 'w-28',
      numeric: true,
      render: (stock) => (
        <span className="text-[var(--text-secondary)]">
          {formatNumber(Number(stock.min_stock_level))}
        </span>
      ),
    },
    {
      key: 'shortage',
      header: 'کمبود',
      width: 'w-28',
      numeric: true,
      render: (stock) => (
        <Badge variant="warning">
          {formatNumber(Number(stock.min_stock_level) - Number(stock.quantity))}
        </Badge>
      ),
    },
  ];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <PageHeader
        title="هشدار کمبود موجودی"
        description="کالاهایی که موجودی آن‌ها به زیر حداقل تعریف‌شده رسیده است"
        className="mt-4 mb-6"
      />

      <TableToolbar resultCount={`${toFa(result.data.length)} ردیف کمبود`} />
      <DataTable
        columns={columns}
        rows={result.data}
        rowKey={(stock) => `${stock.product_id}-${stock.warehouse_id}`}
        minWidth={760}
        caption="گزارش کمبود موجودی"
        empty={
          <EmptyState
            icon={Package}
            title="هیچ کالایی زیر حداقل موجودی نیست — همه چیز روبه‌راه است 👍"
          />
        }
      />
    </TenantModulePageContainer>
  );
}
