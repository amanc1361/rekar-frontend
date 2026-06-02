import { RouteBreadcrumbs } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getAccountTreeAction } from '@/features/accounting/actions';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { CoaPageClient } from './CoaPageClient';
import { F2ShortcutLinkButton } from '@/components/keyboard/F2ShortcutLinkButton';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = {
  title: 'سرفصل های حسابداری',
};

export default async function CoaPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getAccountTreeAction(tenantId);

  return (
    <AccountingPageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1"> سرفصل های حسابداری</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            ساختار درختی سرفصل‌های حسابداری
          </p>
        </div>
        <F2ShortcutLinkButton href={`/tenants/${tenantId}/accounting/coa/new`} size="sm">
          افزودن سرفصل
        </F2ShortcutLinkButton>
      </div>

      {result.status === 'error' ? (
        <Alert variant="danger" title="خطا">
          {result.message ?? 'مشکلی در دریافت داده‌ها رخ داد'}
        </Alert>
      ) : (
        <CoaPageClient tenantId={tenantId} initialTree={result.data} />
      )}
    </AccountingPageContainer>
  );
}
