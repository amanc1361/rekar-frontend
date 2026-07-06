'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle, XCircle, Trash2, Edit, FileText, Printer,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent,
} from '@/components/ui';
import { cn, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  confirmDocumentAction, deleteDocumentAction, voidDocumentAction,
} from '@/features/inventory/actions';
import { DocStatusBadge } from '@/features/inventory/components/DocStatusBadge';
import {
  DOC_TYPE_LABELS, isIncomingDoc,
} from '@/features/inventory/helpers';
import type {
  InventoryDocument, Warehouse, FiscalYearAccounting, Product, Tenant,
} from '@/types/api';
import { InventoryDocPrintView } from './InventoryDocPrintView';

type Props = {
  tenantId: string;
  document: InventoryDocument;
  fiscalYears: FiscalYearAccounting[];
  warehouses: Warehouse[];
  products: Product[];
  tenant?: Tenant | null;
};

export function DocumentDetail({ tenantId, document, fiscalYears, warehouses, products, tenant = null }: Props) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [printDate, setPrintDate] = useState('');

  const fy = fiscalYears.find((f) => f.id === document.fiscal_year_id);
  const sourceWh = warehouses.find((w) => w.id === document.source_warehouse_id);
  const destWh = warehouses.find((w) => w.id === document.destination_warehouse_id);
  const incoming = isIncomingDoc(document.document_type);
  const isDraft = document.status === 'draft';
  const isConfirmed = document.status === 'confirmed';

  const totalCost = document.lines.reduce((sum, l) => sum + Number(l.total_cost), 0);
  const totalQty = document.lines.reduce((sum, l) => sum + Number(l.quantity), 0);

  const handleConfirm = async () => {
    if (!await confirmAction('این سند به‌صورت دائم ثبت می‌شود. موجودی انبار به‌روزرسانی خواهد شد. ادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await confirmDocumentAction(tenantId, document.id);
      if (result.status === 'success') router.refresh();
      else setError(result.message ?? 'خطا');
    });
  };

  const handleVoid = async () => {
    if (!await confirmAction('این سند لغو خواهد شد. ادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await voidDocumentAction(tenantId, document.id);
      if (result.status === 'success') router.refresh();
      else setError(result.message ?? 'خطا');
    });
  };

  const handleDelete = async () => {
    if (!await confirmAction('این سند پیش‌نویس حذف خواهد شد. مطمئن هستید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteDocumentAction(tenantId, document.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/inventory/documents`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handlePrint = () => {
    setPrintDate(new Date().toLocaleDateString('fa-IR'));
    // به‌جای چاپ مستقیم، رویداد می‌فرستیم تا PrintView بعد از آماده‌شدن
    // صفحه‌بندی اندازه‌گیری‌شده، خودش چاپ را اجرا کند.
    window.dispatchEvent(new Event('rekar:print-request'));
  };

  return (
    <>
      <style>{`
        @media print {
          .inv-doc-screen { display: none !important; }
        }
      `}</style>

      <div className="inv-doc-screen space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {DOC_TYPE_LABELS[document.document_type]} #{toFa(document.document_number)}
          </h1>
          <DocStatusBadge status={document.status} />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" iconStart={<Printer size={14} />} onClick={handlePrint}>
            چاپ
          </Button>
          {isDraft && (
            <>
              <Link href={`/tenants/${tenantId}/inventory/documents/${document.id}/edit`}>
                <Button variant="outline" iconStart={<Edit size={14} />}>
                  ویرایش
                </Button>
              </Link>
              <Button variant="primary" iconStart={<CheckCircle size={14} />} onClick={handleConfirm} loading={pending}>
                تأیید دائم
              </Button>
              <Button variant="ghost" iconStart={<Trash2 size={14} />} onClick={handleDelete} disabled={pending}>
                حذف
              </Button>
            </>
          )}
          {isConfirmed && (
            <Button variant="ghost" iconStart={<XCircle size={14} />} onClick={handleVoid} disabled={pending}>
              ابطال
            </Button>
          )}
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {isConfirmed && document.journal_entry_id && (
        <Alert variant="info">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
            <p>
              این سند به‌صورت دائم ثبت شده و سند حسابداری متناظر <strong>به‌صورت خودکار</strong> ساخته شده است.
            </p>
            <Link
              href={`/tenants/${tenantId}/accounting/journal/${document.journal_entry_id}`}
              className="font-medium text-[var(--text-primary)] hover:underline shrink-0"
            >
              مشاهده سند حسابداری ←
            </Link>
          </div>
        </Alert>
      )}

      {document.status === 'voided' && document.reversal_journal_entry_id && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
            <p>
              این سند لغو شده و سند حسابداری معکوس به‌صورت خودکار ثبت شده است.
            </p>
            <Link
              href={`/tenants/${tenantId}/accounting/journal/${document.reversal_journal_entry_id}`}
              className="font-medium text-[var(--text-primary)] hover:underline shrink-0"
            >
              مشاهده سند معکوس ←
            </Link>
          </div>
        </Alert>
      )}

      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">تاریخ</p>
              <p className="mt-1 text-[var(--text-primary)] tabular-nums" dir="ltr">{formatIsoJalali(document.document_date)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">دوره مالی</p>
              <p className="mt-1 text-[var(--text-primary)]">{fy?.name ?? '—'}</p>
            </div>
            {sourceWh && (
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">انبار مبدأ</p>
                <p className="mt-1 text-[var(--text-primary)]">{sourceWh.name}</p>
              </div>
            )}
            {destWh && (
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">انبار مقصد</p>
                <p className="mt-1 text-[var(--text-primary)]">{destWh.name}</p>
              </div>
            )}
            {document.reference && (
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">مرجع</p>
                <p className="mt-1 text-[var(--text-primary)] truncate">{document.reference}</p>
              </div>
            )}
          </div>
          {document.description && (
            <div className="mt-4 pt-4 border-t border-[var(--border-primary)]">
              <p className="text-xs text-[var(--text-tertiary)] mb-1">شرح</p>
              <p className="text-sm text-[var(--text-primary)]">{document.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">ردیف‌ها</h2>
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-12">#</th>
                <th className="px-3 py-2 text-start">کالا</th>
                <th className="px-3 py-2 text-end w-32">مقدار</th>
                <th className="px-3 py-2 text-end w-32">قیمت واحد</th>
                <th className="px-3 py-2 text-end w-36">مبلغ کل</th>
                <th className="px-3 py-2 text-start">شرح</th>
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
                      <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{l.product_id.slice(0, 8)}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-end tabular-nums">{formatNumber(l.quantity)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{Number(l.unit_cost) > 0 ? formatNumber(l.unit_cost) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums font-medium">{Number(l.total_cost) > 0 ? formatNumber(l.total_cost) : '—'}</td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{l.description || '—'}</td>
                </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-[var(--bg-secondary)] font-medium">
              <tr>
                <td colSpan={2} className="px-3 py-2 text-end text-xs">جمع</td>
                <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totalQty)}</td>
                <td className="px-3 py-2"></td>
                <td className="px-3 py-2 text-end tabular-nums">{totalCost > 0 ? formatNumber(totalCost) : '—'}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      </div>

      <InventoryDocPrintView
        document={document}
        warehouses={warehouses}
        products={products}
        tenant={tenant}
        printDate={printDate}
      />
    </>
  );
}
