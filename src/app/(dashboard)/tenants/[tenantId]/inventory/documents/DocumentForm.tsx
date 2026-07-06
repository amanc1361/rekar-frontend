'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  createDocumentAction, updateDocumentAction,
} from '@/features/inventory/actions';
import {
  DocumentLinesEditor, emptyLine, type EditableLine,
} from '@/features/inventory/components/DocumentLinesEditor';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import {
  DOC_TYPES_WITH_COUNTERPARTY_ACCOUNT, DOC_TYPE_LABELS, getWarehouseFields, isIncomingDoc,
} from '@/features/inventory/helpers';
import type {
  InventoryDocument, InvDocType, Warehouse, FiscalYearAccounting,
  LedgerAccount, InventorySettings, Product,
} from '@/types/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  document?: InventoryDocument;
  initialType?: InvDocType;
  fiscalYears: FiscalYearAccounting[];
  warehouses: Warehouse[];
  accounts?: LedgerAccount[];
  settings?: InventorySettings | null;
  existingProducts?: Product[]; // for edit mode - resolve line.product_id → Product
};

export function DocumentForm({ tenantId, mode, document, initialType, fiscalYears, warehouses, accounts = [], settings = null, existingProducts = [] }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const defaultWh = warehouses.find((w) => w.is_default);

  const [fyId, setFyId] = useState(document?.fiscal_year_id ?? activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [docType, setDocType] = useState<InvDocType>(document?.document_type ?? initialType ?? 'receipt');

  // Smart default date
  const today = new Date().toISOString().slice(0, 10);
  const smartDate = useMemo(() => {
    if (document) return document.document_date;
    if (activeFY && today >= activeFY.start_date && today <= activeFY.end_date) return today;
    return activeFY?.start_date ?? today;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [docDate, setDocDate] = useState(smartDate);

  const [sourceWhId, setSourceWhId] = useState(document?.source_warehouse_id ?? '');
  const [destWhId, setDestWhId] = useState(
    document?.destination_warehouse_id ?? (isIncomingDoc(initialType ?? 'receipt') ? defaultWh?.id ?? '' : '')
  );
  const [reference, setReference] = useState(document?.reference ?? '');
  const [counterpartyAccountId, setCounterpartyAccountId] = useState(document?.counterparty_account_id ?? '');
  const [description, setDescription] = useState(document?.description ?? '');

  // Initial lines - resolve products from existingProducts list
  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of existingProducts) m.set(p.id, p);
    return m;
  }, [existingProducts]);

  const [lines, setLines] = useState<EditableLine[]>(() => {
    if (document && document.lines.length > 0) {
      return document.lines.map((l) => ({
        uid: l.id,
        product: productMap.get(l.product_id) ?? null,
        quantity: l.quantity,
        unit_cost: l.unit_cost,
        description: l.description,
      }));
    }
    return [emptyLine(), emptyLine()];
  });

  const { needsSource, needsDestination } = getWarehouseFields(docType);
  const incoming = isIncomingDoc(docType);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!fyId) { setError('دوره مالی الزامی است'); return; }
    if (!docDate) { setError('تاریخ سند الزامی است'); return; }
    if (needsSource && !sourceWhId) { setError('انبار مبدأ الزامی است'); return; }
    if (needsDestination && !destWhId) { setError('انبار مقصد الزامی است'); return; }
    if (docType === 'transfer' && sourceWhId === destWhId) {
      setError('انبار مبدأ و مقصد نمی‌توانند یکی باشند');
      return;
    }

    const validLines = lines.filter((l) => l.product && l.quantity && Number(l.quantity) > 0);
    if (validLines.length === 0) {
      setError('حداقل یک ردیف معتبر لازم است');
      return;
    }

    // Validate counterparty account if required
    if (settings?.require_counterparty && DOC_TYPES_WITH_COUNTERPARTY_ACCOUNT.includes(docType) && !counterpartyAccountId) {
      setError('انتخاب حساب طرف معامله الزامی است (طبق تنظیمات انبار)');
      return;
    }

    const input = {
      fiscal_year_id: fyId,
      document_type: docType,
      document_date: docDate,
      source_warehouse_id: sourceWhId || null,
      destination_warehouse_id: destWhId || null,
      reference, description,
      counterparty_account_id: counterpartyAccountId || null,
      lines: validLines.map((l) => {
        const factor = Number(l.conversionFactor || '1') || 1;
        const qtyInBase = (Number(l.quantity) || 0) * factor;
        // اگر قیمت per واحد انتخابی وارد شده، به per واحد پایه تبدیل می‌شود
        const costPerBase = incoming && factor !== 1
          ? (Number(l.unit_cost || '0') / factor)
          : Number(l.unit_cost || '0');
        return {
          product_id: l.product!.id,
          quantity: String(qtyInBase),
          unit_cost: incoming ? String(costPerBase) : '0',
          description: l.description,
        };
      }),
    };

    startTransition(async () => {
      const result = mode === 'create'
        ? await createDocumentAction(tenantId, input)
        : await updateDocumentAction(tenantId, document!.id, input);

      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/inventory/documents/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا در ذخیره');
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
              <select
                id="d_type" value={docType} onChange={(e) => setDocType(e.target.value as InvDocType)}
                disabled={mode === 'edit'}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)] disabled:opacity-50')}
              >
                {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </FormField>

            <FormField label="دوره مالی" required htmlFor="d_fy">
              <select
                id="d_fy" value={fyId} onChange={(e) => setFyId(e.target.value)}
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
            {needsSource && (
              <FormField label="انبار مبدأ" required htmlFor="d_src">
                <WarehousePicker
                  warehouses={warehouses}
                  value={sourceWhId}
                  onChange={setSourceWhId}
                  placeholder="انبار مبدأ..."
                />
              </FormField>
            )}
            {needsDestination && (
              <FormField label="انبار مقصد" required htmlFor="d_dest">
                <WarehousePicker
                  warehouses={warehouses}
                  value={destWhId}
                  onChange={setDestWhId}
                  placeholder="انبار مقصد..."
                />
              </FormField>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="مرجع" htmlFor="d_ref">
              <Input id="d_ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="شماره فاکتور، رسید..." />
            </FormField>
            <FormField label="شرح سند" htmlFor="d_desc">
              <Input id="d_desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </div>

          {DOC_TYPES_WITH_COUNTERPARTY_ACCOUNT.includes(docType) && accounts.length > 0 && (
            <CounterpartyAccountField
              docType={docType}
              accounts={accounts}
              settings={settings}
              value={counterpartyAccountId}
              onChange={setCounterpartyAccountId}
              required={settings?.require_counterparty ?? false}
            />
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">ردیف‌های سند</h2>
        <DocumentLinesEditor
          tenantId={tenantId}
          lines={lines}
          onChange={setLines}
          showUnitCost={incoming}
          unitCostLabel={incoming ? 'قیمت واحد' : ''}
        />
        {!incoming && (
          <p className="mt-2 text-xs text-[var(--text-tertiary)]">
            توجه: در سندهای خروج، قیمت تمام‌شده هنگام تأیید سند بر اساس روش قیمت‌گذاری کالا (FIFO یا میانگین) محاسبه می‌شود.
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره به‌صورت پیش‌نویس
        </Button>
      </div>
    </form>
  );
}

// ── CounterpartyAccountField ──────────────────────────────────────

function CounterpartyAccountField({
  docType, accounts, settings, value, onChange, required,
}: {
  docType: InvDocType;
  accounts: LedgerAccount[];
  settings: InventorySettings | null;
  value: string;
  onChange: (v: string) => void;
  required: boolean;
}) {
  const label = getCounterpartyLabel(docType);
  const hint = getCounterpartyHint(docType, settings);
  const fallbackId = getDefaultCounterpartyId(docType, settings);
  const fallbackAccount = fallbackId ? accounts.find((a) => a.id === fallbackId) : null;

  return (
    <FormField label={label} required={required} htmlFor="d_counterparty">
      <select
        id="d_counterparty"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none"
      >
        <option value="">
          {fallbackAccount
            ? `استفاده از پیش‌فرض: ${fallbackAccount.code} — ${fallbackAccount.name}`
            : '— انتخاب کنید —'}
        </option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
        ))}
      </select>
      <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>
    </FormField>
  );
}

function getCounterpartyLabel(t: InvDocType): string {
  switch (t) {
    case 'receipt': return 'حساب طرف معامله (تأمین‌کننده / صندوق)';
    case 'issue': return 'حساب طرف معامله (مشتری / صندوق)';
    case 'return_in': return 'حساب طرف معامله (مشتری برگشتی)';
    case 'return_out': return 'حساب طرف معامله (تأمین‌کننده)';
    case 'opening': return 'حساب سرمایه / مالک';
    default: return 'حساب طرف معامله';
  }
}

function getCounterpartyHint(t: InvDocType, s: InventorySettings | null): string {
  switch (t) {
    case 'receipt':
      return s?.default_purchase_payable_account_id
        ? 'در صورت خالی گذاشتن، از حساب‌های پرداختنی پیش‌فرض استفاده می‌شود'
        : 'حساب پرداختنی یا صندوق را انتخاب کنید — یا در تنظیمات پیش‌فرض تعریف کنید';
    case 'issue':
      return s?.default_sales_receivable_account_id
        ? 'در صورت خالی گذاشتن، از حساب‌های دریافتنی پیش‌فرض استفاده می‌شود'
        : 'حساب دریافتنی یا صندوق را انتخاب کنید';
    case 'opening':
      return 'برای موجودی آغازین، انتخاب حساب سرمایه/مالک الزامی است';
    default:
      return 'حساب طرف معامله را انتخاب کنید — اختیاری در صورت تعریف پیش‌فرض';
  }
}

function getDefaultCounterpartyId(t: InvDocType, s: InventorySettings | null): string | null {
  if (!s) return null;
  switch (t) {
    case 'receipt':
    case 'return_out':
      return s.default_purchase_payable_account_id ?? s.default_cash_account_id;
    case 'issue':
    case 'return_in':
      return s.default_sales_receivable_account_id ?? s.default_cash_account_id;
    default:
      return null;
  }
}
