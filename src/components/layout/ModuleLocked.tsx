'use client';

import Link from 'next/link';
import { Lock, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui';

type Props = {
  tenantId: string;
  /** نام ماژول برای نمایش — اگر ندانیم، پیام عمومی */
  moduleName?: string;
  /** چند نمونه از کارهایی که این ماژول انجام می‌دهد */
  highlights?: string[];
};

/**
 * ModuleLocked — وقتی کاربر به بخشی می‌رسد که ماژولش را نخریده.
 *
 * به‌جای خطای ۴۰۲ خام، توضیح می‌دهد چه چیزی را از دست می‌دهد و راه
 * خرید را نشان می‌دهد. این هم تجربه‌ی بهتری است هم فرصت فروش —
 * کاربری که تا اینجا آمده، یعنی به این قابلیت نیاز دارد.
 */
export function ModuleLocked({ tenantId, moduleName, highlights = [] }: Props) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-secondary)]">
        <Lock size={24} className="text-[var(--text-tertiary)]" />
      </div>

      <h1 className="text-xl font-bold text-[var(--text-primary)]">
        {moduleName ? `ماژول ${moduleName} فعال نیست` : 'این بخش فعال نیست'}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--text-secondary)]">
        برای استفاده از این بخش باید ماژولش را به اشتراک خود اضافه کنید.
      </p>

      {highlights.length > 0 && (
        <ul className="mx-auto mt-5 max-w-xs space-y-1.5 text-start text-sm text-[var(--text-secondary)]">
          {highlights.map((h) => (
            <li key={h} className="flex items-start gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--color-brand-600)]" />
              {h}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-7 flex items-center justify-center gap-2">
        <Link href={`/tenants/${tenantId}/subscription/modules`}>
          <Button iconStart={<ShoppingCart size={15} />}>مشاهده و خرید ماژول‌ها</Button>
        </Link>
        <Link href={`/tenants/${tenantId}`}>
          <Button variant="secondary">بازگشت</Button>
        </Link>
      </div>
    </div>
  );
}
