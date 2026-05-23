import { TenantModulePageContainer } from '@/components/layout';
import Link from 'next/link';
import {
  Wallet, ChevronLeft, TrendingUp, AlertCircle, DollarSign,
} from 'lucide-react';
import { SALES_HUB_COPY, getSalesHubSections } from '@/constants/app';
import {
  Card, CardContent, CardTitle, CardDescription, Alert,
} from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { salesSummaryAction } from '@/features/sales/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: SALES_HUB_COPY.title };

export default async function SalesHubPage({ params }: Props) {
  const { tenantId } = await params;

  const activeFYResult = await getActiveFiscalYearAction(tenantId);
  const activeFY = activeFYResult.status === 'success' ? activeFYResult.data : null;

  const summaryResult = activeFY
    ? await salesSummaryAction(tenantId, { fiscal_year_id: activeFY.id })
    : { status: 'success' as const, data: null };

  const sections = getSalesHubSections(tenantId);

  const summary = summaryResult.status === 'success' ? summaryResult.data : null;

  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{SALES_HUB_COPY.title}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {SALES_HUB_COPY.description}
        </p>
      </div>

      {!activeFY ? (
        <Alert variant="warning" className="mb-6">{SALES_HUB_COPY.activeFiscalYearWarning}</Alert>
      ) : summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
                <DollarSign size={12} />
                <span>{SALES_HUB_COPY.totalSales} ({activeFY.name})</span>
              </div>
              <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">{formatNumber(summary.total_sales)}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">{toFa(summary.total_invoice_count)} {SALES_HUB_COPY.invoice}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
                <Wallet size={12} />
                <span>{SALES_HUB_COPY.received}</span>
              </div>
              <p className="text-2xl font-bold tabular-nums text-[var(--success)]">{formatNumber(summary.total_received)}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">{SALES_HUB_COPY.fromAllInvoices}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
                <TrendingUp size={12} />
                <span>{SALES_HUB_COPY.receivable}</span>
              </div>
              <p className="text-2xl font-bold tabular-nums text-[var(--warning)]">{formatNumber(summary.total_receivable)}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">{SALES_HUB_COPY.receivableDescription}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
                <AlertCircle size={12} />
                <span>{SALES_HUB_COPY.overdue}</span>
              </div>
              <p className={`text-2xl font-bold tabular-nums ${Number(summary.overdue_amount) > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'}`}>
                {formatNumber(summary.overdue_amount)}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">{toFa(summary.overdue_count)} {SALES_HUB_COPY.overdueInvoice}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {summary && summary.top_customer_name && (
        <Card className="mb-6">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">{SALES_HUB_COPY.topCustomer}</p>
              <p className="mt-1 text-base font-medium text-[var(--text-primary)]">{summary.top_customer_name}</p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[var(--text-tertiary)]">{SALES_HUB_COPY.topCustomerAmount}</p>
              <p className="mt-1 text-base font-bold tabular-nums">{formatNumber(summary.top_customer_amount)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {summary && (
        <div className="mb-6">
          <p className="text-xs text-[var(--text-tertiary)] mb-2">{SALES_HUB_COPY.quickAccess}</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/tenants/${tenantId}/sales/documents?type=invoice&status=draft`}
              className="px-3 py-1.5 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] text-[var(--text-secondary)]">
              {SALES_HUB_COPY.draftInvoices}
            </Link>
            {summary.overdue_count > 0 && (
              <Link href={`/tenants/${tenantId}/sales/reports/aging`}
                className="px-3 py-1.5 text-xs rounded-md border border-[var(--danger)] text-[var(--danger)] bg-[var(--bg-primary)] hover:bg-[var(--interactive-hover)]">
                ⚠️ {toFa(summary.overdue_count)} {SALES_HUB_COPY.overdueInvoice}
              </Link>
            )}
            <Link href={`/tenants/${tenantId}/sales/documents?type=quote`}
              className="px-3 py-1.5 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] text-[var(--text-secondary)]">
              {SALES_HUB_COPY.quotes}
            </Link>
            <Link href={`/tenants/${tenantId}/sales/documents/new?type=invoice`}
              className="px-3 py-1.5 text-xs rounded-md border border-[var(--text-primary)] bg-[var(--bg-primary)] hover:bg-[var(--interactive-hover)]">
              {SALES_HUB_COPY.newInvoice}
            </Link>
            <Link href={`/tenants/${tenantId}/sales/payments/new`}
              className="px-3 py-1.5 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] text-[var(--text-secondary)]">
              {SALES_HUB_COPY.newPayment}
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="hover:border-[var(--border-secondary)] transition-colors cursor-pointer">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <s.icon size={20} />
                </div>
                <div className="flex-1">
                  <CardTitle>{s.title}</CardTitle>
                  <CardDescription className="mt-1">{s.description}</CardDescription>
                </div>
                <ChevronLeft size={16} className="text-[var(--text-tertiary)] shrink-0 mt-1" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
