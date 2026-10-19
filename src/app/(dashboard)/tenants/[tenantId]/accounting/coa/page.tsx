import { RouteBreadcrumbs } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getAccountTreeAction } from '@/features/accounting/actions';
import { listTafsiliTypesAction } from '@/features/accounting/actions/tafsili';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { ChartOfAccountsWorkspace } from '@/features/accounting/components/ChartOfAccountsWorkspace';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = {
  title: 'سرفصل‌های حسابداری',
};

export default async function CoaPage({ params }: Props) {
  const { tenantId } = await params;
  const [tree, types] = await Promise.all([getAccountTreeAction(tenantId), listTafsiliTypesAction(tenantId)]);

  return (
    <AccountingPageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">سرفصل‌های حسابداری</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          گروه، کل، معین و تفصیلی — گروه‌ها ثابت‌اند؛ کل و معین را زیر والدشان تعریف کنید
        </p>
      </div>

      {tree.status === 'error' ? (
        <Alert variant="danger" title="خطا">
          {tree.message ?? 'مشکلی در دریافت داده‌ها رخ داد'}
        </Alert>
      ) : (
        <ChartOfAccountsWorkspace
          tenantId={tenantId}
          tree={tree.data}
          tafsiliTypes={types.status === 'success' ? types.data : []}
        />
      )}
    </AccountingPageContainer>
  );
}
