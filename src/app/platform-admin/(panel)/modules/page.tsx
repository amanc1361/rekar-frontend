import { listAdminModulesAction, listFeaturesAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { GlobalModulesManager } from '@/features/platform-admin/components/GlobalModulesManager';

export const metadata = { title: 'کنترل سراسری ماژول‌ها' };

export default async function AdminModulesPage() {
  const [modulesR, featuresR] = await Promise.all([
    listAdminModulesAction(),
    listFeaturesAction(),
  ]);

  const error =
    modulesR.status === 'error'
      ? modulesR.message
      : featuresR.status === 'error'
        ? featuresR.message
        : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">کنترل سراسری ماژول‌ها</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          فعال یا غیرفعال‌کردن ماژول‌ها و زیرمجموعه‌ها برای همه‌ی شرکت‌های ثبت‌شده به‌صورت یکجا
        </p>
      </div>

      {error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <GlobalModulesManager
          initialModules={modulesR.status === 'success' ? modulesR.data : []}
          initialFeatures={featuresR.status === 'success' ? featuresR.data : []}
        />
      )}
    </div>
  );
}
