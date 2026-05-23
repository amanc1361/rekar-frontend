'use client';

import { useEffect } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { SALES_DOC_TYPE_LABELS } from '@/features/sales/helpers';
import type { SalesDocument, Customer, Product } from '@/types/api';

type Props = {
  document: SalesDocument;
  customer: Customer | null;
  products: Product[];
  tenantName: string;
};

export function PrintInvoice({ document, customer, products, tenantName }: Props) {
  const productMap = new Map(products.map((p) => [p.id, p]));

  // Auto-trigger print on mount
  useEffect(() => {
    const timer = setTimeout(() => window.print(), 300);
    return () => clearTimeout(timer);
  }, []);

  const balance = Number(document.total_amount) - Number(document.paid_amount);

  return (
    <>
      {/* Print-only style */}
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          body { background: white; }
          .no-print { display: none !important; }
          .print-page { padding: 0 !important; max-width: none !important; }
        }
        @media screen {
          .print-page {
            background: white;
            color: #000;
            max-width: 800px;
            margin: 2rem auto;
            padding: 3rem;
            border: 1px solid #e5e7eb;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
          }
        }
        .print-page {
          font-family: Vazirmatn, system-ui, sans-serif;
        }
        .print-page * { color: #000 !important; border-color: #d4d4d8 !important; }
      `}</style>

      {/* Action bar - not printed */}
      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.close()}>
          بستن
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      <div className="print-page" dir="rtl">
        {/* Header */}
        <div className="flex items-start justify-between pb-6 border-b border-gray-300">
          <div>
            <h1 className="text-3xl font-bold">{tenantName}</h1>
            <p className="text-sm text-gray-600 mt-1">سامانه‌ی حسابداری ریکار</p>
          </div>
          <div className="text-end">
            <div className="text-2xl font-bold">{SALES_DOC_TYPE_LABELS[document.document_type]}</div>
            <div className="mt-2 text-sm">
              شماره: <span className="font-mono tabular-nums">{toFa(document.document_number)}</span>
            </div>
            <div className="text-sm tabular-nums" dir="ltr">
              تاریخ: {formatIsoJalali(document.document_date)}
            </div>
            {document.due_date && (
              <div className="text-sm tabular-nums" dir="ltr">
                مهلت پرداخت: {formatIsoJalali(document.due_date)}
              </div>
            )}
          </div>
        </div>

        {/* Customer info */}
        <div className="grid grid-cols-2 gap-4 my-6 pb-4 border-b border-gray-300">
          <div>
            <p className="text-xs text-gray-600 mb-2">صورتحساب برای</p>
            <p className="text-lg font-bold">{customer?.name ?? '—'}</p>
            {customer?.customer_type === 'company' ? (
              <>
                {customer.tax_id && <p className="text-sm tabular-nums" dir="ltr">شناسه ملی: {customer.tax_id}</p>}
                {customer.economic_code && <p className="text-sm tabular-nums" dir="ltr">کد اقتصادی: {customer.economic_code}</p>}
              </>
            ) : customer?.national_id && (
              <p className="text-sm tabular-nums" dir="ltr">کد ملی: {customer.national_id}</p>
            )}
            {customer?.phone && <p className="text-sm tabular-nums" dir="ltr">تلفن: {customer.phone}</p>}
          </div>
          <div className="text-end">
            <p className="text-xs text-gray-600 mb-2">آدرس</p>
            {customer?.address ? (
              <>
                <p className="text-sm">{customer.address}</p>
                {customer.city && <p className="text-sm">{customer.city}</p>}
                {customer.postal_code && <p className="text-sm tabular-nums" dir="ltr">کدپستی: {customer.postal_code}</p>}
              </>
            ) : <p className="text-sm text-gray-400">—</p>}
          </div>
        </div>

        {/* Reference + description */}
        {(document.reference || document.description) && (
          <div className="my-4 text-sm">
            {document.reference && <p><span className="text-gray-600">مرجع:</span> <span className="font-mono">{document.reference}</span></p>}
            {document.description && <p><span className="text-gray-600">شرح:</span> {document.description}</p>}
          </div>
        )}

        {/* Lines table */}
        <table className="w-full text-sm mt-4 border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-2 text-start border border-gray-300 w-10">#</th>
              <th className="p-2 text-start border border-gray-300">کالا / خدمت</th>
              <th className="p-2 text-end border border-gray-300 w-20">تعداد</th>
              <th className="p-2 text-end border border-gray-300 w-28">قیمت واحد</th>
              <th className="p-2 text-end border border-gray-300 w-24">تخفیف</th>
              <th className="p-2 text-end border border-gray-300 w-24">مالیات</th>
              <th className="p-2 text-end border border-gray-300 w-28">جمع</th>
            </tr>
          </thead>
          <tbody>
            {document.lines.map((l) => {
              const product = productMap.get(l.product_id);
              return (
                <tr key={l.id}>
                  <td className="p-2 border border-gray-300 tabular-nums text-center">{toFa(l.line_no)}</td>
                  <td className="p-2 border border-gray-300">
                    {product ? (
                      <>
                        <div>{product.name}</div>
                        <div className="text-xs text-gray-600 mt-0.5 tabular-nums" dir="ltr">{product.code} • {product.base_unit}</div>
                      </>
                    ) : l.product_id.slice(0, 8)}
                    {l.description && <div className="text-xs text-gray-600 mt-0.5">{l.description}</div>}
                  </td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums">{formatNumber(l.quantity)}</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums">{formatNumber(l.unit_price)}</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums">{Number(l.discount_amount) > 0 ? formatNumber(l.discount_amount) : '—'}</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums">{Number(l.tax_amount) > 0 ? formatNumber(l.tax_amount) : '—'}</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums font-medium">{formatNumber(l.line_total)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="border-0"></td>
              <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50">جمع قبل تخفیف</td>
              <td className="p-2 border border-gray-300 text-end tabular-nums">{formatNumber(document.subtotal)}</td>
            </tr>
{Number(document.discount_amount) > 0 && (
              Number(document.overall_discount) > 0 ? (
                <>
                  <tr>
                    <td colSpan={5} className="border-0"></td>
                    <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50">تخفیف ردیفی</td>
                    <td className="p-2 border border-gray-300 text-end tabular-nums">-{formatNumber(Number(document.discount_amount) - Number(document.overall_discount))}</td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="border-0"></td>
                    <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50">تخفیف کلی{Number(document.overall_discount_pct) > 0 ? ` (${document.overall_discount_pct}٪)` : ''}</td>
                    <td className="p-2 border border-gray-300 text-end tabular-nums">-{formatNumber(document.overall_discount)}</td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan={5} className="border-0"></td>
                  <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50">تخفیف</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums">-{formatNumber(document.discount_amount)}</td>
                </tr>
              )
            )}
            {Number(document.tax_amount) > 0 && (
              <tr>
                <td colSpan={5} className="border-0"></td>
                <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50">مالیات</td>
                <td className="p-2 border border-gray-300 text-end tabular-nums">{formatNumber(document.tax_amount)}</td>
              </tr>
            )}
            <tr>
              <td colSpan={5} className="border-0"></td>
              <td className="p-3 border-2 border-gray-700 text-end bg-gray-100 font-bold">قابل پرداخت</td>
              <td className="p-3 border-2 border-gray-700 text-end tabular-nums text-lg font-bold bg-gray-100">{formatNumber(document.total_amount)}</td>
            </tr>
            {Number(document.paid_amount) > 0 && (
              <>
                <tr>
                  <td colSpan={5} className="border-0"></td>
                  <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50">پرداخت‌شده</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums">{formatNumber(document.paid_amount)}</td>
                </tr>
                <tr>
                  <td colSpan={5} className="border-0"></td>
                  <td className="p-2 border border-gray-300 text-end text-xs bg-gray-50 font-medium">مانده</td>
                  <td className="p-2 border border-gray-300 text-end tabular-nums font-medium">{formatNumber(balance)}</td>
                </tr>
              </>
            )}
          </tfoot>
        </table>

        {/* Signature area */}
        <div className="mt-12 grid grid-cols-2 gap-12 text-sm">
          <div className="text-center">
            <p className="mb-12">امضاء فروشنده</p>
            <div className="border-t border-gray-400 pt-2 text-xs text-gray-600">مهر و امضاء</div>
          </div>
          <div className="text-center">
            <p className="mb-12">امضاء خریدار</p>
            <div className="border-t border-gray-400 pt-2 text-xs text-gray-600">مهر و امضاء</div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-gray-300 text-xs text-gray-600 text-center">
          این فاکتور توسط سامانه‌ی ریکار صادر شده است
        </div>
      </div>
    </>
  );
}
