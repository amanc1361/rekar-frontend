'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Info } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { updateSalesSettingsAction } from '@/features/sales/actions';
import type { SalesSettings, LedgerAccount, Warehouse } from '@/types/api';

type Props = {
  tenantId: string;
  initialSettings: SalesSettings;
  accounts: LedgerAccount[];
  warehouses: Warehouse[];
};

export function SettingsClient({ tenantId, initialSettings, accounts, warehouses }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [autoPost, setAutoPost] = useState(initialSettings.auto_post_journal);
  const [autoInvDoc, setAutoInvDoc] = useState(initialSettings.auto_create_inventory_doc);
  const [whId, setWhId] = useState(initialSettings.default_warehouse_id ?? '');
  const [rec, setRec] = useState(initialSettings.default_receivable_account_id ?? '');
  const [rev, setRev] = useState(initialSettings.default_revenue_account_id ?? '');
  const [taxP, setTaxP] = useState(initialSettings.default_tax_payable_account_id ?? '');
  const [disc, setDisc] = useState(initialSettings.default_discount_account_id ?? '');
  const [cash, setCash] = useState(initialSettings.default_cash_account_id ?? '');
  // Phase 3.1
  const [commExp, setCommExp] = useState(initialSettings.commission_expense_account_id ?? '');
  const [commPay, setCommPay] = useState(initialSettings.commission_payable_account_id ?? '');
  const [taxRate, setTaxRate] = useState(initialSettings.default_tax_rate ?? '9.00');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setSuccess(null);
    startTransition(async () => {
      const result = await updateSalesSettingsAction(tenantId, {
        default_warehouse_id: whId || undefined,
        default_receivable_account_id: rec || undefined,
        default_revenue_account_id: rev || undefined,
        default_tax_payable_account_id: taxP || undefined,
        default_discount_account_id: disc || undefined,
        default_cash_account_id: cash || undefined,
        commission_expense_account_id: commExp || undefined,
        commission_payable_account_id: commPay || undefined,
        default_tax_rate: taxRate || undefined,
        auto_post_journal: autoPost,
        auto_create_inventory_doc: autoInvDoc,
      });
      if (result.status === 'success') {
        setSuccess('با موفقیت ذخیره شد');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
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
            <p><strong>اتصال خودکار:</strong> فاکتور فروش پس از تأیید قطعی، خودکار حواله انبار + سند حسابداری می‌سازد.</p>
            <p><strong>تأمین حساب‌ها:</strong> اگر روی مشتری حساب اختصاصی نباشد، از تنظیمات پیش‌فرض استفاده می‌شود.</p>
          </div>
        </div>
      </Alert>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">رفتار اتصال خودکار</h2>

          <div className="flex items-start justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            <div className="flex-1">
              <span className="text-sm font-medium text-[var(--text-primary)]">ثبت خودکار سند مالی</span>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                هنگام تأیید فاکتور، سند حسابداری به‌صورت قطعی ثبت می‌شود
              </p>
            </div>
            <input type="checkbox" checked={autoPost} onChange={(e) => setAutoPost(e.target.checked)} className="w-4 h-4 mt-1 ms-3" />
          </div>

          <div className="flex items-start justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            <div className="flex-1">
              <span className="text-sm font-medium text-[var(--text-primary)]">ساخت خودکار حواله انبار</span>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                هنگام تأیید فاکتور، حواله انبار خودکار ساخته و قطعی می‌شود (کاهش موجودی + ثبت COGS)
              </p>
            </div>
            <input type="checkbox" checked={autoInvDoc} onChange={(e) => setAutoInvDoc(e.target.checked)} className="w-4 h-4 mt-1 ms-3" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">تنظیمات پیش‌فرض</h2>

          <FormField label="انبار پیش‌فرض" htmlFor="s_wh">
            <select id="s_wh" value={whId} onChange={(e) => setWhId(e.target.value)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">— انتخاب کنید —</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
            </select>
          </FormField>

          <FormField label="نرخ مالیات پیش‌فرض (٪)" htmlFor="s_tax">
            <MoneyInput value={taxRate} onChange={setTaxRate} />
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">معمولاً ۹٪ — این مقدار در ردیف‌های فاکتور به‌صورت پیش‌فرض قرار می‌گیرد</p>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">حساب‌های پیش‌فرض</h2>

          <AccountSelect label="حساب‌های دریافتنی (A/R)" value={rec} onChange={setRec} accounts={accounts} hint="بدهکار در ثبت فاکتور" />
          <AccountSelect label="درآمد فروش" value={rev} onChange={setRev} accounts={accounts} hint="بستانکار در ثبت فاکتور (الزامی)" />
          <AccountSelect label="مالیات بر فروش (پرداختنی)" value={taxP} onChange={setTaxP} accounts={accounts} hint="بستانکار برای مبلغ مالیات (اختیاری)" />
          <AccountSelect label="هزینه‌ی تخفیف فروش" value={disc} onChange={setDisc} accounts={accounts} hint="اختیاری — اگر می‌خواهید تخفیف جدا ثبت شود" />
          <AccountSelect label="صندوق / بانک پیش‌فرض" value={cash} onChange={setCash} accounts={accounts} hint="استفاده در دریافت‌های نقدی" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">حساب‌های کمیسیون (فاز ۳.۱)</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            هنگام تأیید یا پرداخت کمیسیون فروش، این حساب‌ها در سند حسابداری استفاده می‌شوند.
            اگر تنظیم نشوند، تأیید کمیسیون با خطای واضح مواجه می‌شود.
          </p>

          <AccountSelect
            label="هزینه‌ی کمیسیون"
            value={commExp}
            onChange={setCommExp}
            accounts={accounts}
            hint="بدهکار هنگام تأیید کمیسیون"
          />
          <AccountSelect
            label="کمیسیون قابل پرداخت"
            value={commPay}
            onChange={setCommPay}
            accounts={accounts}
            hint="بستانکار هنگام تأیید و بدهکار هنگام پرداخت"
          />
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>بازگشت</Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>ذخیره تنظیمات</Button>
      </div>
    </form>
  );
}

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
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
      >
        <option value="">— انتخاب کنید —</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
      </select>
      {hint && <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>}
    </FormField>
  );
}
