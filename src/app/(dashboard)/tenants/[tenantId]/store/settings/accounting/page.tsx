import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listPostingSettingsAction } from '@/features/accounting/actions/posting';
import { PostingSettings } from '@/features/accounting/components/PostingSettings';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';

export const metadata = { title: 'تنظیمات حسابداری فروشگاه' };

/**
 * تنظیمات حسابداری فروشگاه = حساب‌های سند خودکار اسناد فروشگاه در موتور سند (همان تنظیم شرکت در
 * «حساب‌های سند خودکار» حسابداری، فقط اسناد STORE): افتتاحیه‌ی طرف حساب، فاکتور خرید/فروش، برگشت‌ها.
 */
export default async function StoreAccountingSettingsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [lines, perm] = await Promise.all([listPostingSettingsAction(tenantId), loadPermissions(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">تنظیمات حسابداری فروشگاه</h1>
      <p className="mb-5 mt-1 text-sm text-[var(--text-secondary)]">
        اسناد فروشگاه (افتتاحیه‌ی طرف حساب، فاکتور خرید و فروش، برگشت‌ها) با این حساب‌ها سند حسابداری می‌زنند. پیش‌فرض را سامانه تعیین کرده؛ در صورت نیاز حساب شرکت خودتان را بگذارید.
      </p>
      {lines.status === 'error'
        ? <Alert variant="danger">{lines.message}</Alert>
        : <PostingSettings tenantId={tenantId} lines={lines.data.filter((l) => l.document_type_code.startsWith('STORE_'))} canManage={hasPermission(perm, 'acc:posting:manage')} />}
    </TenantModulePageContainer>
  );
}
