import { Alert } from '@/components/ui';
import { getTaxCatalogStatusAction } from '@/features/platform-admin/tax-catalog/actions';
import { TaxCatalogManager } from '@/features/platform-admin/tax-catalog/TaxCatalogManager';

export const metadata = { title: 'کاتالوگ رسمی شناسه کالا و خدمت' };

export default async function TaxCatalogPage() {
  const result = await getTaxCatalogStatusAction();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">کاتالوگ رسمی شناسه کالا و خدمت</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">مدیریت منبع سراسری شناسه‌های مالیاتی مورد استفاده تمام شرکت‌های ریکار</p>
      </div>
      {result.status === 'error' ? <Alert variant="danger">{result.message}</Alert> : <TaxCatalogManager initial={result.data} />}
    </div>
  );
}
