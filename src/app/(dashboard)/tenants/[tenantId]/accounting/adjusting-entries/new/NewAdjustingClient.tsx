'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, X, ArrowRight, Info, Sparkles, CheckCircle2 } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { createAdjustingAction } from '@/features/accounting/actions';
import { cn } from '@/lib/utils';
import type { AdjustmentType, CreateAdjustingRequest } from '@/features/accounting/api';
import type { FiscalYearAccounting, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  defaultFyId: string;
  accounts: LedgerAccount[];
};

const TYPE_OPTIONS: { value: AdjustmentType; label: string; description: string; suggestion: string }[] = [
  {
    value: 'prepaid_expense',
    label: 'پیش‌پرداخت هزینه',
    description: 'هزینه‌ای که قبلاً پرداخت شده و باید به دوره‌های آینده تخصیص یابد',
    suggestion: 'بدهکار: هزینه دوره  |  بستانکار: پیش‌پرداخت (دارایی)',
  },
  {
    value: 'unearned_revenue',
    label: 'پیش‌دریافت درآمد',
    description: 'پولی که گرفته‌اید ولی هنوز خدمت/کالا تحویل نداده‌اید',
    suggestion: 'بدهکار: پیش‌دریافت (بدهی)  |  بستانکار: درآمد دوره',
  },
  {
    value: 'accrued_expense',
    label: 'هزینه معوق',
    description: 'هزینه‌ای که در دوره ایجاد شده ولی هنوز پرداخت نشده',
    suggestion: 'بدهکار: هزینه دوره  |  بستانکار: حساب پرداختنی',
  },
  {
    value: 'accrued_revenue',
    label: 'درآمد معوق',
    description: 'درآمدی که محقق شده ولی هنوز دریافت نشده',
    suggestion: 'بدهکار: حساب دریافتنی  |  بستانکار: درآمد دوره',
  },
  {
    value: 'depreciation',
    label: 'استهلاک',
    description: 'استهلاک دوره برای دارایی‌های ثابت',
    suggestion: 'بدهکار: هزینه استهلاک  |  بستانکار: استهلاک انباشته',
  },
  {
    value: 'bad_debt_provision',
    label: 'ذخیره مطالبات مشکوک‌الوصول',
    description: 'پیش‌بینی بخشی از مطالبات که احتمالاً وصول نمی‌شود',
    suggestion: 'بدهکار: هزینه مطالبات مشکوک  |  بستانکار: ذخیره مطالبات',
  },
  {
    value: 'inventory_adjustment',
    label: 'تعدیل موجودی انبار',
    description: 'تعدیل بر اساس شمارش فیزیکی پایان دوره',
    suggestion: 'بدهکار/بستانکار: موجودی انبار  |  طرف مقابل: کسری/افزونی',
  },
  {
    value: 'custom',
    label: 'سفارشی',
    description: 'سایر تعدیلات پایان دوره',
    suggestion: '',
  },
];

