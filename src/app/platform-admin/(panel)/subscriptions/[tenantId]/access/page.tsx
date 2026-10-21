import { getTenantEntitlementsAction } from '@/features/platform-admin/actions';
import { AccessManager } from './AccessManager';
import { SubscriptionWorkspace } from '@/features/platform-admin/components/SubscriptionWorkspace';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export const metadata = { title: 'مدیریت دسترسی شرکت' };

type Props = { params: Promise<{ tenantId: string }> };

export default async function TenantAccessPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getTenantEntitlementsAction(tenantId);

  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      <Link
        href="/platform-admin/subscriptions"
        className="inline-flex items-center gap-1 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] mb-4"
      >
        <ChevronRight size={14} /> بازگشت به اشتراک‌ها
      </Link>
      <h1 className="text-xl font-bold text-[var(--text-primary)] mb-1">مدیریت دسترسی ماژول‌ها</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        تعیین کنید این شرکت چه ماژول‌ها و زیرمجموعه‌هایی را ببیند. موارد خاموش‌شده اصلاً برای کاربر نمایش داده نمی‌شوند.
      </p>

      <div className="mb-6">
        <SubscriptionWorkspace tenantId={tenantId} />
      </div>

      {result.status === 'error' ? (
        <div className="rounded-lg border border-[var(--danger,#dc2626)] bg-[var(--danger-bg,#fef2f2)] p-4 text-sm text-[var(--danger,#dc2626)]">
          {result.message}
        </div>
      ) : (
        <AccessManager tenantId={tenantId} initial={result.data} />
      )}
    </div>
  );
}
