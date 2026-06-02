'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { createAccountAction, initialFormState, nextAccountCodeAction } from '@/features/accounting/actions';
import { ACCOUNT_TYPE_OPTIONS } from '@/features/accounting/helpers';
import { cn } from '@/lib/utils';
import type { LedgerAccount, AccountType } from '@/types/api';

type Props = {
  tenantId: string;
  parentOptions: LedgerAccount[];
};

export function CreateAccountForm({ tenantId, parentOptions }: Props) {
  const router = useRouter();
  const action = createAccountAction.bind(null, tenantId);
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const [accountType, setAccountType] = useState<AccountType>('asset');
  const [isPostable, setIsPostable] = useState(false);
  const [parentId, setParentId] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [codeLoading, setCodeLoading] = useState(false);

  useEffect(() => {
    if (state.ok) {
      router.push(`/tenants/${tenantId}/accounting/coa`);
    }
  }, [state.ok, router, tenantId]);

  // suggest next code when parent changes (or empty for root)
  useEffect(() => {
    setCodeLoading(true);
    nextAccountCodeAction(tenantId, parentId || undefined).then((r) => {
      if (r.status === 'success') setCode(r.data);
      setCodeLoading(false);
    });
  }, [parentId, tenantId]);

  // فیلتر parents بر اساس account_type انتخاب شده
  const filteredParents = parentOptions.filter((p) => {
    if (p.account_type === accountType) return true;
    // contra ها زیر مادر اصلی می‌نشینند
    if (accountType === 'contra_asset' && p.account_type === 'asset') return true;
    if (accountType === 'contra_revenue' && p.account_type === 'revenue') return true;
    return false;
  });

  return (
    <form action={formAction} className="space-y-5">
      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          label="کد سرفصل"
          htmlFor="code"
          error={state.fieldErrors?.code}
          hint={codeLoading ? 'در حال محاسبه کد پیشنهادی...' : 'به‌صورت خودکار محاسبه شد — در صورت نیاز قابل ویرایش'}
        >
          <Input
            id="code"
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="مثال: 1011"
            dir="ltr"
          />
        </FormField>

        <FormField
          label="نام سرفصل"
          required
          htmlFor="name"
          error={state.fieldErrors?.name}
        >
          <Input id="name" name="name" placeholder="صندوق ریال" required />
        </FormField>
      </div>

      <FormField label="نوع حساب" required htmlFor="account_type">
        <select
          id="account_type"
          name="account_type"
          value={accountType}
          onChange={(e) => setAccountType(e.target.value as AccountType)}
          className={cn(
            'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
            'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
          )}
        >
          {ACCOUNT_TYPE_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="سرفصل والد"
        htmlFor="parent_id"
        hint="اگر زیرمجموعه است، والد را انتخاب کنید"
      >
        <select
          id="parent_id"
          name="parent_id"
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          className={cn(
            'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
            'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
          )}
        >
          <option value="">— بدون والد (سطح بالا) —</option>
          {filteredParents.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} — {p.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="توضیحات"
        htmlFor="description"
        hint="اختیاری"
      >
        <Input id="description" name="description" placeholder="..." />
      </FormField>

      <div className="flex items-center justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
        <div>
          <label htmlFor="is_postable" className="text-sm font-medium text-[var(--text-primary)]">
            قابل ثبت سند
          </label>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            اگر فعال باشد، می‌توان مستقیماً به این سرفصل سند زد (برگ درخت)
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isPostable}
          aria-label="قابل ثبت"
          onClick={() => setIsPostable(!isPostable)}
          className={cn(
            'relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
            isPostable ? 'bg-[var(--color-brand-500)]' : 'bg-[var(--bg-tertiary)]'
          )}
        >
          <span
            className={cn(
              'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
              isPostable ? 'translate-x-1' : 'translate-x-5'
            )}
          />
        </button>
        <input type="hidden" name="is_postable" value={isPostable ? 'on' : ''} />
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.back()}
          disabled={pending}
        >
          انصراف
        </Button>
        <Button type="submit" variant="primary" loading={pending}>
          ساخت سرفصل
        </Button>
      </div>
    </form>
  );
}
