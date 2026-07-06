import Link from 'next/link';
import { Users } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { topSuppliersAction } from '@/features/purchases/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { TopSuppliersExport } from './TopSuppliersExport';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تامین‌کنندهان برتر' };

export default async function TopCustomersPage({ params }: Props) {
  const { tenantId } = await params;

  const activeFYResult = await getActiveFiscalYearAction(tenantId);
  const activeFY = activeFYResult.status === 'success' ? activeFYResult.data : null;

  const result = activeFY
    ? await topSuppliersAction(tenantId, { fiscal_year_id: activeFY.id, limit: 50 })
    : { status: 'success' as const, data: [] };

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = result.data;
  const grandTotal = rows.reduce((sum, r) => sum + Number(r.total_amount), 0);

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/reports`}>
        ← گزارش‌ها
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">تامین‌کنندهان برتر</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">{activeFY ? `دوره مالی: ${activeFY.name}` : ''}</p>

      <div className="mb-4 flex justify-end"><TopSuppliersExport rows={rows} /></div>
      {rows.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Users size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">داده‌ای برای نمایش وجود ندارد</p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-12">رتبه</th>
                <th className="px-3 py-2 text-start w-20">کد</th>
                <th className="px-3 py-2 text-start">تامین‌کننده</th>
                <th className="px-3 py-2 text-end w-20">فاکتور</th>
                <th className="px-3 py-2 text-end w-36">جمع خرید</th>
                <th className="px-3 py-2 text-end w-32">پرداخت‌شده</th>
                <th className="px-3 py-2 text-end w-32">مانده</th>
                <th className="px-3 py-2 text-end w-20">سهم</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => {
                const share = grandTotal > 0 ? (Number(r.total_amount) / grandTotal) * 100 : 0;
                return (
                  <tr key={r.supplier_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(idx + 1)}</td>
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{r.supplier_code}</td>
                    <td className="px-3 py-2">
                      <Link href={`/tenants/${tenantId}/purchases/suppliers/${r.supplier_id}`} className="text-[var(--text-primary)] hover:underline">
                        {r.supplier_name}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">{toFa(r.invoice_count)}</td>
                    <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(r.total_amount)}</td>
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">{formatNumber(r.paid_amount)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{Number(r.balance) > 0 ? formatNumber(r.balance) : '—'}</td>
                    <td className="px-3 py-2 text-end tabular-nums text-xs text-[var(--text-tertiary)]">{share.toFixed(1)}٪</td>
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
