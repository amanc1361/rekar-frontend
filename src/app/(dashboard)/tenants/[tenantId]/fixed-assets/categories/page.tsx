import { Boxes } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCategoriesAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { CategoryActions } from './CategoryActions';
import type { DepreciationMethod } from '@/features/fixedassets/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'گروه‌های دارایی' };

const METHOD_LABEL: Record<DepreciationMethod, string> = {
  straight_line:        'خطی',
  declining:            'نزولی',
  units_of_production:  'واحد تولید',
};

export default async function CategoriesPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listCategoriesAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = result.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">گروه‌های دارایی</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            تعریف گروه‌بندی دارایی‌ها با سرفصل‌های پیش‌فرض و عمر مفید
          </p>
        </div>
        <CategoryActions tenantId={tenantId} hasItems={items.length > 0} />
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Boxes size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز گروهی تعریف نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              با دکمه «بارگذاری پیش‌فرض‌ها»، ۶ گروه استاندارد را به‌طور خودکار ایجاد کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">کد</th>
                <th className="text-right font-medium px-4 py-3">نام گروه</th>
                <th className="text-right font-medium px-4 py-3">سرفصل بهای تمام‌شده</th>
                <th className="text-right font-medium px-4 py-3">سرفصل استهلاک انباشته</th>
                <th className="text-center font-medium px-4 py-3">عمر مفید پیش‌فرض</th>
                <th className="text-center font-medium px-4 py-3">روش استهلاک</th>
                <th className="text-center font-medium px-4 py-3">تعداد دارایی</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id} className="border-t border-[var(--border-secondary)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">{c.code}</td>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    {c.cost_account_code || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    {c.accumulated_dep_account_code || '—'}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums">{toFa(c.default_useful_life_years)} سال</td>
                  <td className="px-4 py-3 text-center text-xs">{METHOD_LABEL[c.default_dep_method]}</td>
                  <td className="px-4 py-3 text-center tabular-nums">{toFa(c.asset_count)}</td>
                  <td className="px-4 py-3 text-center">
                    {c.is_active
                      ? <Badge variant="success" size="sm">فعال</Badge>
                      : <Badge variant="warning" size="sm">غیرفعال</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
