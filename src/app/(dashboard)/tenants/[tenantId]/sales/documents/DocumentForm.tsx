'use client';

import { useState, useTransition, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFormDraft } from '@/lib/drafts/useFormDraft';
import { DraftRestoredBanner, DraftSavedIndicator } from '@/lib/drafts/DraftStatus';
import { SettlementPicker, type SettlementMethod, type SettlementLine } from '@/features/sales/components/SettlementPicker';
import type { LedgerAccount } from '@/types/api';
import { Save, AlertCircle, Tags, Ticket, CheckCircle2, XCircle, Award, Plus, Trash2, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import {
  createSalesDocAction, updateSalesDocAction, getCustomerBalanceAction, checkCreditLimitAction,
} from '@/features/sales/actions';
import { validateCouponAction } from '@/features/pricing/actions';
import { CustomerPicker } from '@/features/sales/components/CustomerPicker';
import { useQuickView } from '@/features/quickview/QuickViewProvider';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import { SalesLinesEditor, emptySalesLine, type EditableSalesLine } from '@/features/sales/components/SalesLinesEditor';
import { SALES_DOC_TYPE_LABELS } from '@/features/sales/helpers';
import { AgentPicker } from '@/features/agents/components/AgentPicker';
import type {
  SalesDocument, SalesDocType, Customer, Warehouse, FiscalYearAccounting, Product, SalesSettings,
  SalesAgent,
} from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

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

  // فیلدهایی که یک‌بار در تنظیمات مشخص می‌شوند نباید در هر فاکتور دوباره پرسیده
  // شوند. اگر پیش‌فرض معتبر دارند، زیر «تنظیمات بیشتر» جمع می‌شوند — بدون حذف قابلیت.
  // نوع سند از URL یا سند موجود مشخص است؟ آن‌وقت انتخابش تکرار است.
  const typeLocked = mode === 'edit' || !!initialType;
  const [showAdvanced, setShowAdvanced] = useState(false);
  // تخفیف کلی و عامل فروش: اکثر فاکتورها ندارند، پس بسته می‌مانند و
  // فقط اگر مقدار داشته باشند (حالت ویرایش) خودکار باز می‌شوند.
  const [showExtras, setShowExtras] = useState(false);
  const [showCoupon, setShowCoupon] = useState(false);
  // تسویه‌ی ترکیبی: چند روش پرداخت. خالی = حالت ساده‌ی تک‌روشی.
  const [settlementLines, setSettlementLines] = useState<SettlementLine[]>([]);
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  useEffect(() => {
    if (Number(document?.total_discount_amount || 0) > 0) {
      setShowExtras(true);
    }
    if (document?.coupon_id) setShowCoupon(true);
  }, [document]);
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
  const [creditCheck, setCreditCheck] = useState<{ exceeded: boolean; has_limit: boolean; credit_limit: string; available_credit: string } | null>(null);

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

  // نحوه‌ی تسویه (نقدی/کارت/حواله = دریافت خودکار هنگام تأیید)
  const [settlement, setSettlement] = useState<SettlementMethod>((document?.settlement_method as SettlementMethod) ?? 'cash');
  const [settlementAccount, setSettlementAccount] = useState<LedgerAccount | null>(null);
  const [reference, setReference] = useState(document?.reference ?? '');
  const [description, setDescription] = useState(document?.description ?? '');

  // Overall discount (document-level)
  const [overallDiscount, setOverallDiscount] = useState(document?.overall_discount ?? '0');
  const [overallDiscountPct, setOverallDiscountPct] = useState(document?.overall_discount_pct ?? '0');

  // ── Phase 1: Coupon state ───────────────────────────────────
  const [couponCode, setCouponCode] = useState((document as any)?.coupon_code ?? '');
  const [couponValidation, setCouponValidation] = useState<{
    valid: boolean;
    discount: string;
    error: string;
    name?: string;
  } | null>(null);
  const [couponPending, setCouponPending] = useState(false);

  // ── Phase 3: Agent + Split state ────────────────────────────
  const [primaryAgent, setPrimaryAgent] = useState<SalesAgent | null>(null);
  const [extraShares, setExtraShares] = useState<Array<{ agent: SalesAgent; share: string }>>([]);
  const [primaryShare, setPrimaryShare] = useState('100');

  // Default tax rate from settings
  const defaultTaxRate = settings?.default_tax_rate ?? '0';

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of existingProducts) m.set(p.id, p);
    return m;
  }, [existingProducts]);

  const [lines, setLines] = useState<EditableSalesLine[]>(() => {
    if (document && document.lines.length > 0) {
      return document.lines.map((l) => {
        const factor = Number(l.conversion_factor || '1') || 1;
        const hasUnit = l.unit_name && factor !== 1;
        const product = productMap.get(l.product_id) ?? null;
        const displayQty = hasUnit
          ? (l.unit_quantity && Number(l.unit_quantity) > 0 ? l.unit_quantity : String((Number(l.quantity) || 0) / factor))
          : l.quantity;
        const displayPrice = hasUnit ? String((Number(l.unit_price) || 0) * factor) : l.unit_price;
        return {
          uid: l.id,
          product,
          quantity: displayQty,
          unit_price: displayPrice,
          discount_pct: l.discount_pct,
          tax_rate: l.tax_rate,
          description: l.description,
          unitName: hasUnit ? l.unit_name : (product?.base_unit),
          conversionFactor: String(factor),
        };
      });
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
  const clientCreditLimit = customer ? Number(customer.credit_limit) : 0;
  // ترجیح با نتیجه‌ی سرور (دقیق‌تر، مانده را سمت سرور محاسبه می‌کند)؛ در نبودِ آن، محاسبه‌ی سمت کلاینت
  const creditLimit = creditCheck?.has_limit ? Number(creditCheck.credit_limit) : clientCreditLimit;
  const exceedsLimit = creditCheck != null
    ? creditCheck.exceeded
    : (clientCreditLimit > 0 && projectedBalance > clientCreditLimit);

  // ── Phase 1: Validate coupon when code changes ──────────────
  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponValidation(null);
      return;
    }
    if (!customer) {
      setCouponValidation({ valid: false, discount: '0', error: 'ابتدا مشتری را انتخاب کنید' });
      return;
    }
    if (currentTotal <= 0) {
      setCouponValidation({ valid: false, discount: '0', error: 'مبلغ فاکتور باید مثبت باشد' });
      return;
    }
    setCouponPending(true);
    const r = await validateCouponAction(tenantId, {
      code: couponCode.trim().toUpperCase(),
      customer_id: customer.id,
      invoice_amount: String(currentTotal),
    });
    setCouponPending(false);
    if (r.status === 'error') {
      setCouponValidation({ valid: false, discount: '0', error: r.message });
      return;
    }
    if (!r.data.valid) {
      setCouponValidation({
        valid: false,
        discount: '0',
        error: r.data.error_message || 'کوپن نامعتبر',
      });
      return;
    }
    setCouponValidation({
      valid: true,
      discount: r.data.calculated_discount,
      error: '',
      name: r.data.coupon?.name,
    });
  };

  const couponDiscount = couponValidation?.valid ? Number(couponValidation.discount) || 0 : 0;
  const finalTotal = Math.max(0, currentTotal - couponDiscount);

  // بررسی سقف اعتبار مشتری (فقط برای فاکتور) — هشدار غیرمسدودکننده
  useEffect(() => {
    if (!customer || docType !== 'invoice' || finalTotal <= 0) { setCreditCheck(null); return; }
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = await checkCreditLimitAction(tenantId, customer.id, String(finalTotal));
      if (!cancelled && r.status === 'success') setCreditCheck(r.data);
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [customer, docType, finalTotal, tenantId]);

  const quickView = useQuickView();

  // ── پیش‌نویس خودکار ─────────────────────────────────────────────
  // فقط برای سند جدید یا پیش‌نویس؛ سند تأییدشده دیگر ویرایش نمی‌شود.
  const draftEnabled = mode === 'create' || document?.status === 'draft';
  const draftValue = {
    docType, fyId, docDate, dueDate, customer, warehouseId,
    settlement, settlementAccount, settlementLines,
    reference, description, overallDiscount, overallDiscountPct,
    couponCode, primaryAgent, extraShares, primaryShare, lines,
  };
  const draft = useFormDraft({
    tenantId,
    kind: 'sales-document',
    docId: document?.id ?? null,
    baseVersion:
      (document as { updated_at?: string } | undefined)?.updated_at ?? document?.created_at ?? null,
    value: draftValue,
    enabled: draftEnabled,
    label: document
      ? `${SALES_DOC_TYPE_LABELS[docType]} ${document.document_number ?? ''}`.trim()
      : `${SALES_DOC_TYPE_LABELS[docType]} جدید`,
    href: document
      ? `/tenants/${tenantId}/sales/documents/${document.id}/edit`
      : `/tenants/${tenantId}/sales/documents/new?type=${docType}`,
    onRestore: (d) => {
      setDocType(d.docType); setFyId(d.fyId); setDocDate(d.docDate); setDueDate(d.dueDate);
      setCustomer(d.customer); setWarehouseId(d.warehouseId);
      setSettlement(d.settlement); setSettlementAccount(d.settlementAccount);
      setSettlementLines(d.settlementLines ?? []);
      setReference(d.reference); setDescription(d.description);
      setOverallDiscount(d.overallDiscount); setOverallDiscountPct(d.overallDiscountPct);
      setCouponCode(d.couponCode); setPrimaryAgent(d.primaryAgent);
      setExtraShares(d.extraShares ?? []); setPrimaryShare(d.primaryShare);
      if (Array.isArray(d.lines) && d.lines.length > 0) setLines(d.lines);
      // بخش‌های جمع‌شده که داده دارند باز شوند تا چیزی پنهان نماند
      if (d.reference || d.description || d.dueDate) setShowAdvanced(true);
      if (d.couponCode) setShowCoupon(true);
      if (Number(d.overallDiscount || 0) > 0 || Number(d.overallDiscountPct || 0) > 0 || d.primaryAgent) setShowExtras(true);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customer) { setError('انتخاب مشتری الزامی است'); return; }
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
      customer_id: customer.id,
      warehouse_id: needsWarehouse ? warehouseId : null,
      settlement_method: docType === 'invoice' ? settlement : 'credit',
      settlement_lines: docType === 'invoice' && settlementLines.length > 0
        ? settlementLines
            .filter((l) => Number(l.amount) > 0)
            .map((l) => ({
              method: l.method,
              amount: l.amount,
              cash_account_id: l.account?.id ?? null,
              reference: l.reference || undefined,
            }))
        : undefined,
      settlement_account_id: docType === 'invoice' && settlement !== 'credit' ? (settlementAccount?.id ?? null) : null,
      reference, description,
      overall_discount: overallDiscount || '0',
      overall_discount_pct: overallDiscountPct || '0',
      // Phase 1
      price_list_id: (customer as any).price_list_id ?? null,
      coupon_code: couponValidation?.valid ? couponCode.trim().toUpperCase() : undefined,
      // Phase 3
      sales_agent_id: primaryAgent?.id ?? null,
      commission_shares: buildSharesPayload(primaryAgent, primaryShare, extraShares),
      lines: validLines.map((l) => {
        const factor = Number(l.conversionFactor || '1') || 1;
        const qtyInBase = (Number(l.quantity) || 0) * factor;
        const pricePerBase = factor !== 1 ? (Number(l.unit_price || '0') / factor) : Number(l.unit_price || '0');
        return {
          product_id: l.product!.id,
          quantity: String(qtyInBase),
          unit_price: String(pricePerBase),
          discount_pct: l.discount_pct || '0',
          tax_rate: l.tax_rate || '0',
          description: l.description,
          unit_name: l.unitName && l.unitName !== l.product!.base_unit ? l.unitName : '',
          unit_quantity: l.quantity,
          conversion_factor: String(factor),
        };
      }),
    };

    startTransition(async () => {
      const result = mode === 'create'
        ? await createSalesDocAction(tenantId, input)
        : await updateSalesDocAction(tenantId, document!.id, input);

      if (result.status === 'success') {
        draft.clear();
        router.push(`/tenants/${tenantId}/sales/documents/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <DraftRestoredBanner draft={draft} />
      {error && <Alert variant="danger">{error}</Alert>}

      {/* ── سربرگ فشرده ──────────────────────────────────────────────
          همه‌ی فیلدهای سربرگ در یک نوار یک‌خطی جا می‌شوند تا بیش‌ترین
          ارتفاع صفحه به ردیف‌های کالا برسد. هرچه کم‌تر استفاده می‌شود
          (دوره مالی، مرجع، مهلت، شرح) زیر «بیشتر» جمع شده است. */}
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-12">
          {!typeLocked && (
            <MiniField label="نوع سند" required className="lg:col-span-2">
              <select
                id="d_type"
                value={docType}
                onChange={(e) => setDocType(e.target.value as SalesDocType)}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
              >
                {Object.entries(SALES_DOC_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </MiniField>
          )}

          <MiniField label="مشتری" required className={typeLocked ? 'lg:col-span-5' : 'lg:col-span-4'}>
            <div className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <CustomerPicker tenantId={tenantId} value={customer} onChange={setCustomer} />
              </div>
              {customer && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => quickView.openCustomer(customer.id)}
                  title="نگاه سریع: مانده، سقف اعتبار و آخرین فاکتورها"
                  aria-label="نگاه سریع به مشتری"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-primary)] text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--color-brand-600)]"
                >
                  <Eye size={15} />
                </button>
              )}
            </div>
          </MiniField>

          <MiniField label="تاریخ" required className="lg:col-span-2">
            <JalaliDateInput id="d_date" value={docDate} onChange={(isoDate) => setDocDate(isoDate)} required />
          </MiniField>

          {needsWarehouse && warehouses.length > 1 && (
            <MiniField label="انبار" required className="lg:col-span-2">
              <WarehousePicker warehouses={warehouses} value={warehouseId} onChange={setWarehouseId} placeholder="انتخاب انبار..." />
            </MiniField>
          )}

          {docType === 'invoice' && (
            <MiniField label="نحوه‌ی تسویه" required className="lg:col-span-3">
              <SettlementPicker
                compact
                tenantId={tenantId}
                value={settlement}
                onChange={setSettlement}
                account={settlementAccount}
                onAccountChange={setSettlementAccount}
                totalAmount={finalTotal}
                lines={settlementLines}
                onLinesChange={setSettlementLines}
                disabled={mode === 'edit' && document?.status !== 'draft'}
              />
            </MiniField>
          )}
        </div>

        {/* نوار لینک‌های کم‌کاربرد — بدون اشغال ارتفاع */}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {typeLocked && (
            <span className="text-[var(--text-tertiary)]">
              نوع سند: <span className="text-[var(--text-secondary)]">{SALES_DOC_TYPE_LABELS[docType]}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            دوره مالی، مرجع، مهلت پرداخت، شرح
          </button>
          <button
            type="button"
            onClick={() => setShowExtras((v) => !v)}
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {showExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            تخفیف کلی و عامل فروش
          </button>
          {!showCoupon && (
            <button
              type="button"
              onClick={() => setShowCoupon(true)}
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Ticket size={13} />
              کوپن تخفیف
            </button>
          )}
        </div>

        {showAdvanced && (
          <div className="mt-2 grid grid-cols-1 gap-2 rounded-md border border-dashed border-[var(--border-primary)] p-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <MiniField label="دوره مالی" required>
              <select
                id="d_fy"
                value={fyId}
                onChange={(e) => setFyId(e.target.value)}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
              >
                {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </MiniField>
            {needsWarehouse && warehouses.length <= 1 && (
              <MiniField label="انبار" required>
                <WarehousePicker warehouses={warehouses} value={warehouseId} onChange={setWarehouseId} placeholder="انتخاب انبار..." />
              </MiniField>
            )}
            <MiniField label="مرجع">
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="شماره سفارش..." />
            </MiniField>
            <MiniField label="مهلت پرداخت">
              <JalaliDateInput value={dueDate} onChange={(isoDate) => setDueDate(isoDate)} />
            </MiniField>
            <MiniField label="شرح">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </MiniField>
          </div>
        )}
      </div>

      <SalesLinesEditor tenantId={tenantId} lines={lines} onChange={setLines} defaultTaxRate={defaultTaxRate} />

      {showExtras && (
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
      )}

      {/* Price List indicator (Phase 1) */}
      {customer && (customer as any).price_list_id && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <Tags size={14} className="text-[var(--info,#1e40af)]" />
              <span className="text-[var(--text-secondary)]">
                این مشتری به یک لیست قیمت متصل است. قیمت‌ها بر اساس آن محاسبه می‌شوند.
              </span>
              <Badge variant="info" size="sm">فعال</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Agent + Split Commission Card (Phase 3) */}
      {showExtras && docType === 'invoice' && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Award size={14} className="text-[var(--primary)]" />
                agent فروش (اختیاری)
              </h2>
              <p className="text-xs text-[var(--text-tertiary)]">
                کمیسیون پس از تأیید فاکتور به‌صورت خودکار محاسبه می‌شود
              </p>
            </div>

            <FormField label="agent اصلی">
              <AgentPicker
                tenantId={tenantId}
                value={primaryAgent}
                onChange={(a) => {
                  setPrimaryAgent(a);
                  if (!a) {
                    setExtraShares([]);
                    setPrimaryShare('100');
                  }
                }}
                placeholder="انتخاب agent..."
              />
            </FormField>

            {primaryAgent && (
              <>
                {/* Split UI */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-[var(--text-secondary)] font-medium">
                      تقسیم کمیسیون (split)
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      iconStart={<Plus size={11} />}
                      onClick={() => {
                        setExtraShares((cur) => [...cur, { agent: null as any, share: '0' }]);
                      }}
                    >
                      agent دیگر
                    </Button>
                  </div>

                  {extraShares.length > 0 && (
                    <>
                      {/* primary share input */}
                      <div className="grid grid-cols-[1fr_120px_36px] gap-2 items-center">
                        <div className="text-xs px-3 py-2 rounded-md bg-[var(--bg-secondary)]/40">
                          {primaryAgent.full_name} <span className="text-[var(--text-tertiary)]">(اصلی)</span>
                        </div>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={primaryShare}
                          onChange={(e) => setPrimaryShare(e.target.value)}
                          placeholder="٪"
                          dir="ltr"
                          className="text-end tabular-nums"
                        />
                        <span className="text-xs text-[var(--text-tertiary)] text-center">٪</span>
                      </div>

                      {extraShares.map((entry, idx) => (
                        <div key={idx} className="grid grid-cols-[1fr_120px_36px] gap-2 items-center">
                          <div>
                            <AgentPicker
                              tenantId={tenantId}
                              value={entry.agent}
                              onChange={(a) => {
                                setExtraShares((cur) =>
                                  cur.map((x, i) => (i === idx ? { ...x, agent: a! } : x)),
                                );
                              }}
                              placeholder="انتخاب..."
                            />
                          </div>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            value={entry.share}
                            onChange={(e) => {
                              const v = e.target.value;
                              setExtraShares((cur) =>
                                cur.map((x, i) => (i === idx ? { ...x, share: v } : x)),
                              );
                            }}
                            placeholder="٪"
                            dir="ltr"
                            className="text-end tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => setExtraShares((cur) => cur.filter((_, i) => i !== idx))}
                            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--danger)]"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      ))}

                      {/* مجموع share */}
                      {(() => {
                        const total = (Number(primaryShare) || 0)
                          + extraShares.reduce((s, x) => s + (Number(x.share) || 0), 0);
                        const isValid = Math.abs(total - 100) < 0.01;
                        return (
                          <div className={`text-xs flex items-center justify-between p-2 rounded-md ${
                            isValid
                              ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                              : 'bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)]'
                          }`}>
                            <span>مجموع share باید 100 باشد</span>
                            <span className="font-bold tabular-nums">
                              {total.toFixed(2)}%
                            </span>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* کوپن تخفیف — اکثر فاکتورها ندارند، پس پشت لینک نوار بالا می‌ماند */}
      {showCoupon && (
      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Ticket size={16} className="text-[var(--success,#15803d)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">کوپن تخفیف (اختیاری)</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
            <Input
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value.toUpperCase());
                setCouponValidation(null);
              }}
              placeholder="کد کوپن را وارد کنید..."
              dir="ltr"
              className="font-mono tabular-nums"
            />
            <Button
              type="button"
              variant="ghost"
              onClick={handleValidateCoupon}
              loading={couponPending}
              disabled={!couponCode.trim()}
            >
              بررسی کوپن
            </Button>
          </div>

          {couponValidation && (
            <div className={`p-2.5 rounded-md text-xs flex items-start gap-2 ${
              couponValidation.valid
                ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                : 'bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)]'
            }`}>
              {couponValidation.valid ? (
                <>
                  <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">
                      کوپن معتبر{couponValidation.name ? ` — ${couponValidation.name}` : ''}
                    </p>
                    <p className="mt-0.5">
                      مبلغ تخفیف:{' '}
                      <span className="font-semibold tabular-nums">
                        {formatNumber(couponValidation.discount)} ریال
                      </span>
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <XCircle size={14} className="shrink-0 mt-0.5" />
                  <p>{couponValidation.error}</p>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Totals Summary (Phase 1) */}
      {customer && currentTotal > 0 && (
        <Card className="bg-[var(--bg-secondary)]/30">
          <CardContent className="p-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>جمع قبل از تخفیف کوپن:</span>
                <span className="tabular-nums">{formatNumber(currentTotal)} ریال</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[var(--success,#15803d)]">
                  <span>تخفیف کوپن:</span>
                  <span className="tabular-nums">− {formatNumber(couponDiscount)} ریال</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base pt-1.5 border-t border-[var(--border-primary)]">
                <span>مبلغ نهایی:</span>
                <span className="tabular-nums">{formatNumber(finalTotal)} ریال</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {customer && docType === 'invoice' && ((customerBalance && Number(customerBalance.balance) > 0) || exceedsLimit) && (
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
                  <span className="tabular-nums font-medium">{formatNumber(customerBalance?.balance ?? '0')}</span>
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

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
        <span className="me-auto"><DraftSavedIndicator draft={draft} /></span>
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>انصراف</Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره به‌صورت پیش‌نویس
        </Button>
      </div>
    </form>
  );
}

/**
 * MiniField — نسخه‌ی کم‌ارتفاع FormField برای نوار سربرگ فاکتور:
 * برچسب ریز بالای کنترل، بدون فاصله‌های اضافه.
 */
function MiniField({
  label, required, className, children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-[11px] font-medium text-[var(--text-tertiary)]">
        {label}
        {required && <span className="text-[var(--danger)] ms-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

// ── Phase 3 helper ──────────────────────────────────────────────
function buildSharesPayload(
  primary: SalesAgent | null,
  primaryShare: string,
  extras: Array<{ agent: SalesAgent; share: string }>,
): Array<{ agent_id: string; share_percent: string }> | undefined {
  if (!primary) return undefined;
  if (extras.length === 0) {
    // single agent → share=100 implicit، نیازی به ارسال نیست
    return undefined;
  }
  // multi: همه shares
  const result = [
    { agent_id: primary.id, share_percent: primaryShare || '0' },
    ...extras.map((e) => ({ agent_id: e.agent.id, share_percent: e.share || '0' })),
  ];
  return result;
}
