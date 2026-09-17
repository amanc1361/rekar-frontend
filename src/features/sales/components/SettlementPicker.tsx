'use client';

import { Banknote, CreditCard, ArrowLeftRight, Clock, Check } from 'lucide-react';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { cn } from '@/lib/utils';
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
};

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
}: Props) {
  const immediate = value !== 'credit';

  return (
    <div className="space-y-3">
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
        <div className="rounded-lg border border-dashed border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-3">
          <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
            {value === 'cash' ? 'واریز به صندوق' : 'واریز به حساب بانک'}
            <span className="text-[var(--text-tertiary)]"> — اختیاری؛ خالی = {defaultAccountHint || 'حساب پیش‌فرض تنظیمات'}</span>
          </label>
          <AccountPicker
            tenantId={tenantId}
            value={account}
            onChange={onAccountChange}
            postableOnly={true}
            placeholder={value === 'cash' ? 'مثلاً صندوق ریال' : 'مثلاً بانک ملت — جاری'}
          />
          <p className="mt-2 text-[11px] text-[var(--text-tertiary)] flex items-center gap-1">
            <Check size={11} className="text-[var(--success)]" />
            با تأیید فاکتور، دریافت وجه به مبلغ کل خودکار ثبت می‌شود — نیازی به ثبت جداگانه نیست.
          </p>
        </div>
      )}
    </div>
  );
}
