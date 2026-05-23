'use client';

import { useState, useTransition, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, AlertCircle } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import {
  createSalesDocAction, updateSalesDocAction, getCustomerBalanceAction,
} from '@/features/sales/actions';
import { CustomerPicker } from '@/features/sales/components/CustomerPicker';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import { SalesLinesEditor, emptySalesLine, type EditableSalesLine } from '@/features/sales/components/SalesLinesEditor';
import { SALES_DOC_TYPE_LABELS } from '@/features/sales/helpers';
import type {
  SalesDocument, SalesDocType, Customer, Warehouse, FiscalYearAccounting, Product, SalesSettings,
} from '@/types/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  document?: SalesDocument;
  initialType?: SalesDocType;
  fiscalYears: FiscalYearAccounting[];
  warehouses: Warehouse[];
  existingCustomer?: Customer | null;
  existingProducts?: Product[];
  settings: SalesSettings | null;
};

export function DocumentForm({
  tenantId, mode, document, initialType, fiscalYears, warehouses,
  existingCustomer, existingProducts = [], settings,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const defaultWh = warehouses.find((w) => w.is_default);

  const [fyId, setFyId] = useState(document?.fiscal_year_id ?? activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [docType, setDocType] = useState<SalesDocType>(document?.document_type ?? initialType ?? 'invoice');

  const today = new Date().toISOString().slice(0, 10);
  const smartDate = useMemo(() => {
    if (document) return document.document_date;
    if (activeFY && today >= activeFY.start_date && today <= activeFY.end_date) return today;
    return activeFY?.start_date ?? today;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [docDate, setDocDate] = useState(smartDate);
  const [dueDate, setDueDate] = useState(document?.due_date ?? '');

  const [customer, setCustomer] = useState<Customer | null>(existingCustomer ?? null);
  const [customerBalance, setCustomerBalance] = useState<{ balance: string } | null>(null);

  // Load balance when customer changes
  useEffect(() => {
    if (!customer) { setCustomerBalance(null); return; }
    let cancelled = false;
    (async () => {
      const r = await getCustomerBalanceAction(tenantId, customer.id);
      if (!cancelled && r.status === 'success') setCustomerBalance(r.data);
    })();
    return () => { cancelled = true; };
  }, [customer, tenantId]);

  // Auto-pick default warehouse if invoice/return and no document
  const [warehouseId, setWarehouseId] = useState<string>(
    document?.warehouse_id ??
    (settings?.default_warehouse_id ?? defaultWh?.id ?? '')
  );
  const [reference, setReference] = useState(document?.reference ?? '');
  const [description, setDescription] = useState(document?.description ?? '');

  // Overall discount (document-level)
  const [overallDiscount, setOverallDiscount] = useState(document?.overall_discount ?? '0');
  const [overallDiscountPct, setOverallDiscountPct] = useState(document?.overall_discount_pct ?? '0');

  // Default tax rate from settings
  const defaultTaxRate = settings?.default_tax_rate ?? '0';

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of existingProducts) m.set(p.id, p);
    return m;
  }, [existingProducts]);

  const [lines, setLines] = useState<EditableSalesLine[]>(() => {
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
    return [emptySalesLine(defaultTaxRate), emptySalesLine(defaultTaxRate)];
  });

  const needsWarehouse = docType === 'invoice' || docType === 'return';

  // Calculate current invoice total for credit limit warning (with overall discount)
  const currentTotal = useMemo(() => {
    // Step 1: subtotal and line-level totals
    let lineAfterDiscTotal = 0;
    const lineCalcs = lines.map((l) => {
      const qty = Number(l.quantity) || 0;
      const price = Number(l.unit_price) || 0;
      const discountPct = Number(l.discount_pct) || 0;
      const subtotal = qty * price;
      const lineDisc = subtotal * (discountPct / 100);
      const afterDisc = subtotal - lineDisc;
      lineAfterDiscTotal += afterDisc;
      return { afterDisc, taxRate: Number(l.tax_rate) || 0 };
    });
    // Step 2: compute overall discount
    let overall = Number(overallDiscount) || 0;
    if (Number(overallDiscountPct) > 0) {
      overall = lineAfterDiscTotal * Number(overallDiscountPct) / 100;
    }
    if (overall > lineAfterDiscTotal) overall = lineAfterDiscTotal;
    // Step 3: distribute and compute total
    return lineCalcs.reduce((sum, c) => {
      const share = lineAfterDiscTotal > 0 ? (c.afterDisc / lineAfterDiscTotal) * overall : 0;
      const finalAfterDisc = c.afterDisc - share;
      const tax = finalAfterDisc * c.taxRate / 100;
      return sum + finalAfterDisc + tax;
    }, 0);
  }, [lines, overallDiscount, overallDiscountPct]);

  const projectedBalance = customerBalance ? Number(customerBalance.balance) + currentTotal : 0;
  const creditLimit = customer ? Number(customer.credit_limit) : 0;
  const exceedsLimit = creditLimit > 0 && projectedBalance > creditLimit;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customer) { setError('انتخاب مشتری الزامی است'); return; }
    if (!fyId) { setError('سال مالی الزامی است'); return; }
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
      customer_id: customer.id,
      warehouse_id: needsWarehouse ? warehouseId : null,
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
        ? await createSalesDocAction(tenantId, input)
        : await updateSalesDocAction(tenantId, document!.id, input);

      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/documents/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="نوع سند" required htmlFor="d_type">
              <select id="d_type" value={docType} onChange={(e) => setDocType(e.target.value as SalesDocType)}
                disabled={mode === 'edit'}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)] disabled:opacity-50')}
              >
                {Object.entries(SALES_DOC_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </FormField>
            <FormField label="سال مالی" required htmlFor="d_fy">
              <select id="d_fy" value={fyId} onChange={(e) => setFyId(e.target.value)}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
              >
                {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </FormField>
            <FormField label="تاریخ سند" required htmlFor="d_date">
              <Input id="d_date" type="date" dir="ltr" value={docDate} onChange={(e) => setDocDate(e.target.value)} required />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="مشتری" required>
              <CustomerPicker tenantId={tenantId} value={customer} onChange={setCustomer} />
            </FormField>
            {needsWarehouse && (
              <FormField label="انبار" required>
                <WarehousePicker warehouses={warehouses} value={warehouseId} onChange={setWarehouseId} placeholder="انتخاب انبار..." />
              </FormField>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="مرجع">
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="شماره سفارش، مرجع خارجی..." />
            </FormField>
            <FormField label="مهلت پرداخت">
              <Input type="date" dir="ltr" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </FormField>
            <FormField label="شرح">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">ردیف‌های سند</h2>
        <SalesLinesEditor tenantId={tenantId} lines={lines} onChange={setLines} defaultTaxRate={defaultTaxRate} />
      </div>

      {/* Overall discount section */}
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
              <MoneyInput
                value={overallDiscountPct}
                onChange={(value) => {
                  setOverallDiscountPct(value);
                  if (value && Number(value) > 0) setOverallDiscount('0');
                }}
                placeholder="0"
              />
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">درصدی از جمع پس از تخفیف ردیفی</p>
            </FormField>
            <FormField label="مبلغ تخفیف کلی">
              <MoneyInput
                value={overallDiscount}
                onChange={(value) => {
                  setOverallDiscount(value);
                  if (value && Number(value) > 0) setOverallDiscountPct('0');
                }}
                placeholder="0"
                disabled={Number(overallDiscountPct) > 0}
              />
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">یا مبلغ ثابت — یکی از این دو فیلد استفاده می‌شود</p>
            </FormField>
          </div>
        </CardContent>
      </Card>

      {customer && customerBalance && Number(customerBalance.balance) > 0 && docType === 'invoice' && (
        <div className={`p-3 rounded-md border ${exceedsLimit ? 'border-[var(--danger)] bg-[var(--danger-bg,#fee)]' : 'border-[var(--border-primary)] bg-[var(--bg-secondary)]'}`}>
          <div className="flex items-start gap-2 text-sm">
            <AlertCircle size={14} className={`mt-0.5 shrink-0 ${exceedsLimit ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]'}`} />
            <div className="flex-1">
              <p className="font-medium text-[var(--text-primary)]">
                وضعیت اعتبار مشتری
              </p>
              <div className="mt-1 grid grid-cols-3 gap-3 text-xs text-[var(--text-secondary)]">
                <div>
                  <span className="text-[var(--text-tertiary)]">مانده فعلی: </span>
                  <span className="tabular-nums font-medium">{formatNumber(customerBalance.balance)}</span>
                </div>
                <div>
                  <span className="text-[var(--text-tertiary)]">این فاکتور: </span>
                  <span className="tabular-nums font-medium">{formatNumber(currentTotal)}</span>
                </div>
                <div>
                  <span className="text-[var(--text-tertiary)]">سقف اعتبار: </span>
                  <span className="tabular-nums font-medium">{creditLimit > 0 ? formatNumber(creditLimit) : 'بدون سقف'}</span>
                </div>
              </div>
              {exceedsLimit && (
                <p className="mt-2 text-xs text-[var(--danger)]">
                  این فاکتور، مانده‌ی مشتری را از سقف اعتبار رد می‌کند. به مقدار{' '}
                  <strong className="tabular-nums">{formatNumber(projectedBalance - creditLimit)}</strong>
                  {' '}بیش‌تر است.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>انصراف</Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره به‌صورت پیش‌نویس
        </Button>
      </div>
    </form>
  );
}
