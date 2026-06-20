import Link from 'next/link';
import { Plus, MinusCircle, TrendingUp, TrendingDown } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listDisposalsAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import type { DisposalType } from '@/features/fixedassets/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'واگذاری دارایی' };

const TYPE_LABEL: Record<DisposalType, { label: string; variant: 'default' | 'info' | 'warning' | 'danger' }> = {
  sale:      { label: 'فروش',        variant: 'info' },
  scrap:     { label: 'اوراق',        variant: 'warning' },
  write_off: { label: 'معدوم‌سازی',   variant: 'danger' },
  transfer:  { label: 'انتقال',       variant: 'default' },
};

export default async function DisposalsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listDisposalsAction(tenantId, { per_page: 100 });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = result.data.data ?? [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">واگذاری دارایی</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            فروش، اوراق، معدوم‌سازی یا انتقال دارایی‌های ثابت — صدور خودکار سند سود/زیان
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/fixed-assets/disposals/new`}>
          <Button iconStart={<Plus size={14} />}>واگذاری جدید</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <MinusCircle size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز واگذاری ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای فروش، اوراق یا معدوم‌سازی یک دارایی، روی «واگذاری جدید» کلیک کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره</th>
                <th className="text-right font-medium px-4 py-3">تاریخ</th>
                <th className="text-right font-medium px-4 py-3">دارایی</th>
                <th className="text-center font-medium px-4 py-3">نوع</th>
                <th className="text-end font-medium px-4 py-3">ارزش دفتری</th>
                <th className="text-end font-medium px-4 py-3">مبلغ واگذاری</th>
                <th className="text-end font-medium px-4 py-3">سود/زیان</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => {
                const gainLoss = Number(d.gain_loss);
                return (
                  <tr key={d.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      <Link
                        href={`/tenants/${tenantId}/fixed-assets/disposals/${d.id}`}
                        className="text-[var(--brand-primary)] hover:underline"
                      >
                        {d.disposal_no}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(d.disposal_date)}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/tenants/${tenantId}/fixed-assets/assets/${d.asset_id}`}
                        className="text-[var(--brand-primary)] hover:underline font-medium"
                      >
                        {d.asset_no}
                      </Link>
                      <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{d.asset_name}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={TYPE_LABEL[d.disposal_type].variant} size="sm">
                        {TYPE_LABEL[d.disposal_type].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums">{formatNumber(d.book_value_snapshot)}</td>
                    <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(d.sale_amount)}</td>
                    <td className="px-4 py-3 text-end tabular-nums">
                      <div className={`flex items-center justify-end gap-1 font-bold ${
                        gainLoss > 0 ? 'text-[var(--brand-success)]' : gainLoss < 0 ? 'text-[var(--brand-danger)]' : ''
                      }`}>
                        {gainLoss > 0 ? <TrendingUp size={12} /> : gainLoss < 0 ? <TrendingDown size={12} /> : null}
                        {formatNumber(Math.abs(gainLoss))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
