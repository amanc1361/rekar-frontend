'use client';

import { useState, useTransition, useMemo } from 'react';
import { useFormDraft } from '@/lib/drafts/useFormDraft';
import { DraftRestoredBanner, DraftSavedIndicator } from '@/lib/drafts/DraftStatus';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  createPurchaseDocAction, updatePurchaseDocAction,
} from '@/features/purchases/actions';
import { SupplierPicker } from '@/features/purchases/components/SupplierPicker';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import { PurchaseLinesEditor, emptyPurchaseLine, type EditablePurchaseLine } from '@/features/purchases/components/PurchaseLinesEditor';
import { getPurchaseDocTypeLabel } from '@/features/purchases/helpers';
import type {
  PurchaseDocument, PurchaseDocType, Supplier, Warehouse, FiscalYearAccounting, Product, PurchasesSettings,
} from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

const PURCHASE_DOC_TYPES: PurchaseDocType[] = ['order', 'invoice', 'return'];

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  document?: PurchaseDocument;
  initialType?: PurchaseDocType;
  fiscalYears: FiscalYearAccounting[];
  warehouses: Warehouse[];
  existingSupplier?: Supplier | null;
  existingProducts?: Product[];
  settings: PurchasesSettings | null;
};

export function PurchaseDocumentForm({
  tenantId, mode, document, initialType, fiscalYears, warehouses,
  existingSupplier, existingProducts = [], settings,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const defaultWh = warehouses.find((w) => w.is_default);

  const [fyId, setFyId] = useState(document?.fiscal_year_id ?? activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [docType, setDocType] = useState<PurchaseDocType>(document?.document_type ?? initialType ?? 'invoice');

  const today = new Date().toISOString().slice(0, 10);
  const smartDate = useMemo(() => {
    if (document) return document.document_date;
    if (activeFY && today >= activeFY.start_date && today <= activeFY.end_date) return today;
    return activeFY?.start_date ?? today;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [docDate, setDocDate] = useState(smartDate);
  const [dueDate, setDueDate] = useState(document?.due_date ?? '');

  const [supplier, setSupplier] = useState<Supplier | null>(existingSupplier ?? null);

  const [warehouseId, setWarehouseId] = useState<string>(
    document?.warehouse_id ??
    (settings?.default_warehouse_id ?? defaultWh?.id ?? '')
  );
  const [reference, setReference] = useState(document?.reference ?? '');
  const [description, setDescription] = useState(document?.description ?? '');
  const [overallDiscount, setOverallDiscount] = useState(document?.overall_discount ?? '0');
  const [overallDiscountPct, setOverallDiscountPct] = useState(document?.overall_discount_pct ?? '0');

  const defaultTaxRate = settings?.default_tax_rate ?? '0';

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of existingProducts) m.set(p.id, p);
    return m;
  }, [existingProducts]);

  const [lines, setLines] = useState<EditablePurchaseLine[]>(() => {
    if (document && document.lines.length > 0) {
      return document.lines.map((l) => ({
        uid: l.id,
        product: productMap.get(l.product_id) ?? null,
        quantity: l.quantity,
        unit_price: l.unit_price,
        discount_pct: l.discount_pct,
        tax_rate: l.tax_rate,
        description: l.description,
      }));
    }
    return [emptyPurchaseLine(defaultTaxRate), emptyPurchaseLine(defaultTaxRate)];
  });

  const needsWarehouse = docType === 'invoice' || docType === 'return';

  // ── پیش‌نویس خودکار ─────────────────────────────────────────────
  const draft = useFormDraft({
    tenantId,
    kind: 'purchase-document',
    docId: document?.id ?? null,
    baseVersion:
      (document as { updated_at?: string } | undefined)?.updated_at ?? document?.created_at ?? null,
    value: {
      docType, fyId, docDate, dueDate, supplier, warehouseId,
      reference, description, overallDiscount, overallDiscountPct, lines,
    },
    enabled: mode === 'create' || document?.status === 'draft',
    label: document ? `فاکتور خرید ${document.document_number}` : 'فاکتور خرید جدید',
    href: document
      ? `/tenants/${tenantId}/purchases/documents/${document.id}/edit`
      : `/tenants/${tenantId}/purchases/documents/new?type=${docType}`,
    onRestore: (d) => {
      setDocType(d.docType); setFyId(d.fyId); setDocDate(d.docDate); setDueDate(d.dueDate);
      setSupplier(d.supplier); setWarehouseId(d.warehouseId);
      setReference(d.reference); setDescription(d.description);
      setOverallDiscount(d.overallDiscount); setOverallDiscountPct(d.overallDiscountPct);
      if (Array.isArray(d.lines) && d.lines.length > 0) setLines(d.lines);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supplier) { setError('انتخاب تامین‌کننده الزامی است'); return; }
    if (!fyId) { setError('دوره مالی الزامی است'); return; }
    if (!docDate) { setError('تاریخ سند الزامی است'); return; }
    if (needsWarehouse && !warehouseId) {
      setError('برای فاکتور و برگشت، انتخاب انبار الزامی است');
      return;
    }

    const validLines = lines.filter((l) => l.product && l.quantity && Number(l.quantity) > 0 && l.unit_price && Number(l.unit_price) >= 0);
    if (validLines.length === 0) {
      setError('حداقل یک ردیف معتبر لازم است (کالا، مقدار، قیمت)');
      return;
    }

    const input = {
      fiscal_year_id: fyId,
      document_type: docType,
      document_date: docDate,
      due_date: dueDate || undefined,
      supplier_id: supplier.id,
      warehouse_id: needsWarehouse ? warehouseId : undefined,
      reference, description,
      overall_discount: overallDiscount || '0',
      overall_discount_pct: overallDiscountPct || '0',
      lines: validLines.map((l) => ({
        product_id: l.product!.id,
        quantity: l.quantity,
        unit_price: l.unit_price,
        discount_pct: l.discount_pct || '0',
        tax_rate: l.tax_rate || '0',
        description: l.description,
      })),
    };

    startTransition(async () => {
      const result = mode === 'create'
        ? await createPurchaseDocAction(tenantId, input)
        : await updatePurchaseDocAction(tenantId, document!.id, input);

      if (result.status === 'success') {
        draft.clear();
        router.push(`/tenants/${tenantId}/purchases/documents/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <DraftRestoredBanner draft={draft} />
      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="نوع سند" required htmlFor="d_type">
              <select id="d_type" value={docType} onChange={(e) => setDocType(e.target.value as PurchaseDocType)}
                disabled={mode === 'edit'}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)] disabled:opacity-50')}
              >
                {PURCHASE_DOC_TYPES.map((t) => <option key={t} value={t}>{getPurchaseDocTypeLabel(t)}</option>)}
              </select>
            </FormField>
            <FormField label="دوره مالی" required htmlFor="d_fy">
              <select id="d_fy" value={fyId} onChange={(e) => setFyId(e.target.value)}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
              >
                {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </FormField>
            <FormField label="تاریخ سند" required htmlFor="d_date">
              <JalaliDateInput id="d_date" value={docDate} onChange={(isoDate) => setDocDate(isoDate)} required />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تامین‌کننده" required>
              <SupplierPicker tenantId={tenantId} value={supplier} onChange={setSupplier} />
            </FormField>
            {needsWarehouse && (
              <FormField label="انبار" required>
                <WarehousePicker warehouses={warehouses} value={warehouseId} onChange={setWarehouseId} placeholder="انتخاب انبار..." />
              </FormField>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="مرجع">
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="شماره فاکتور تامین‌کننده..." />
            </FormField>
            <FormField label="مهلت پرداخت">
              <JalaliDateInput value={dueDate} onChange={(isoDate) => setDueDate(isoDate)} />
            </FormField>
            <FormField label="شرح">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">ردیف‌های سند</h2>
        <PurchaseLinesEditor tenantId={tenantId} lines={lines} onChange={setLines} defaultTaxRate={defaultTaxRate} />
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">تخفیف کلی سند (اختیاری)</h2>
            <p className="text-xs text-[var(--text-tertiary)]">
              این تخفیف به‌صورت متناسب بین ردیف‌ها توزیع می‌شود
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="درصد تخفیف کلی">
              <Input
                type="number" min="0" max="100" step="0.01"
                value={overallDiscountPct} dir="ltr"
                onChange={(e) => {
                  setOverallDiscountPct(e.target.value);
                  if (e.target.value && Number(e.target.value) > 0) setOverallDiscount('0');
                }}
                placeholder="0"
              />
            </FormField>
            <FormField label="مبلغ تخفیف کلی">
              <Input
                type="number" min="0" step="1"
                value={overallDiscount} dir="ltr"
                onChange={(e) => {
                  setOverallDiscount(e.target.value);
                  if (e.target.value && Number(e.target.value) > 0) setOverallDiscountPct('0');
                }}
                placeholder="0"
                disabled={Number(overallDiscountPct) > 0}
              />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <span className="me-auto"><DraftSavedIndicator draft={draft} /></span>
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>انصراف</Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره به‌صورت پیش‌نویس
        </Button>
      </div>
    </form>
  );
}
