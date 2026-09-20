'use client';

import { useState } from 'react';

import { Banknote, CreditCard, ArrowLeftRight, Clock, Check, Plus, X } from 'lucide-react';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { cn, formatNumber } from '@/lib/utils';
import type { LedgerAccount } from '@/types/api';

export type SettlementMethod = 'credit' | 'cash' | 'card' | 'transfer';

type Props = {
  tenantId: string;
  value: SettlementMethod;
  onChange: (v: SettlementMethod) => void;
  account: LedgerAccount | null;
  onAccountChange: (a: LedgerAccount | null) => void;
  /** نام حساب پیش‌فرض تنظیمات (برای راهنما وقتی حسابی انتخاب نشده) */
  defaultAccountHint?: string;
  disabled?: boolean;
  /** مبلغ کل فاکتور — برای محاسبه‌ی باقی‌مانده در حالت ترکیبی */
  totalAmount?: number;
  /** خطوط تسویه‌ی ترکیبی (خالی = حالت ساده‌ی تک‌روشی) */
  lines?: SettlementLine[];
  onLinesChange?: (lines: SettlementLine[]) => void;
  /**
   * حالت فشرده — چهار گزینه در یک نوار تک‌خطی به‌جای چهار کارت بزرگ.
   * برای فرم فاکتور که باید بیش‌ترین فضا به ردیف‌های کالا برسد.
   */
  compact?: boolean;
};

/** یک خط تسویه در حالت ترکیبی */
export type SettlementLine = {
  uid: string;
  method: Exclude<SettlementMethod, 'credit'>;
  amount: string;
  account: LedgerAccount | null;
  reference: string;
};

const METHOD_LABEL: Record<string, string> = { cash: 'نقدی', card: 'کارتخوان', transfer: 'حواله' };
const uid = () => Math.random().toString(36).slice(2, 9);

const OPTIONS: Array<{ v: SettlementMethod; label: string; hint: string; icon: typeof Banknote }> = [
  { v: 'cash',     label: 'نقدی',     hint: 'دریافت به صندوق — همین حالا',      icon: Banknote },
  { v: 'card',     label: 'کارتخوان', hint: 'دریافت به حساب بانک/POS',           icon: CreditCard },
  { v: 'transfer', label: 'حواله',    hint: 'کارت‌به‌کارت یا انتقال بانکی',      icon: ArrowLeftRight },
  { v: 'credit',   label: 'نسیه',     hint: 'بعداً تسویه می‌شود (بدهکاران)',     icon: Clock },
];

/**
 * SettlementPicker — «نحوه‌ی تسویه» فاکتور.
 * برای فروشگاه‌دار: فقط یکی از چهار کارت را می‌زند. اگر نقدی/کارت/حواله باشد،
 * هنگام تأیید فاکتور، دریافت وجه هم خودکار ثبت می‌شود (یک‌مرحله‌ای مثل سپیدار/هلو).
 * ریسپانسیو: ۴ ستون در دسکتاپ، ۲ ستون در موبایل.
 */
