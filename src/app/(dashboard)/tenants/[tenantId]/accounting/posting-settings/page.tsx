import { RouteBreadcrumbs } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listPostingSettingsAction } from '@/features/accounting/actions/posting';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { PostingSettings } from '@/features/accounting/components/PostingSettings';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';

export const metadata = { title: 'حساب‌های سند خودکار' };

type Props = { params: Promise<{ tenantId: string }> };

export default async function PostingSettingsPage({ params }: Props) {
  const { tenantId } = await params;
  const [lines, perm] = await Promise.all([listPostingSettingsAction(tenantId), loadPermissions(tenantId)]);
  return (
    <AccountingPageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">حساب‌های سند خودکار</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          عملیات ماژول‌ها (فروش، خرید، خزانه و…) با این حساب‌ها سند حسابداری می‌زنند. پیش‌فرض را سامانه تعیین کرده؛ در صورت نیاز حساب شرکت خودتان را بگذارید.
        </p>
      </div>
      {lines.status === 'error' ? (
        <Alert variant="danger">{lines.message}</Alert>
      ) : (
        <PostingSettings tenantId={tenantId} lines={lines.data} canManage={hasPermission(perm, 'acc:posting:manage')} />
      )}
    </AccountingPageContainer>
  );
}
