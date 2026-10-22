import { requireRetailArea } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { getTemplateAction } from '@/features/printtemplates/actions';
import { TemplateEditor, type RealSource } from '@/features/printtemplates/TemplateEditor';
import { loadPermissions } from '@/features/rbac/server/guard';
import { getInvoiceAction, invoicePartyInfoAction, listInvoicesAction } from '@/features/store/invoices/actions';
import { getReturnAction, listReturnsAction } from '@/features/store/returns/actions';
import { getPartyAction } from '@/features/store/parties/actions';
import { getTenantAction } from '@/features/tenant/actions/tenant';
import type { DocType } from '@/features/printtemplates/types';

export const metadata = { title: 'طراحی قالب چاپ' };

// آخرین سند = بزرگ‌ترین شماره (کلیدهای مرتب‌سازی مجاز فهرست‌ها: شماره‌ی فاکتور/برگشت)
const latestBy = (sort: string) => ({ page: 1, pageSize: 1, sort, dir: 'desc' as const, filters: {} });

/** آخرین سند واقعی همان نوع برای پیش‌نمایش (اگر هست) */
async function latest(tenantId: string, docType: DocType): Promise<RealSource> {
  try {
    if (docType === 'sale' || docType === 'purchase' || docType === 'proforma') {
      const l = await listInvoicesAction(docType, tenantId, latestBy('invoice_number'));
      if ('error' in l || l.items.length === 0) return null;
      const inv = await getInvoiceAction(docType, tenantId, l.items[0].id);
      if (inv.status !== 'success') return null;
      const [party, info] = await Promise.all([getPartyAction(tenantId, inv.data.party_id), docType === 'sale' ? invoicePartyInfoAction(docType, tenantId, inv.data.party_id) : null]);
      return { type: 'invoice', kind: docType, inv: inv.data, party: party.status === 'success' ? party.data : null,
        balance: info?.status === 'success' ? Number(info.data.balance) : null };
    }
    const kind = docType === 'sale_return' ? 'sale' : 'purchase';
    const l = await listReturnsAction(kind, tenantId, latestBy('return_number'));
    if ('error' in l || l.items.length === 0) return null;
    const r = await getReturnAction(kind, tenantId, l.items[0].id);
    if (r.status !== 'success') return null;
    const party = await getPartyAction(tenantId, r.data.party_id);
    return { type: 'return', kind, r: r.data, party: party.status === 'success' ? party.data : null };
  } catch {
    return null;
  }
}

export default async function Page({ params }: { params: Promise<{ tenantId: string; templateId: string }> }) {
  const { tenantId, templateId } = await params;
  await requireRetailArea(tenantId, 'printTemplates');
  const [t, tenant, perms] = await Promise.all([getTemplateAction(tenantId, templateId), getTenantAction(tenantId), loadPermissions(tenantId)]);
  if (t.status === 'error') {
    return <TenantModulePageContainer><Alert variant="danger">{t.message}</Alert></TenantModulePageContainer>;
  }
  const real = await latest(tenantId, t.data.doc_type);
  return (
    <TenantModulePageContainer wide>
      
      <TemplateEditor tenantId={tenantId} template={t.data} company={tenant.status === 'success' ? tenant.data.tenant : null} real={real}
        canEdit={perms.isOwner || perms.permissions.has('store:print_template:manage')} />
    </TenantModulePageContainer>
  );
}
