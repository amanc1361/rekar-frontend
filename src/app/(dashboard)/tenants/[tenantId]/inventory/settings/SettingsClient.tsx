'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { updateInventorySettingsAction } from '@/features/inventory/actions';
import type { InventorySettings } from '@/types/api';

type Props = {
  tenantId: string;
  initialSettings: InventorySettings;
};

/**
 * SettingsClient — تنظیمات انبار. حساب‌های اسناد انبار را قالب‌های موتور ثبت (حسابداری) تعیین می‌کنند، نه این صفحه.
 */
export function SettingsClient({ tenantId, initialSettings }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [allowNegative, setAllowNegative] = useState(initialSettings.allow_negative_stock);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await updateInventorySettingsAction(tenantId, { allow_negative_stock: allowNegative });
      if (result.status === 'success') {
        setSuccess('تنظیمات با موفقیت ذخیره شد');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در ذخیره');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Alert variant="info">
        حساب‌های حسابداری اسناد انبار (موجودی، بهای تمام‌شده، کسری و اضافه) را قالب‌های ثبت در بخش حسابداری تعیین می‌کنند.
      </Alert>
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}
      <Card>
        <CardContent className="space-y-3 p-5">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={allowNegative} onChange={(e) => setAllowNegative(e.target.checked)}
              aria-label="اجازه‌ی موجودی منفی" />
            <span>
              <span className="block font-medium">اجازه‌ی موجودی منفی</span>
              <span className="block text-sm text-[var(--text-tertiary)]">خروج کالا بیش از موجودی انبار مجاز باشد (موجودی منفی می‌شود). پیشنهاد: خاموش.</span>
            </span>
          </label>
        </CardContent>
      </Card>
      <Button type="submit" loading={pending} iconStart={<Save size={16} />}>ذخیره</Button>
    </form>
  );
}
