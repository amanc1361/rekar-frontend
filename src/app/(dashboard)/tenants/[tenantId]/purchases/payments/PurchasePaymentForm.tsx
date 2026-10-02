'use client';

import { useState, useTransition, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Plus, X } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { createPurchasePaymentAction, listSupplierOutstandingAction } from '@/features/purchases/actions';
import { SupplierPicker } from '@/features/purchases/components/SupplierPicker';
import { getPaymentMethodLabel } from '@/features/purchases/helpers';
import type {
  Supplier, PurchaseDocument, PurchasePaymentMethod, LedgerAccount, FiscalYearAccounting, PurchasesSettings,
} from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
  accounts: LedgerAccount[];
  preselectedSupplier: Supplier | null;
  preselectedDoc: PurchaseDocument | null;
  openInvoices: PurchaseDocument[];
  settings: PurchasesSettings | null;
};

type AllocationRow = { uid: string; docId: string; amount: string };

// ردیف فاکتور باز (سازگار با هر دو منبع: prop اولیه و endpoint فاکتورهای باز)
type InvoiceRow = { id: string; document_number: number; total_amount: string; paid_amount: string };

export function PurchasePaymentForm({
  tenantId, fiscalYears, initialFyId, accounts,
  preselectedSupplier, preselectedDoc, openInvoices: initialInvoices, settings,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [fyId, setFyId] = useState(initialFyId);
  const today = new Date().toISOString().slice(0, 10);
  const [payDate, setPayDate] = useState(today);
  const [customer, setSupplier] = useState<Supplier | null>(preselectedSupplier);
  const [invoices, setInvoices] = useState<InvoiceRow[]>(initialInvoices);
  const [method, setMethod] = useState<PurchasePaymentMethod>('cash');
  const [amount, setAmount] = useState(
    preselectedDoc ? String(Number(preselectedDoc.total_amount) - Number(preselectedDoc.paid_amount)) : ''
  );
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [cashAccId, setCashAccId] = useState(settings?.default_cash_account_id ?? '');

  // Allocation mode: 'single' or 'multi'
  const [allocMode, setAllocMode] = useState<'single' | 'multi'>(preselectedDoc ? 'single' : 'single');
  const [singleDocId, setSingleDocId] = useState(preselectedDoc?.id ?? '');
  const [allocations, setAllocations] = useState<AllocationRow[]>([]);

  useEffect(() => {
    if (!customer || !fyId) {
      setInvoices([]);
      setSingleDocId('');
      setAllocations([]);
      return;
    }
    if (customer.id === preselectedSupplier?.id) return;
    (async () => {
      const r = await listSupplierOutstandingAction(tenantId, customer.id);
      if (r.status === 'success') {
        setInvoices(r.data.map((d) => ({
          id: d.id, document_number: d.document_number,
          total_amount: d.total_amount, paid_amount: d.paid_amount,
        })));
        setSingleDocId('');
        setAllocations([]);
      }
    })();
  }, [customer, fyId, tenantId, preselectedSupplier?.id]);

  const allocSum = useMemo(() => allocations.reduce((s, a) => s + Number(a.amount || 0), 0), [allocations]);
  const remaining = Number(amount || 0) - allocSum;

  const handleAddAlloc = () => {
    setAllocations([...allocations, { uid: Math.random().toString(36).slice(2, 9), docId: '', amount: '' }]);
  };

  const handleRemoveAlloc = (uid: string) => {
    setAllocations(allocations.filter((a) => a.uid !== uid));
  };

  const handleUpdateAlloc = (uid: string, patch: Partial<AllocationRow>) => {
    setAllocations(allocations.map((a) => a.uid === uid ? { ...a, ...patch } : a));
  };

  // Auto-fill amount when selecting an invoice in single mode
  const handleSingleDocChange = (id: string) => {
    setSingleDocId(id);
    const doc = invoices.find((d) => d.id === id);
    if (doc) {
      setAmount(String(Number(doc.total_amount) - Number(doc.paid_amount)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customer) { setError('انتخاب تامین‌کننده الزامی است'); return; }
    if (!amount || Number(amount) <= 0) { setError('مبلغ باید بزرگ‌تر از صفر باشد'); return; }

    if (allocMode === 'multi') {
      if (allocations.length === 0) {
        setError('حداقل یک تخصیص اضافه کنید');
        return;
      }
      const validAllocs = allocations.filter((a) => a.docId && Number(a.amount) > 0);
      if (validAllocs.length === 0) {
        setError('حداقل یک تخصیص معتبر لازم است');
        return;
      }
      if (allocSum > Number(amount)) {
        setError('جمع تخصیص‌ها بیش‌تر از مبلغ پرداخت است');
        return;
      }
    }

    startTransition(async () => {
      const result = await createPurchasePaymentAction(tenantId, {
        fiscal_year_id: fyId,
        payment_date: payDate,
        supplier_id: customer.id,
        purchase_document_id: allocMode === 'single' ? (singleDocId || undefined) : undefined,
        allocations: allocMode === 'multi'
          ? allocations.filter((a) => a.docId && Number(a.amount) > 0).map((a) => ({
              purchase_document_id: a.docId,
              amount: a.amount,
            }))
          : undefined,
        method, amount,
        reference, description,
        cash_account_id: cashAccId || undefined,
      });
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/purchases/payments`);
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="دوره مالی" required>
              <select value={fyId} onChange={(e) => setFyId(e.target.value)}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
              >
                {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </FormField>
            <FormField label="تاریخ دریافت" required>
              <JalaliDateInput value={payDate} onChange={(isoDate) => setPayDate(isoDate)} required />
            </FormField>
          </div>

          <FormField label="تامین‌کننده" required>
            <SupplierPicker tenantId={tenantId} value={customer} onChange={setSupplier} />
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="روش پرداخت" required>
              <select value={method} onChange={(e) => setMethod(e.target.value as PurchasePaymentMethod)}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
              >
                {Object.entries(getPaymentMethodLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </FormField>
            <FormField label="مبلغ کل (ریال)" required>
              <Input type="number" min="0" step="1" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* Allocation section */}
      {customer && invoices.length > 0 && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">تخصیص به فاکتورها</h2>
              <div className="flex gap-1">
                <button type="button" onClick={() => setAllocMode('single')}
                  aria-pressed={allocMode === 'single'}
                  className={cn(
                    'px-3 py-1 text-xs rounded-md border-2 transition-all',
                    allocMode === 'single'
                      ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                      : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)]'
                  )}
                >تک فاکتور</button>
                <button type="button" onClick={() => setAllocMode('multi')}
                  aria-pressed={allocMode === 'multi'}
                  className={cn(
                    'px-3 py-1 text-xs rounded-md border-2 transition-all',
                    allocMode === 'multi'
                      ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                      : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)]'
                  )}
                >چند فاکتور</button>
              </div>
            </div>

            {allocMode === 'single' ? (
              <FormField label="فاکتور (اختیاری)">
                <select value={singleDocId} onChange={(e) => handleSingleDocChange(e.target.value)}
                  className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
                >
                  <option value="">— عمومی (بدون لینک به فاکتور خاص) —</option>
                  {invoices.map((d) => (
                    <option key={d.id} value={d.id}>
                      فاکتور #{d.document_number} — مانده: {formatNumber(Number(d.total_amount) - Number(d.paid_amount))}
                    </option>
                  ))}
                </select>
              </FormField>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[var(--text-tertiary)]">
                  این پرداخت بین چند فاکتور تقسیم می‌شود
                </p>
                {allocations.length === 0 && (
                  <p className="text-center py-4 text-sm text-[var(--text-tertiary)]">هنوز تخصیصی اضافه نشده</p>
                )}
                {allocations.map((a) => {
                  const remainingOfThisInvoice = (() => {
                    const inv = invoices.find((i) => i.id === a.docId);
                    if (!inv) return 0;
                    return Number(inv.total_amount) - Number(inv.paid_amount);
                  })();
                  return (
                    <div key={a.uid} className="flex items-center gap-2">
                      <select value={a.docId}
                        onChange={(e) => {
                          const inv = invoices.find((i) => i.id === e.target.value);
                          handleUpdateAlloc(a.uid, {
                            docId: e.target.value,
                            amount: inv ? String(Number(inv.total_amount) - Number(inv.paid_amount)) : a.amount,
                          });
                        }}
                        className={cn('h-9 flex-1 rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
                      >
                        <option value="">— انتخاب فاکتور —</option>
                        {invoices.map((d) => (
                          <option key={d.id} value={d.id}
                            disabled={allocations.some((al) => al.uid !== a.uid && al.docId === d.id)}>
                            #{d.document_number} — مانده: {formatNumber(Number(d.total_amount) - Number(d.paid_amount))}
                          </option>
                        ))}
                      </select>
                      <Input type="number" min="0" step="1" dir="ltr"
                        value={a.amount}
                        onChange={(e) => handleUpdateAlloc(a.uid, { amount: e.target.value })}
                        className="h-9 w-36"
                        placeholder="مبلغ"
                      />
                      <button type="button" onClick={() => handleRemoveAlloc(a.uid)}
                        className="w-8 h-8 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                      ><X size={13} /></button>
                    </div>
                  );
                })}
                <Button type="button" variant="ghost" iconStart={<Plus size={14} />} onClick={handleAddAlloc}>
                  افزودن فاکتور
                </Button>

                {allocations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[var(--border-primary)] flex items-center justify-between text-sm">
                    <span className="text-[var(--text-tertiary)]">جمع تخصیص‌ها: <strong className="tabular-nums text-[var(--text-primary)]">{formatNumber(allocSum)}</strong></span>
                    <span className={cn('tabular-nums font-medium', remaining < 0 ? 'text-[var(--danger)]' : remaining > 0 ? 'text-[var(--warning)]' : 'text-[var(--success)]')}>
                      {remaining < 0
                        ? `بیش از مبلغ: ${formatNumber(-remaining)}`
                        : remaining > 0
                          ? `مانده تخصیص‌نشده: ${formatNumber(remaining)}`
                          : 'کاملاً تخصیص داده شده ✓'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-5 space-y-4">
          <FormField label="حساب صندوق / بانک">
            <select value={cashAccId} onChange={(e) => setCashAccId(e.target.value)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">— استفاده از پیش‌فرض —</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
            {settings?.default_cash_account_id && !cashAccId && (
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">از پیش‌فرض تنظیمات فروش استفاده می‌شود</p>
            )}
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="شماره چک / مرجع">
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="شماره چک، شناسه تراکنش..." />
            </FormField>
            <FormField label="شرح">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>انصراف</Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ثبت پرداخت
        </Button>
      </div>
    </form>
  );
}
