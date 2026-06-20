import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listAssetsAction } from '@/features/fixedassets/actions';
import { Alert } from '@/components/ui';
import { CreateDisposalForm } from './CreateDisposalForm';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'واگذاری جدید' };

export default async function NewDisposalPage({ params }: Props) {
  const { tenantId } = await params;
  // فقط دارایی‌های قابل واگذاری (active، under_repair، idle)
  const assetsR = await listAssetsAction(tenantId, { per_page: 500 });

  if (assetsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{assetsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  // فقط آن‌هایی که disposed/written_off نیستند
  const eligibleAssets = (assetsR.data.data ?? []).filter(
    (a) => a.status !== 'disposed' && a.status !== 'written_off',
  );

  if (eligibleAssets.length === 0) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mt-1 mb-6">واگذاری جدید</h1>
        <Alert variant="warning">
          هیچ دارایی فعالی برای واگذاری وجود ندارد. ابتدا دارایی ثبت کنید.
        </Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">واگذاری دارایی</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        با ثبت واگذاری، سند حسابداری به‌طور خودکار صادر می‌شود
      </p>
      <CreateDisposalForm tenantId={tenantId} assets={eligibleAssets} />
    </TenantModulePageContainer>
  );
}
