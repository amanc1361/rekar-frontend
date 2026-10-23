import { requireRetailArea } from '@/features/retail/server';
import { canReadRetailDocument } from '@/features/retail/documents';
import { RetailStoreContainer } from '@/features/retail/RetailStoreContainer';
import { InvoiceTabs } from '@/features/store/invoices/InvoiceTabs';
import { INVOICE_TABS } from '@/features/store/invoices/tabs';
import { InvoicesList } from '@/features/store/invoices/InvoicesList';
import { ReturnsList } from '@/features/store/returns/ReturnsList';

export const metadata = { title: 'فاکتورها و برگشت‌ها' };
export default async function Page({ params, searchParams }: {
  params: Promise<{ tenantId: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { tenantId } = await params;
  const { access } = await requireRetailArea(tenantId, 'invoices');
  const { tab } = await searchParams;
  const tabs = [...INVOICE_TABS].sort((a, b) => Number(b.key === 'sale') - Number(a.key === 'sale')).filter((t) => canReadRetailDocument(access, t.key.endsWith('-return') ? 'return' : 'invoice', t.key));
  const active = tabs.find((t) => t.key === tab)?.key ?? tabs[0]?.key;
  return <RetailStoreContainer>
    <h1 className="text-2xl font-bold">فاکتورها و برگشت‌ها</h1>
    <p className="text-sm text-[var(--text-secondary)]">فروش و خرید، پیش‌فاکتور و کالای برگشتی را اینجا مدیریت کنید. موجودی و حساب‌ها هنگام ثبت، خودکار به‌روز می‌شوند.</p>
    {active && <><InvoiceTabs tenantId={tenantId} active={active} tabs={tabs} />
    {active === 'sale' || active === 'purchase' || active === 'proforma'
      ? <InvoicesList key={active} tenantId={tenantId} kind={active} />
      : <ReturnsList key={active} tenantId={tenantId} kind={active === 'sale-return' ? 'sale' : 'purchase'} />}</>}
  </RetailStoreContainer>;
}
