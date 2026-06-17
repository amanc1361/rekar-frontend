'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, Trash2, Lock, ScrollText } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { updateAccountAction, deleteAccountAction } from '@/features/accounting/actions';
import { ACCOUNT_TYPE_BADGES } from '@/features/accounting/helpers';
import { cn } from '@/lib/utils';
import type { LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  account: LedgerAccount;
  parentOptions: LedgerAccount[];
};

export function EditAccountForm({ tenantId, account, parentOptions }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState(account.name);
  const [description, setDescription] = useState(account.description ?? '');
  const [isActive, setIsActive] = useState(account.is_active);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name.trim()) {
      setError('نام سرفصل الزامی است');
      return;
    }
    startTransition(async () => {
      const result = await updateAccountAction(tenantId, account.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        is_active: isActive,
      });
      if (result.status === 'success') {
        setSuccess('سرفصل با موفقیت به‌روزرسانی شد');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در ذخیره');
      }
    });
  };

  const handleDelete = () => {
    if (!confirm(`سرفصل "${account.name}" حذف خواهد شد. مطمئن هستید؟\n\nنکته: سرفصل‌هایی که فرزند یا سند دارند قابل حذف نیستند — به جای آن می‌توانید غیرفعال کنید.`)) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await deleteAccountAction(tenantId, account.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/accounting/coa`);
      } else {
        setError(result.message ?? 'خطا در حذف');
      }
    });
  };

  const parent = parentOptions.find((p) => p.id === account.parent_id);

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Read-only header */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono text-lg tabular-nums text-[var(--text-primary)]">{account.code}</span>
            <Badge variant={ACCOUNT_TYPE_BADGES[account.account_type]?.variant ?? 'info'}>
              {ACCOUNT_TYPE_BADGES[account.account_type]?.label ?? account.account_type}
            </Badge>
            {account.is_postable && <Badge variant="success">قابل ثبت سند</Badge>}
            {account.is_system && (
              <span className="inline-flex items-center text-xs text-[var(--text-tertiary)]">
                <Lock size={12} className="me-1" />
                سیستمی
              </span>
            )}
            {account.is_postable && (
              <Link
                href={`/tenants/${tenantId}/accounting/reports/general-ledger?account=${account.id}`}
                className="ms-auto"
              >
                <Button type="button" variant="secondary" size="sm" iconStart={<ScrollText size={14} />}>
                  گردش حساب (دفتر کل)
                </Button>
              </Link>
            )}
          </div>
          {parent && (
            <p className="text-xs text-[var(--text-tertiary)]">
              والد: <span className="font-mono">{parent.code}</span> — {parent.name}
            </p>
          )}
          <p className="text-xs text-[var(--text-tertiary)]">
            کد، نوع و والد قابل تغییر نیستند (برای حفظ یکپارچگی).
          </p>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <FormField label="نام سرفصل" required htmlFor="ename">
        <Input id="ename" value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>

      <FormField label="توضیحات" htmlFor="edesc">
        <Input id="edesc" value={description} onChange={(e) => setDescription(e.target.value)} />
      </FormField>

      <div className="flex items-center justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
        <div>
          <span className="text-sm font-medium text-[var(--text-primary)]">وضعیت فعال</span>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            با غیرفعال‌سازی، این سرفصل دیگر در جستجوها و فرم‌های جدید نمایش داده نمی‌شود
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          onClick={() => setIsActive(!isActive)}
          className={cn(
            'relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors',
            isActive ? 'bg-[var(--color-brand-500)]' : 'bg-[var(--bg-tertiary)]'
          )}
        >
          <span
            className={cn(
              'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
              isActive ? 'translate-x-1' : 'translate-x-5'
            )}
          />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button
          type="button"
          variant="ghost"
          iconStart={<Trash2 size={14} />}
          onClick={handleDelete}
          disabled={pending || account.is_system}
        >
          حذف سرفصل
        </Button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.back()}
            disabled={pending}
          >
            بازگشت
          </Button>
          <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
            ذخیره تغییرات
          </Button>
        </div>
      </div>
    </form>
  );
}
