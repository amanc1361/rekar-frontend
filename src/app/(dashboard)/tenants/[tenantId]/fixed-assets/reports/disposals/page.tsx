import Link from 'next/link';
import { MinusCircle, TrendingUp, TrendingDown, Filter } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { reportDisposalSummaryAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, formatDate } from '@/lib/utils';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ start_date?: string; end_date?: string }>;
};

export const metadata = { title: 'خلاصه واگذاری‌ها' };

const TYPE_LABEL: Record<string, { label: string; variant: 'default' | 'info' | 'warning' | 'danger' }> = {
  sale:      { label: 'فروش',        variant: 'info' },
  scrap:     { label: 'اوراق',        variant: 'warning' },
  write_off: { label: 'معدوم‌سازی',   variant: 'danger' },
  transfer:  { label: 'انتقال',       variant: 'default' },
};

export default async function DisposalSummaryReportPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const result = await reportDisposalSummaryAction(tenantId, {
    start_date: sp.start_date,
    end_date: sp.end_date,
  });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const data = result.data;
  const netGainLoss = Number(data.net_gain_loss);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between mt-1 mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">خلاصه واگذاری‌ها</h1>
          <p className="text-sm text-[var(--text-tertiary)]">
            گزارش واگذاری‌های دارایی در بازه زمانی + جمع سود/زیان
          </p>
        </div>
        <PrintButton filename="asset-disposals" />
      </div>

      {/* فیلتر تاریخ — فرم GET ساده */}
      <Card className="mb-5">
        <CardContent className="p-4">
          <form className="flex items-end gap-3 flex-wrap" action="">
            <div className="flex-1 min-w-[180px]">
              <label className="text-xs text-[var(--text-tertiary)] block mb-1">از تاریخ</label>
              <input
                type="date"
                name="start_date"
                defaultValue={sp.start_date ?? ''}
                dir="ltr"
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="text-xs text-[var(--text-tertiary)] block mb-1">تا تاریخ</label>
              <input
                type="date"
                name="end_date"
                defaultValue={sp.end_date ?? ''}
                dir="ltr"
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <Button type="submit" iconStart={<Filter size={13} />}>اعمال فیلتر</Button>
          </form>
        </CardContent>
      </Card>

      {/* آمار */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع ارزش دفتری</p>
            <p className="text-base font-bold tabular-nums mt-1">{formatNumber(data.total_book_value)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع مبلغ واگذاری</p>
            <p className="text-base font-bold tabular-nums mt-1">{formatNumber(data.total_sale)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع سود</p>
            <p className="text-base font-bold tabular-nums mt-1 text-[var(--brand-success)]">
              {formatNumber(data.total_gain)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع زیان</p>
            <p className="text-base font-bold tabular-nums mt-1 text-[var(--brand-danger)]">
              {formatNumber(data.total_loss)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">سود/زیان خالص</p>
            <p className={`text-base font-bold tabular-nums mt-1 flex items-center gap-1 ${
              netGainLoss > 0
                ? 'text-[var(--brand-success)]'
                : netGainLoss < 0
                  ? 'text-[var(--brand-danger)]'
                  : ''
            }`}>
              {netGainLoss > 0 ? <TrendingUp size={12} /> : netGainLoss < 0 ? <TrendingDown size={12} /> : null}
              {formatNumber(Math.abs(netGainLoss))}
            </p>
          </CardContent>
        </Card>
      </div>

      {data.rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <MinusCircle size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">واگذاری‌ای در این بازه وجود ندارد</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای دیدن نتایج، بازه تاریخ را تغییر دهید یا فیلتر را پاک کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-3 py-3">شماره</th>
                <th className="text-right font-medium px-3 py-3">تاریخ</th>
                <th className="text-right font-medium px-3 py-3">دارایی</th>
                <th className="text-center font-medium px-3 py-3">نوع</th>
                <th className="text-end font-medium px-3 py-3">ارزش دفتری</th>
                <th className="text-end font-medium px-3 py-3">مبلغ واگذاری</th>
                <th className="text-end font-medium px-3 py-3">سود/زیان</th>
                <th className="text-right font-medium px-3 py-3">خریدار</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => {
                const gl = Number(r.gain_loss);
                const typeMeta = TYPE_LABEL[r.disposal_type] ?? TYPE_LABEL.sale;
                return (
                  <tr key={r.disposal_id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2.5 font-mono text-xs tabular-nums">
                      <Link
                        href={`/tenants/${tenantId}/fixed-assets/disposals/${r.disposal_id}`}
                        className="text-[var(--brand-primary)] hover:underline"
                      >
                        {r.disposal_no}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-tertiary)]">{formatDate(r.disposal_date)}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-mono text-xs tabular-nums">{r.asset_no}</div>
                      <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{r.asset_name}</div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <Badge variant={typeMeta.variant} size="sm">{typeMeta.label}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.book_value_snapshot)}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums font-bold">{formatNumber(r.sale_amount)}</td>
                    <td className={`px-3 py-2.5 text-end tabular-nums font-bold ${
                      gl > 0 ? 'text-[var(--brand-success)]' : gl < 0 ? 'text-[var(--brand-danger)]' : ''
                    }`}>
                      {gl !== 0 && (gl > 0 ? '+' : '−')}
                      {formatNumber(Math.abs(gl))}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-tertiary)]">{r.buyer_name || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-3 py-3" colSpan={4}>جمع کل</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(data.total_book_value)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(data.total_sale)}</td>
                <td className={`px-3 py-3 text-end tabular-nums ${
                  netGainLoss > 0 ? 'text-[var(--brand-success)]' : netGainLoss < 0 ? 'text-[var(--brand-danger)]' : ''
                }`}>
                  {netGainLoss !== 0 && (netGainLoss > 0 ? '+' : '−')}
                  {formatNumber(Math.abs(netGainLoss))}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
