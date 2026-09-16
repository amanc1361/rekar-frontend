'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle, XCircle, Trash2, Edit, FileText, Receipt, Package, Wallet,
  ArrowRightFromLine, Copy, Printer, RotateCcw,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent,
} from '@/components/ui';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  confirmSalesDocAction, voidSalesDocAction, deleteSalesDocAction, convertToInvoiceAction, duplicateSalesDocAction,
} from '@/features/sales/actions';
import { SalesStatusBadge } from '@/features/sales/components/SalesStatusBadge';
import { LineAttachments } from '@/features/sales/components/LineAttachments';
import { StagePicker } from '@/features/stages/components/StagePicker';
import { SALES_DOC_TYPE_LABELS } from '@/features/sales/helpers';
import { ReturnDialog } from '@/features/sales/components/ReturnDialog';
import { InvoiceReturnsHistory } from '@/features/sales/components/InvoiceReturnsHistory';
import { DocumentCommissionsSection } from '@/features/agents/components/DocumentCommissionsSection';
import type {
  SalesDocument, Customer, Warehouse, FiscalYearAccounting, Product,
} from '@/types/api';

type Props = {
  tenantId: string;
  document: SalesDocument;
  customer: Customer | null;
  fiscalYears: FiscalYearAccounting[];
  warehouses: Warehouse[];
  products: Product[];
};

