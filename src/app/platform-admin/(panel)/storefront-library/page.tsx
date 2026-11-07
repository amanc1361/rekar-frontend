import { Alert } from '@/components/ui';
import { getStorefrontCatalogAction } from '@/features/platform-admin/storefront-library/actions';
import { StorefrontLibraryManager } from './StorefrontLibraryManager';

export const metadata = { title: 'کتابخانه فروشگاه‌ساز' };

export default async function StorefrontLibraryPage() {
  const result = await getStorefrontCatalogAction();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">کتابخانه فروشگاه‌ساز</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">قالب و ماژول را ابتدا به‌صورت پیش‌نویس ثبت کنید؛ فقط نسخه منتشرشده برای فروشگاه‌ها قابل نصب است.</p>
      </div>
      {result.status === 'error' ? <Alert variant="danger">{result.message}</Alert> : <StorefrontLibraryManager initial={result.data} />}
    </div>
  );
}