export function NewAdjustingClient({
  tenantId, fiscalYears, defaultFyId, accounts,
}: Props) {
  const router = useRouter();

  const [fyId, setFyId] = useState(defaultFyId);
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('prepaid_expense');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [adjustmentDate, setAdjustmentDate] = useState(() => {
    const fy = fiscalYears.find((y) => y.id === defaultFyId);
    return fy?.end_date || new Date().toISOString().slice(0, 10);
  });
  const [reverseDate, setReverseDate] = useState('');
  const [autoReverse, setAutoReverse] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [numPeriods, setNumPeriods] = useState(1);
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedType = useMemo(
    () => TYPE_OPTIONS.find((t) => t.value === adjustmentType),
    [adjustmentType]
  );

  const handleSubmit = () => {
    if (!title.trim()) { setError('عنوان الزامی است'); return; }
    if (!totalAmount || parseFloat(totalAmount) <= 0) { setError('مبلغ باید بزرگ‌تر از صفر باشد'); return; }
    if (!debitAccountId) { setError('حساب بدهکار الزامی است'); return; }
    if (!creditAccountId) { setError('حساب بستانکار الزامی است'); return; }
    if (debitAccountId === creditAccountId) { setError('حساب بدهکار و بستانکار نمی‌توانند یکسان باشند'); return; }
    if (!adjustmentDate) { setError('تاریخ تعدیل الزامی است'); return; }
    if (autoReverse && !reverseDate) { setError('با فعال بودن «معکوس خودکار»، تاریخ معکوس الزامی است'); return; }

    setError(null);
    startTransition(async () => {
      const req: CreateAdjustingRequest = {
        fiscal_year_id: fyId,
        adjustment_type: adjustmentType,
        title, description, total_amount: totalAmount,
        debit_account_id: debitAccountId,
        credit_account_id: creditAccountId,
        adjustment_date: adjustmentDate,
        reverse_date: autoReverse && reverseDate ? reverseDate : null,
        is_recurring: isRecurring,
        auto_reverse: autoReverse,
        notes,
        num_periods: numPeriods > 1 ? numPeriods : undefined,
      };
      const r = await createAdjustingAction(tenantId, req);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/accounting/adjusting-entries?fy=${fyId}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تعدیل پایان دوره جدید
          </h1>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/adjusting-entries`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* انتخاب نوع تعدیل */}
      <Card>
        <CardContent className="p-4">
          <label className="block text-xs text-[var(--text-tertiary)] mb-2">نوع تعدیل</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAdjustmentType(opt.value)}
                disabled={pending}
                aria-pressed={adjustmentType === opt.value}
                className={cn(
                  'relative min-h-16 overflow-hidden rounded-md border-2 p-3 pe-9 text-start transition-all',
                  'focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]/20',
                  adjustmentType === opt.value
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                    : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                )}
              >
                {adjustmentType === opt.value && (
                  <>
                    <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                    <CheckCircle2 size={17} className="absolute end-2.5 top-3 text-[var(--color-brand-500)]" aria-hidden="true" />
                  </>
                )}
                <div className="text-sm font-semibold">{opt.label}</div>
              </button>
            ))}
          </div>
          {selectedType && (
            <div className="mt-3 p-3 rounded-md bg-[var(--bg-secondary)] flex items-start gap-2">
              <Info size={14} className="mt-0.5 shrink-0 text-[var(--info,#1e40af)]" />
              <div className="text-xs leading-relaxed">
                <p className="text-[var(--text-primary)]">{selectedType.description}</p>
                {selectedType.suggestion && (
                  <p className="text-[var(--text-tertiary)] mt-1 flex items-center gap-1">
                    <Sparkles size={11} />
                    <span>پیشنهاد: {selectedType.suggestion}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* اطلاعات اصلی */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                عنوان <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                placeholder="مثلاً: تخصیص اجاره دی ماه"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">دوره مالی</label>
              <select
                value={fyId}
                onChange={(e) => {
                  setFyId(e.target.value);
                  const fy = fiscalYears.find((y) => y.id === e.target.value);
                  if (fy) setAdjustmentDate(fy.end_date);
                }}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                {fiscalYears.filter((y) => y.status === 'open').map((y) => (
                  <option key={y.id} value={y.id}>{y.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">شرح</label>
            <textarea
              value={description} onChange={(e) => setDescription(e.target.value)}
              disabled={pending} rows={2}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                مبلغ <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ سند تعدیل</label>
              <JalaliDateInput value={adjustmentDate} onChange={(value) => setAdjustmentDate(value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تعداد دوره (تقسیمی)
              </label>
              <input
                type="number" min={1} max={36} value={numPeriods}
                onChange={(e) => setNumPeriods(parseInt(e.target.value) || 1)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                {numPeriods > 1 ? `هر دوره: ${(parseFloat(totalAmount || '0') / numPeriods).toLocaleString('fa-IR', { maximumFractionDigits: 0 })}` : 'یک‌بار اجرا'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* حساب‌ها */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">حساب‌های درگیر</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                حساب بدهکار <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                value={debitAccountId} onChange={(e) => setDebitAccountId(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="">— انتخاب کنید —</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                حساب بستانکار <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                value={creditAccountId} onChange={(e) => setCreditAccountId(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="">— انتخاب کنید —</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* تنظیمات اضافی */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">تنظیمات اضافی</h3>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox" checked={autoReverse} onChange={(e) => setAutoReverse(e.target.checked)}
              disabled={pending} className="mt-0.5 w-4 h-4"
            />
            <div>
              <div className="text-sm font-medium">معکوس خودکار</div>
              <div className="text-xs text-[var(--text-tertiary)]">
                در ابتدای دوره بعد، سند معکوس به‌صورت خودکار قابل صدور است
              </div>
            </div>
          </label>

          {autoReverse && (
            <div className="ml-6">
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تاریخ سند معکوس <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={reverseDate} onChange={(value) => setReverseDate(value)}
                disabled={pending}
                className="w-full max-w-xs h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
          )}

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)}
              disabled={pending} className="mt-0.5 w-4 h-4"
            />
            <div>
              <div className="text-sm font-medium">تکرارشونده</div>
              <div className="text-xs text-[var(--text-tertiary)]">
                این تعدیل در دوره های مالی بعد نیز پیشنهاد می‌شود (مثل استهلاک سالانه)
              </div>
            </div>
          </label>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
            <textarea
              value={notes} onChange={(e) => setNotes(e.target.value)}
              disabled={pending} rows={2}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        <Link href={`/tenants/${tenantId}/accounting/adjusting-entries`}>
          <Button variant="ghost" iconStart={<X size={14} />} disabled={pending}>انصراف</Button>
        </Link>
        <Button
          variant="primary" iconStart={<Save size={14} />}
          onClick={handleSubmit} loading={pending}
        >
          ذخیره تعدیل
        </Button>
      </div>
    </div>
  );
}
