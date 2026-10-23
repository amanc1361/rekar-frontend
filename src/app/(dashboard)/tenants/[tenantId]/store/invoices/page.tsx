import { FileClock } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { EmptyState } from '@/components/ui';
import { InvoiceTabs } from '@/features/store/invoices/InvoiceTabs';
import { INVOICE_TABS, type InvoiceTab } from '@/features/store/invoices/tabs';
import { InvoicesList } from '@/features/store/invoices/InvoicesList';
import { ReturnsList } from '@/features/store/returns/ReturnsList';

export const metadata = { title: 'مدیریت فاکتورها' };

export default async function InvoicesPage({ params, searchParams }: {
  params: Promise<{ tenantId: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { tenantId } = await params;
  const { tab } = await searchParams;
  const active = (INVOICE_TABS.find((t) => t.key === tab)?.key ?? 'purchase') as InvoiceTab;
  const label = INVOICE_TABS.find((t) => t.key === active)!.label;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">مدیریت فاکتورها</h1>
      <div className="mb-4"><InvoiceTabs tenantId={tenantId} active={active} /></div>
      {active === 'purchase' || active === 'sale' || active === 'proforma'
        ? <InvoicesList key={active} kind={active} tenantId={tenantId} />
        : active === 'purchase-return' || active === 'sale-return'
        ? <ReturnsList key={active} kind={active === 'purchase-return' ? 'purchase' : 'sale'} tenantId={tenantId} />
        : <EmptyState icon={FileClock} title={`فاکتورهای ${label}`} description="این بخش در مرحله‌ی بعدی بازطراحی فروشگاه پیاده‌سازی می‌شود." />}
    </TenantModulePageContainer>
  );
}
