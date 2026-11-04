import { Alert } from '@/components/ui';
import {
  listAdminModulesAction,
  listFeaturesAction,
  billingCatalogAction,
} from '@/features/platform-admin/actions';
import { ModulesWorkspace } from '@/features/platform-admin/components/ModulesWorkspace';

export const metadata = { title: 'ماژول‌ها و قابلیت‌ها' };

type Props = { searchParams: Promise<{ tab?: string }> };

export default async function AdminModulesPage({ searchParams }: Props) {
  const { tab } = await searchParams;
  const [modulesR, featuresR, catalogR] = await Promise.all([
    listAdminModulesAction(),
    listFeaturesAction(),
    billingCatalogAction(),
  ]);

  const error =
    modulesR.status === 'error'
      ? modulesR.message
      : featuresR.status === 'error'
        ? featuresR.message
        : catalogR.status === 'error' ? catalogR.message : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">ماژول‌ها و قابلیت‌ها</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">
          قیمت هر ماژول، و فعال یا غیرفعال‌کردن ماژول‌ها و زیرمجموعه‌ها برای همه‌ی شرکت‌ها
        </p>
      </div>

      {error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <ModulesWorkspace
          activeTab={tab === 'availability' ? 'availability' : 'pricing'}
          modules={modulesR.status === 'success' ? modulesR.data : []}
          features={featuresR.status === 'success' ? featuresR.data : []}
          priceModules={catalogR.status === 'success' ? catalogR.data.modules : []}
          periods={catalogR.status === 'success' ? catalogR.data.periods : []}
          vat={catalogR.status === 'success' ? catalogR.data.vat : { enabled: true, rate_percent: '10' }}
        />
      )}
    </div>
  );
}
