import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { payablesAgingAction } from '@/features/purchases/actions';
import { Alert } from '@/components/ui';
import { formatNumber } from '@/lib/utils';
import { PayablesAgingExport } from './PayablesAgingExport';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تحلیل سنی پرداختنی‌ها' };

export default async function AgingPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await payablesAgingAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = result.data;
  const totals = rows.reduce((acc, r) => ({
    current: acc.current + Number(r.current),
    d1_30: acc.d1_30 + Number(r.d_30),
    d31_60: acc.d31_60 + Number(r.d_60),
    d61_90: acc.d61_90 + Number(r.d_90),
    d90_plus: acc.d90_plus + Number(r.over_90),
    total: acc.total + Number(r.total),
  }), { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0, total: 0 });

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/reports`}>
        ← گزارش‌ها
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">تحلیل سنی پرداختنی‌ها</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        وضعیت معوقات تامین‌کنندهان بر اساس تعداد روزهای گذشته از مهلت پرداخت
      </p>

      <div className="mb-4 flex justify-end"><PayablesAgingExport rows={rows} /></div>
      {rows.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <AlertCircle size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">هیچ مانده‌ی پرداختنی موجود نیست</p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">کد</th>
                <th className="px-3 py-2 text-start">تامین‌کننده</th>
                <th className="px-3 py-2 text-end w-28">جاری</th>
                <th className="px-3 py-2 text-end w-28">1–30 روز</th>
                <th className="px-3 py-2 text-end w-28">31–60 روز</th>
                <th className="px-3 py-2 text-end w-28">61–90 روز</th>
                <th className="px-3 py-2 text-end w-28">+90 روز</th>
                <th className="px-3 py-2 text-end w-32">جمع</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.supplier_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{r.supplier_code}</td>
                  <td className="px-3 py-2">
                    <Link href={`/tenants/${tenantId}/purchases/suppliers/${r.supplier_id}`} className="text-[var(--text-primary)] hover:underline">
                      {r.supplier_name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-end tabular-nums">{Number(r.current) > 0 ? formatNumber(r.current) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">{Number(r.d_30) > 0 ? formatNumber(r.d_30) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">{Number(r.d_60) > 0 ? formatNumber(r.d_60) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">{Number(r.d_90) > 0 ? formatNumber(r.d_90) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">{Number(r.over_90) > 0 ? formatNumber(r.over_90) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[var(--bg-secondary)] font-medium">
              <tr>
                <td colSpan={2} className="px-3 py-2 text-xs text-[var(--text-tertiary)]">مجموع</td>
                <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.current)}</td>
                <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">{formatNumber(totals.d1_30)}</td>
                <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">{formatNumber(totals.d31_60)}</td>
                <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">{formatNumber(totals.d61_90)}</td>
                <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">{formatNumber(totals.d90_plus)}</td>
                <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
