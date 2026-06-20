import { listAdminPlansAction, listAdminModulesAction, listFeaturesAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { PlansManager } from './PlansManager';

export const metadata = { title: 'پلن‌ها و ماژول‌ها' };

export default async function AdminPlansPage() {
  const [plansR, modulesR, featuresR] = await Promise.all([
    listAdminPlansAction(),
    listAdminModulesAction(),
    listFeaturesAction(),
  ]);

  if (plansR.status === 'error') {
    return <Alert variant="danger">{plansR.message}</Alert>;
  }
  if (modulesR.status === 'error') {
    return <Alert variant="danger">{modulesR.message}</Alert>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">پلن‌ها و ماژول‌ها</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">
          مدیریت اشتراک‌های فروشی، ماژول‌های هر پلن، قیمت و تخفیف
        </p>
      </div>
      <PlansManager
        initialPlans={plansR.data ?? []}
        modules={modulesR.data ?? []}
        features={featuresR.status === 'success' ? featuresR.data : []}
      />
    </div>
  );
}