export function DocumentDetail({
  tenantId, document, customer, fiscalYears, warehouses, products,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showReturnDialog, setShowReturnDialog] = useState(false);

  const fy = fiscalYears.find((f) => f.id === document.fiscal_year_id);
  const warehouse = document.warehouse_id ? warehouses.find((w) => w.id === document.warehouse_id) : null;
  const productMap = new Map(products.map((p) => [p.id, p]));

  const isDraft = document.status === 'draft';
  const isConfirmed = document.status === 'confirmed';
  const balance = Number(document.total_amount) - Number(document.paid_amount);

  const handleConfirm = async () => {
    if (!await confirmAction('این سند تأیید نهایی خواهد شد.\n• حواله انبار به‌صورت خودکار ساخته می‌شود.\n• سند حسابداری متناظر ثبت می‌شود.\nادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await confirmSalesDocAction(tenantId, document.id);
      if (result.status === 'success') router.refresh();
      else setError(result.message ?? 'خطا');
    });
  };

  const handleVoid = () => {
    const reason = prompt('دلیل ابطال (اختیاری):');
    if (reason === null) return;
    setError(null);
    startTransition(async () => {
      const result = await voidSalesDocAction(tenantId, document.id, reason);
      if (result.status === 'success') router.refresh();
      else setError(result.message ?? 'خطا');
    });
  };

  const handleDelete = async () => {
    if (!await confirmAction('این پیش‌نویس حذف خواهد شد. ادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteSalesDocAction(tenantId, document.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/documents`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handleConvert = async () => {
    if (!await confirmAction('یک فاکتور جدید با ردیف‌های این سند ساخته می‌شود. ادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await convertToInvoiceAction(tenantId, document.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/documents/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handleDuplicate = async () => {
    if (!await confirmAction('یک کپی جدید از این سند به‌صورت پیش‌نویس ساخته می‌شود. ادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await duplicateSalesDocAction(tenantId, document.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/documents/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handlePrint = () => {
    window.open(`/tenants/${tenantId}/sales/documents/${document.id}/print`, '_blank');
  };

  return (
    <div className="space-y-5 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {SALES_DOC_TYPE_LABELS[document.document_type]} #{toFa(document.document_number)}
          </h1>
          <div className="mt-1 flex items-center gap-2">
            <SalesStatusBadge status={document.status} />
            {document.status === 'confirmed' && balance > 0 && (
              <Badge variant="warning">مانده: {formatNumber(balance)}</Badge>
            )}
            {document.status === 'confirmed' && balance <= 0 && (
              <Badge variant="success">پرداخت شده</Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/tenants/${tenantId}/sales/documents/${document.id}/print`} target="_blank">
            <Button variant="outline" iconStart={<Printer size={14} />}>چاپ</Button>
          </Link>
          <Button variant="ghost" iconStart={<Copy size={14} />} onClick={handleDuplicate} disabled={pending}>
            کپی
          </Button>
          {isDraft && (
            <>
              <Link href={`/tenants/${tenantId}/sales/documents/${document.id}/edit`}>
                <Button variant="outline" iconStart={<Edit size={14} />}>ویرایش</Button>
              </Link>
              <Button variant="primary" iconStart={<CheckCircle size={14} />} onClick={handleConfirm} loading={pending}>
                تأیید دائم
              </Button>
              <Button variant="ghost" iconStart={<Trash2 size={14} />} onClick={handleDelete} disabled={pending}>حذف</Button>
            </>
          )}
          {(document.document_type === 'quote' || document.document_type === 'order') && document.status !== 'voided' && document.status !== 'invoiced' && (
            <Button variant="outline" iconStart={<ArrowRightFromLine size={14} />} onClick={handleConvert} loading={pending}>
              تبدیل به فاکتور
            </Button>
          )}
          {isConfirmed && (
            <>
              {document.document_type === 'invoice' && balance > 0 && (
                <Link href={`/tenants/${tenantId}/sales/payments/new?customer=${document.customer_id}&document=${document.id}`}>
                  <Button variant="primary" iconStart={<Wallet size={14} />}>ثبت دریافت</Button>
                </Link>
              )}
              {document.document_type === 'invoice' && (
                <Button
                  variant="outline"
                  iconStart={<RotateCcw size={14} />}
                  onClick={() => setShowReturnDialog(true)}
                  disabled={pending}
                >
                  برگشت از فروش
                </Button>
              )}
              <Button variant="ghost" iconStart={<XCircle size={14} />} onClick={handleVoid} disabled={pending}>
                ابطال
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Return Dialog (Phase 2) */}
      {showReturnDialog && (
        <ReturnDialog
          tenantId={tenantId}
          invoiceId={document.id}
          invoiceNumber={document.document_number}
          productMap={productMap}
          onClose={() => setShowReturnDialog(false)}
          onSuccess={(returnId) => {
            setShowReturnDialog(false);
            router.push(`/tenants/${tenantId}/sales/documents/${returnId}`);
          }}
        />
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {document.parent_document_id && (
        <Alert variant="info">
          <div className="flex items-center justify-between text-sm">
            <p>این سند از روی یک سند مرجع تبدیل شده است.</p>
            <Link href={`/tenants/${tenantId}/sales/documents/${document.parent_document_id}`}
              className="font-medium text-[var(--text-primary)] hover:underline">
              مشاهده سند مرجع ←
            </Link>
          </div>
        </Alert>
      )}

      {/* Phase 2: Returns history for invoices */}
      {document.document_type === 'invoice' && isConfirmed && (
        <InvoiceReturnsHistory tenantId={tenantId} invoiceId={document.id} />
      )}

      {/* Phase 3: Commissions for invoices */}
      {document.document_type === 'invoice' && isConfirmed && (
        <DocumentCommissionsSection tenantId={tenantId} docId={document.id} />
      )}

      {/* Auto-linked documents */}
      {isConfirmed && document.journal_entry_id && (
        <Alert variant="info">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
            <p>
              این سند تأیید دائم شده و سند حسابداری متناظر <strong>به‌صورت خودکار</strong> ثبت شده است.
            </p>
            <div className="flex items-center gap-3">
              {document.inventory_doc_id && (
                <Link href={`/tenants/${tenantId}/inventory/documents/${document.inventory_doc_id}`}
                  className="font-medium text-[var(--text-primary)] hover:underline">
                  <Package size={12} className="inline me-1" /> سند انبار
                </Link>
              )}
              <Link href={`/tenants/${tenantId}/accounting/journal/${document.journal_entry_id}`}
                className="font-medium text-[var(--text-primary)] hover:underline">
                <FileText size={12} className="inline me-1" /> سند حسابداری
              </Link>
            </div>
          </div>
        </Alert>
      )}

      {document.status === 'voided' && document.reversal_journal_entry_id && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
            <p>این سند لغو شده — سند معکوس به‌صورت خودکار ثبت شده.</p>
            <Link href={`/tenants/${tenantId}/accounting/journal/${document.reversal_journal_entry_id}`}
              className="font-medium text-[var(--text-primary)] hover:underline">
              سند معکوس ←
            </Link>
          </div>
        </Alert>
      )}

      {/* Header info */}
      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">تاریخ</p>
              <p className="mt-1 text-[var(--text-primary)] tabular-nums" dir="ltr">{formatIsoJalali(document.document_date)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مهلت پرداخت</p>
              <p className="mt-1 text-[var(--text-primary)] tabular-nums" dir="ltr">{formatIsoJalali(document.due_date ?? '')}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">دوره مالی</p>
              <p className="mt-1 text-[var(--text-primary)]">{fy?.name ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مرجع</p>
              <p className="mt-1 text-[var(--text-primary)]">{document.reference || '—'}</p>
            </div>
          </div>
          {document.description && (
            <div className="mt-4 pt-4 border-t border-[var(--border-primary)]">
              <p className="text-xs text-[var(--text-tertiary)]">شرح</p>
              <p className="mt-1 text-sm text-[var(--text-primary)]">{document.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer + warehouse */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-tertiary)] mb-2">مشتری</p>
            {customer ? (
              <>
                <Link href={`/tenants/${tenantId}/sales/customers/${customer.id}`}
                  className="text-base font-medium text-[var(--text-primary)] hover:underline">
                  {customer.name}
                </Link>
                <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">کد: {toFa(customer.code)}</p>
                {customer.phone && <p className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">{customer.phone}</p>}
                {customer.national_id && <p className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">شناسه: {customer.national_id}</p>}
              </>
            ) : <p className="text-sm text-[var(--text-tertiary)]">—</p>}
          </CardContent>
        </Card>

        {warehouse && (
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-[var(--text-tertiary)] mb-2">انبار مبدأ</p>
              <p className="text-base font-medium text-[var(--text-primary)]">{warehouse.name}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">کد: {toFa(warehouse.code)}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Lines */}
      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-primary)]">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">ردیف‌ها ({toFa(document.lines.length)})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th className="px-3 py-2 text-start w-10">#</th>
                  <th className="px-3 py-2 text-start">کالا</th>
                  <th className="px-3 py-2 text-end w-24">مقدار</th>
                  <th className="px-3 py-2 text-end w-32">قیمت واحد</th>
                  <th className="px-3 py-2 text-end w-28">تخفیف</th>
                  <th className="px-3 py-2 text-end w-28">مالیات</th>
                  <th className="px-3 py-2 text-end w-32">جمع کل</th>
                </tr>
              </thead>
              <tbody>
                {document.lines.map((l) => {
                  const product = productMap.get(l.product_id);
                  return (
                    <tr key={l.id} className="border-b border-[var(--border-primary)] last:border-0">
                      <td className="px-3 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(l.line_no)}</td>
                      <td className="px-3 py-2">
                        {product ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{toFa(product.code)}</span>
                            <span className="text-[var(--text-primary)]">{product.name}</span>
                            <span className="text-xs text-[var(--text-tertiary)]">({product.base_unit})</span>
                          </div>
                        ) : (
                          <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{l.product_id.slice(0, 8)}
                        {l.options_summary && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-[var(--color-brand-500)]/8 px-2 py-0.5 text-[11px] text-[var(--color-brand-600)]">
                            {l.options_summary}
                          </div>
                        )}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {l.unit_name && Number(l.conversion_factor ?? '1') !== 1 ? (
                          <span>
                            {formatNumber(l.unit_quantity ?? l.quantity)}
                            <span className="text-xs text-[var(--text-tertiary)]"> {l.unit_name}</span>
                          </span>
                        ) : (
                          formatNumber(l.quantity)
                        )}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {l.unit_name && Number(l.conversion_factor ?? '1') !== 1
                          ? formatNumber(Number(l.unit_price) * Number(l.conversion_factor))
                          : formatNumber(l.unit_price)}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                        {Number(l.discount_amount) > 0 ? `-${formatNumber(l.discount_amount)}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                        {Number(l.tax_amount) > 0 ? formatNumber(l.tax_amount) : '—'}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(l.line_total)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-[var(--bg-secondary)] text-sm">
                <tr>
                  <td colSpan={6} className="px-3 py-2 text-end text-[var(--text-tertiary)]">جمع کل</td>
                  <td className="px-3 py-2 text-end tabular-nums">{formatNumber(document.subtotal)}</td>
                </tr>
                {Number(document.discount_amount) > 0 && (
                  <>
                    {Number(document.overall_discount) > 0 ? (
                      <>
                        <tr>
                          <td colSpan={6} className="px-3 py-2 text-end text-[var(--text-tertiary)]">تخفیف ردیفی</td>
                          <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">-{formatNumber(Number(document.discount_amount) - Number(document.overall_discount))}</td>
                        </tr>
                        <tr>
                          <td colSpan={6} className="px-3 py-2 text-end text-[var(--text-tertiary)]">
                            تخفیف کلی{Number(document.overall_discount_pct) > 0 ? ` (${document.overall_discount_pct}٪)` : ''}
                          </td>
                          <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">-{formatNumber(document.overall_discount)}</td>
                        </tr>
                      </>
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-3 py-2 text-end text-[var(--text-tertiary)]">تخفیف</td>
                        <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">-{formatNumber(document.discount_amount)}</td>
                      </tr>
                    )}
                  </>
                )}
                {Number(document.tax_amount) > 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-2 text-end text-[var(--text-tertiary)]">مالیات</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(document.tax_amount)}</td>
                  </tr>
                )}
                <tr className="border-t border-[var(--border-primary)] font-bold">
                  <td colSpan={6} className="px-3 py-2 text-end">قابل پرداخت</td>
                  <td className="px-3 py-2 text-end tabular-nums text-lg">{formatNumber(document.total_amount)}</td>
                </tr>
                {Number(document.paid_amount) > 0 && (
                  <>
                    <tr>
                      <td colSpan={6} className="px-3 py-2 text-end text-[var(--text-tertiary)]">دریافت‌شده</td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">{formatNumber(document.paid_amount)}</td>
                    </tr>
                    <tr>
                      <td colSpan={6} className="px-3 py-2 text-end font-medium">مانده</td>
                      <td className={cn('px-3 py-2 text-end tabular-nums font-medium', balance > 0 ? 'text-[var(--warning)]' : 'text-[var(--text-tertiary)]')}>
                        {formatNumber(balance)}
                      </td>
                    </tr>
                  </>
                )}
              </tfoot>
            </table>
          </div>

          {document.document_type === 'invoice' && document.status === 'confirmed' && (
            <div className="mt-4">
              <StagePicker tenantId={tenantId} refType="sales_document" refId={document.id} compact />
            </div>
          )}

          <div className="mt-4">
            <LineAttachments
              tenantId={tenantId}
              documentId={document.id}
              lines={document.lines}
              productNames={Object.fromEntries(products.map((p) => [p.id, p.name]))}
              canEdit={document.status !== 'voided'}
            />
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
