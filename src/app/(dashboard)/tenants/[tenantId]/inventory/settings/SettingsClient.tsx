'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Info, AlertCircle, AlertTriangle } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { updateInventorySettingsAction } from '@/features/inventory/actions';
import type { InventorySettings, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  initialSettings: InventorySettings;
  accounts: LedgerAccount[];
};

/**
 * SettingsClient — فرم تنظیمات حسابداری انبار
 *
 * هر سند انبار که دائم می‌شود به‌صورت خودکار یک سند مالی تولید می‌کند.
 * این تنظیمات حساب‌های پیش‌فرض را تعریف می‌کنند تا در نبود حساب در محصول، استفاده شوند.
 */
export function SettingsClient({ tenantId, initialSettings, accounts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [autoPost, setAutoPost] = useState(initialSettings.auto_post_journal);
  const [requireCounterparty, setRequireCounterparty] = useState(initialSettings.require_counterparty);
  const [allowNegative, setAllowNegative] = useState(initialSettings.allow_negative_stock);
  const [inv, setInv] = useState(initialSettings.default_inventory_account_id ?? '');
  const [cogs, setCogs] = useState(initialSettings.default_cogs_account_id ?? '');
  const [revenue, setRevenue] = useState(initialSettings.default_revenue_account_id ?? '');
  const [payable, setPayable] = useState(initialSettings.default_purchase_payable_account_id ?? '');
  const [receivable, setReceivable] = useState(initialSettings.default_sales_receivable_account_id ?? '');
  const [cash, setCash] = useState(initialSettings.default_cash_account_id ?? '');
  const [gain, setGain] = useState(initialSettings.default_inventory_gain_account_id ?? '');
  const [loss, setLoss] = useState(initialSettings.default_inventory_loss_account_id ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const result = await updateInventorySettingsAction(tenantId, {
        default_inventory_account_id: inv || undefined,
        default_cogs_account_id: cogs || undefined,
        default_revenue_account_id: revenue || undefined,
        default_purchase_payable_account_id: payable || undefined,
        default_sales_receivable_account_id: receivable || undefined,
        default_cash_account_id: cash || undefined,
        default_inventory_gain_account_id: gain || undefined,
        default_inventory_loss_account_id: loss || undefined,
        auto_post_journal: autoPost,
        require_counterparty: requireCounterparty,
        allow_negative_stock: allowNegative,
      });

      if (result.status === 'success') {
        setSuccess('تنظیمات با موفقیت ذخیره شد');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در ذخیره');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Alert variant="info">
        <div className="flex items-start gap-2">
          <Info size={14} className="mt-0.5 shrink-0" />
          <div className="text-xs space-y-1">
            <p><strong>اولویت‌بندی حساب‌ها:</strong> اگر روی یک کالا حساب مشخص شده باشد، از آن استفاده می‌شود. در غیر این صورت از تنظیمات پیش‌فرض زیر استفاده می‌شود.</p>
            <p><strong>اتصال خودکار:</strong> هنگام «دائم کردن» سند انبار، یک سند حسابداری متناظر ساخته می‌شود.</p>
          </div>
        </div>
      </Alert>

      {/* ── Behavior settings ── */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">رفتار اتصال خودکار</h2>

          <div className="flex items-start justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            <div className="flex-1">
              <span className="text-sm font-medium text-[var(--text-primary)]">ثبت خودکار سند مالی</span>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                هنگام دائم کردن سند انبار، سند حسابداری به‌صورت دائم ثبت می‌شود. اگر خاموش باشد، فقط draft ساخته می‌شود تا کاربر دستی بررسی کند.
              </p>
            </div>
            <input
              type="checkbox" checked={autoPost} onChange={(e) => setAutoPost(e.target.checked)}
              className="w-4 h-4 mt-1 ms-3"
            />
          </div>

          <div className="flex items-start justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            <div className="flex-1">
              <span className="text-sm font-medium text-[var(--text-primary)]">طرف‌حساب اجباری</span>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                در سندهای رسید و حواله، انتخاب حساب طرف معامله (تأمین‌کننده/مشتری) اجباری باشد.
              </p>
            </div>
            <input
              type="checkbox" checked={requireCounterparty} onChange={(e) => setRequireCounterparty(e.target.checked)}
              className="w-4 h-4 mt-1 ms-3"
            />
          </div>

          <div className="flex items-start justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            <div className="flex-1">
              <span className="text-sm font-medium text-[var(--text-primary)]">اجازه‌ی منفی شدن موجودی</span>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                اگر فعال باشد، می‌توان کالایی را خارج کرد که موجودی کافی ندارد (موجودی منفی می‌شود). در حالت پیش‌فرض (خاموش)، خروج بیش از موجودی مسدود است.
              </p>
              {allowNegative && (
                <p className="text-xs text-[var(--warning)] mt-1 flex items-center gap-1">
                  <AlertTriangle size={12} className="shrink-0" />
                  توجه: موجودی منفی می‌تواند بهای تمام‌شده را تقریبی کند.
                </p>
              )}
            </div>
            <input
              type="checkbox" checked={allowNegative} onChange={(e) => setAllowNegative(e.target.checked)}
              className="w-4 h-4 mt-1 ms-3"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Default Inventory Accounts ── */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">حساب‌های موجودی پیش‌فرض</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            این حساب‌ها هنگام رسید و حواله استفاده می‌شوند اگر کالا حساب اختصاصی نداشته باشد.
          </p>

          <AccountSelect label="حساب موجودی کالا (دارایی)" value={inv} onChange={setInv} accounts={accounts} hint="معمولاً سرفصل: موجودی کالا" />
          <AccountSelect label="بهای تمام‌شده کالای فروش‌رفته (COGS)" value={cogs} onChange={setCogs} accounts={accounts} hint="هزینه — استفاده در حواله فروش" />
          <AccountSelect label="درآمد فروش" value={revenue} onChange={setRevenue} accounts={accounts} hint="درآمد — برای آینده (ماژول فروش)" />
        </CardContent>
      </Card>

      {/* ── Counterparty Accounts ── */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">حساب‌های طرف معامله پیش‌فرض</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            اگر در سند، طرف‌حساب خاصی انتخاب نشود، این حساب‌ها استفاده می‌شوند.
          </p>

          <AccountSelect label="حساب‌های پرداختنی (تأمین‌کنندگان)" value={payable} onChange={setPayable} accounts={accounts} hint="استفاده در رسید خرید" />
          <AccountSelect label="حساب‌های دریافتنی (مشتریان)" value={receivable} onChange={setReceivable} accounts={accounts} hint="استفاده در حواله فروش / برگشت" />
          <AccountSelect label="صندوق / بانک" value={cash} onChange={setCash} accounts={accounts} hint="جایگزین برای پرداختی/دریافتی نقدی" />
        </CardContent>
      </Card>

      {/* ── Adjustment Accounts ── */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">حساب‌های تعدیل انبار</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            هنگام انبارگردانی، اضافه و کم در حساب‌های زیر ثبت می‌شوند.
          </p>

          <AccountSelect label="مازاد انبارگردانی (درآمد)" value={gain} onChange={setGain} accounts={accounts} hint="درآمد - برای تعدیل افزایشی" />
          <AccountSelect label="کسری انبارگردانی (هزینه)" value={loss} onChange={setLoss} accounts={accounts} hint="هزینه - برای تعدیل کاهشی" />
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          بازگشت
        </Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره تنظیمات
        </Button>
      </div>
    </form>
  );
}

// ── AccountSelect helper ────────────────────────────────────

function AccountSelect({
  label, value, onChange, accounts, hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  accounts: LedgerAccount[];
  hint?: string;
}) {
  return (
    <FormField label={label}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]',
          'focus:border-[var(--text-primary)] focus:outline-none'
        )}
      >
        <option value="">— انتخاب کنید —</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.code} — {a.name}
          </option>
        ))}
      </select>
      {hint && <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>}
    </FormField>
  );
}
