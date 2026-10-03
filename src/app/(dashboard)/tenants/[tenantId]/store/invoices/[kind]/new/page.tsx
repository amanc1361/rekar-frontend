import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import Link from 'next/link';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getInvoiceAction } from '@/features/store/invoices/actions';
import { loadInvoiceFormData } from '@/features/store/invoices/formData';
import { InvoiceForm } from '@/features/store/invoices/InvoiceForm';
import { invoiceKind } from '@/features/store/invoices/kind';
import { KIND } from '@/features/store/invoices/types';

export const metadata = { title: 'فاکتور جدید' };

export default async function NewInvoicePage({ params, searchParams }: {
  params: Promise<{ tenantId: string; kind: string }>; searchParams: Promise<{ copy?: string; proforma?: string }>;
}) {
  const { tenantId, kind: k } = await params;
  const kind = invoiceKind(k);
  const { copy, proforma } = await searchParams;
  const fromProforma = kind === 'sale' && proforma ? proforma : undefined;
  const [data, source] = await Promise.all([
    loadInvoiceFormData(kind, tenantId),
    fromProforma ? getInvoiceAction('proforma', tenantId, fromProforma) : copy ? getInvoiceAction(kind, tenantId, copy) : null,
  ]);
  // کپی/تبدیل: طرف حساب، تسویه، انبار پیش‌فرض، ردیف‌ها (با انبار هر ردیف و فی پیش‌فاکتور)، مالیات، اضافات/کسورات و توضیحات؛
  // نه شماره، تاریخ (امروز)، اعتبار، پیوست — و هیچ ثبتی تا ذخیره‌ی فاکتور فروش با روند عادی
  const src = source?.status === 'success' ? source.data : undefined;
  const copyFrom = src ? { ...src, supplier_invoice_number: '', attachment_name: '', valid_until: undefined } : undefined;
  const base = `/tenants/${tenantId}/store/invoices`;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {KIND[kind].title} جدید{src ? ` (${fromProforma ? 'از پیش‌فاکتور' : 'کپی از'} ${src.invoice_number.toLocaleString('fa-IR')})` : ''}
      </h1>
      {fromProforma && source?.status === 'error' && <Alert variant="danger">{source.message}</Alert>}
      {fromProforma && src?.converted_sale_id ? (
        <Alert variant="warning">
          این پیش‌فاکتور قبلاً به فاکتور فروش تبدیل شده است.{' '}
          <Link href={`${base}/sale/${src.converted_sale_id}`} className="font-medium underline">مشاهده فاکتور فروش {(src.converted_sale_number ?? 0).toLocaleString('fa-IR')}</Link>
        </Alert>
      ) : (
        <>
          {fromProforma && src?.expired && <div className="mb-3"><Alert variant="warning">اعتبار این پیش‌فاکتور منقضی شده است؛ قیمت‌ها و موجودی را پیش از ثبت بازبینی کنید.</Alert></div>}
          <InvoiceForm kind={kind} tenantId={tenantId} canSettle={hasPermission(await loadPermissions(tenantId), kind === 'sale' ? 'treasury:receipt:create' : 'treasury:payment:create')} {...data} copyFrom={copyFrom} sourceProformaId={fromProforma && src ? fromProforma : undefined} />
        </>
      )}
    </TenantModulePageContainer>
  );
}