export function SettlementPicker({
  tenantId, value, onChange, account, onAccountChange, defaultAccountHint, disabled,
  totalAmount = 0, lines = [], onLinesChange, compact,
}: Props) {
  const split = lines.length > 0;
  const paid = lines.reduce((s2, l) => s2 + (Number(l.amount) || 0), 0);
  const remainder = Math.max(0, totalAmount - paid);
  const over = totalAmount > 0 && paid > totalAmount;

  /**
   * وضعیت تسویه — «تسویه شد» فقط وقتی گفته می‌شود که واقعاً مبلغی وارد شده و
   * با مبلغ فاکتور برابر باشد. قبلاً اگر مبلغ فاکتور صفر بود یا هنوز چیزی وارد
   * نشده بود، باقی‌مانده صفر حساب می‌شد و پیام سبزِ «فاکتور کامل تسویه شد»
   * می‌آمد — یعنی کاربر فکر می‌کرد پول را گرفته، در حالی‌که هیچ دریافتی ثبت نشده.
   */
  const status: { tone: 'neutral' | 'warning' | 'danger' | 'success'; text: string; amount: number } =
    totalAmount <= 0
      ? { tone: 'neutral', text: 'مبلغ فاکتور هنوز مشخص نیست — ابتدا ردیف‌های کالا را وارد کنید', amount: paid }
      : over
        ? { tone: 'danger', text: 'جمع پرداخت‌ها از مبلغ فاکتور بیشتر است', amount: paid - totalAmount }
        : paid <= 0
          ? { tone: 'warning', text: 'هنوز مبلغی وارد نشده — کل فاکتور نسیه می‌ماند', amount: totalAmount }
          : remainder > 0
            ? { tone: 'warning', text: 'باقی‌مانده — نسیه می‌ماند', amount: remainder }
            : { tone: 'success', text: 'فاکتور کامل تسویه شد', amount: 0 };

  const addLine = () => {
    const rest = Math.max(0, totalAmount - paid);
    onLinesChange?.([...lines, {
      uid: uid(), method: lines.length === 0 ? 'cash' : 'card',
      amount: rest > 0 ? String(rest) : '', account: null, reference: '',
    }]);
  };
  const updLine = (i: number, patch: Partial<SettlementLine>) =>
    onLinesChange?.(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const delLine = (i: number) => onLinesChange?.(lines.filter((_, k) => k !== i));
  const [pickAccount, setPickAccount] = useState(false);
  const immediate = value !== 'credit';

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-3'}>
      {!split && compact && (
        <div
          role="radiogroup"
          aria-label="نحوه‌ی تسویه"
          className="inline-flex w-full overflow-hidden rounded-md border border-[var(--border-primary)]"
        >
          {OPTIONS.map((o) => {
            const Icon = o.icon;
            const selected = value === o.v;
            return (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={selected}
                title={o.hint}
                disabled={disabled}
                onClick={() => onChange(o.v)}
                className={cn(
                  'flex h-11 flex-1 items-center justify-center gap-1 border-e border-[var(--border-primary)] px-2 text-xs transition-colors last:border-e-0',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  selected
                    ? 'bg-[var(--color-brand-600)] font-medium text-[var(--text-on-brand)]'
                    : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]',
                )}
              >
                <Icon size={13} />
                {o.label}
              </button>
            );
          })}
        </div>
      )}

      {/* حالت فشرده: سرفصل فقط وقتی باز می‌شود که کاربر بخواهد از پیش‌فرض تنظیمات منحرف شود */}
      {!split && compact && immediate && (
        <div className="text-[11px] text-[var(--text-tertiary)]">
          {account || pickAccount ? (
            <div className="flex items-center gap-2">
              <span className="shrink-0">{value === 'cash' ? 'واریز به صندوق' : 'واریز به حساب'}</span>
              <div className="min-w-0 flex-1">
                <AccountPicker
                  tenantId={tenantId}
                  value={account}
                  onChange={onAccountChange}
                  postableOnly
                  placeholder={value === 'cash' ? 'مثلاً صندوق ریال' : 'مثلاً بانک ملت — جاری'}
                />
              </div>
              <button
                type="button"
                onClick={() => { onAccountChange(null); setPickAccount(false); }}
                className="shrink-0 underline underline-offset-2"
              >
                پیش‌فرض
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPickAccount(true)}
              className="underline underline-offset-2 hover:text-[var(--text-secondary)]"
            >
              واریز به حساب دیگری؟
            </button>
          )}
        </div>
      )}

      {!split && !compact && (<>
      <div role="radiogroup" aria-label="نحوه‌ی تسویه" className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {OPTIONS.map((o) => {
          const Icon = o.icon;
          const selected = value === o.v;
          return (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(o.v)}
              className={cn(
                'relative text-start rounded-xl border p-3 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
                'disabled:opacity-60 disabled:cursor-not-allowed',
                selected
                  ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
                  : 'border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--text-tertiary)]',
              )}
            >
              {selected && (
                <span className="absolute top-2 end-2 w-4 h-4 rounded-full bg-[var(--color-brand-600)] text-white flex items-center justify-center">
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                    selected ? 'bg-[var(--color-brand-600)] text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]',
                  )}
                >
                  <Icon size={16} />
                </span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">{o.label}</span>
              </div>
              <p className="text-[11px] leading-4 text-[var(--text-tertiary)] pe-5">{o.hint}</p>
            </button>
          );
        })}
      </div>

      {immediate && (
        <div className="space-y-2">
          <p className="text-[11px] text-[var(--text-tertiary)] flex items-center gap-1">
            <Check size={11} className="text-[var(--success)]" />
            با تأیید فاکتور، دریافت وجه به {defaultAccountHint || 'حساب پیش‌فرض تنظیمات'} خودکار ثبت می‌شود.
          </p>

          {/* سرفصل فقط وقتی لازم است که کاربر بخواهد از پیش‌فرض تنظیمات
              منحرف شود — مثلاً چند صندوق دارد. در حالت عادی پنهان است. */}
          {account ? (
            <div className="rounded-lg border border-dashed border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-3">
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                {value === 'cash' ? 'واریز به صندوق' : 'واریز به حساب بانک'}
              </label>
              <AccountPicker
                tenantId={tenantId}
                value={account}
                onChange={onAccountChange}
                postableOnly={true}
                placeholder={value === 'cash' ? 'مثلاً صندوق ریال' : 'مثلاً بانک ملت — جاری'}
              />
              <button
                type="button"
                onClick={() => { onAccountChange(null); setPickAccount(false); }}
                className="mt-1.5 text-[11px] text-[var(--text-tertiary)] underline underline-offset-2"
              >
                استفاده از حساب پیش‌فرض
              </button>
            </div>
          ) : pickAccount ? (
            <div className="rounded-lg border border-dashed border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-3">
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                {value === 'cash' ? 'واریز به صندوق' : 'واریز به حساب بانک'}
              </label>
              <AccountPicker
                tenantId={tenantId}
                value={account}
                onChange={onAccountChange}
                postableOnly={true}
                placeholder={value === 'cash' ? 'مثلاً صندوق ریال' : 'مثلاً بانک ملت — جاری'}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPickAccount(true)}
              className="text-[11px] text-[var(--text-secondary)] underline underline-offset-2"
            >
              واریز به حساب دیگری؟
            </button>
          )}
        </div>
      )}
      </>)}

      {/* ── حالت ترکیبی: چند خط پرداخت ── */}
      {split && (
        <div className="space-y-2">
          {lines.map((l, i) => (
            <div key={l.uid} className="space-y-2 rounded-lg border border-[var(--border-primary)] p-2.5">
              <div className="grid grid-cols-[7.5rem_1fr_auto] gap-2">
                <select
                  value={l.method}
                  disabled={disabled}
                  onChange={(e) => updLine(i, { method: e.target.value as SettlementLine['method'] })}
                  className="h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
                >
                  {Object.entries(METHOD_LABEL).map(([k2, v2]) => <option key={k2} value={k2}>{v2}</option>)}
                </select>
                <MoneyInput
                  value={l.amount}
                  onChange={(v) => updLine(i, { amount: v.replace(/\./g, '') })}
                  disabled={disabled}
                  placeholder="مبلغ"
                />
                <button
                  type="button"
                  onClick={() => delLine(i)}
                  disabled={disabled}
                  aria-label="حذف این روش"
                  className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--danger)]"
                >
                  <X size={15} />
                </button>
              </div>
              <AccountPicker
                tenantId={tenantId}
                value={l.account}
                onChange={(a) => updLine(i, { account: a })}
                postableOnly
                placeholder={`حساب ${METHOD_LABEL[l.method]} — خالی = پیش‌فرض تنظیمات`}
              />
            </div>
          ))}

          {/* باقی‌مانده — مهم‌ترین عدد این بخش */}
          <div className={cn('flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm',
            status.tone === 'danger' ? 'bg-[var(--danger)]/10 text-[var(--danger)]'
              : status.tone === 'warning' ? 'bg-[var(--warning)]/10 text-[var(--warning)]'
                : status.tone === 'success' ? 'bg-[var(--success)]/10 text-[var(--success)]'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]')}>
            <span>{status.text}</span>
            <span className="font-semibold tabular-nums">
              {formatNumber(String(status.amount))}
            </span>
          </div>
        </div>
      )}

      {/* ── جابه‌جایی بین دو حالت ── */}
      <div className="flex items-center gap-3">
        {!split ? (
          <button
            type="button"
            disabled={disabled}
            // مبلغ خالی شروع می‌شود: پرکردن خودکارِ کل مبلغ باعث می‌شد همان
            // لحظه پیام «فاکتور کامل تسویه شد» بیاید بدون اینکه کاربر چیزی
            // وارد کرده باشد.
            onClick={() => onLinesChange?.([{
              uid: uid(),
              method: value === 'credit' ? 'cash' : (value as SettlementLine['method']),
              amount: '',
              account, reference: '',
            }])}
            className="inline-flex items-center gap-1 text-[12px] text-[var(--text-secondary)] underline underline-offset-2"
          >
            <Plus size={12} />
            پرداخت ترکیبی (چند روش)
          </button>
        ) : (
          <>
            <button type="button" disabled={disabled} onClick={addLine}
              className="inline-flex items-center gap-1 text-[12px] text-[var(--color-brand-600)]">
              <Plus size={12} />
              افزودن روش پرداخت
            </button>
            <button type="button" disabled={disabled} onClick={() => onLinesChange?.([])}
              className="text-[12px] text-[var(--text-tertiary)] underline underline-offset-2">
              بازگشت به حالت ساده
            </button>
          </>
        )}
      </div>

    </div>
  );
}
