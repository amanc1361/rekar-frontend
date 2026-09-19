import { billingCatalogAction } from '@/features/platform-admin/actions';
import { BillingManager } from '@/features/platform-admin/components/BillingManager';

export const metadata = { title: 'قیمت‌گذاری ماژول‌ها' };

export default async function BillingPage() {
  const result = await billingCatalogAction();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">قیمت‌گذاری ماژول‌ها</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          قیمت هر ماژول و ضریب دوره‌ها. ضریب در دیتابیس است، پس تغییر تخفیف کمپین
          نیازی به استقرار مجدد ندارد.
        </p>
      </div>

      {result.status === 'error' ? (
        <div className="rounded-lg bg-[var(--danger)]/10 p-4 text-sm text-[var(--danger)]">
          {result.message}
        </div>
      ) : (
        <BillingManager
          modules={result.data.modules}
          periods={result.data.periods}
        />
      )}
    </div>
  );
}
