import Link from 'next/link';
import { Plus, Building, AlertTriangle } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listAssetsAction, listCategoriesAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import type { AssetStatus } from '@/features/fixedassets/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'دارایی‌ها' };

const STATUS_LABEL: Record<AssetStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  active:       { label: 'فعال',          variant: 'success' },
  under_repair: { label: 'در حال تعمیر',   variant: 'warning' },
  idle:         { label: 'متوقف',          variant: 'default' },
  disposed:     { label: 'واگذار شده',     variant: 'danger' },
  written_off:  { label: 'معدوم شده',      variant: 'danger' },
};

export default async function AssetsListPage({ params }: Props) {
  const { tenantId } = await params;
  const [assetsR, catsR] = await Promise.all([
    listAssetsAction(tenantId, { per_page: 100 }),
    listCategoriesAction(tenantId),
  ]);

  if (assetsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{assetsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = assetsR.data.data ?? [];
  const noCategories = catsR.status === 'success' && catsR.data.length === 0;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">دارایی‌ها</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            مدیریت دارایی‌های ثابت — ثبت، استهلاک، تعمیرات، واگذاری
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/fixed-assets/assets/new`}>
          <Button iconStart={<Plus size={14} />} disabled={noCategories}>دارایی جدید</Button>
        </Link>
      </div>

      {noCategories && (
        <Alert variant="warning" className="mb-4">
          <div className="flex items-center justify-between gap-3">
            <span>برای ثبت دارایی، ابتدا باید گروه‌های دارایی تعریف کنید.</span>
            <Link href={`/tenants/${tenantId}/fixed-assets/categories`}>
              <Button variant="outline" size="sm">رفتن به گروه‌ها</Button>
            </Link>
          </div>
        </Alert>
      )}

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Building size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز دارایی ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              با دکمه «دارایی جدید» اولین دارایی شرکت را ثبت کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره</th>
                <th className="text-right font-medium px-4 py-3">نام دارایی</th>
                <th className="text-right font-medium px-4 py-3">گروه</th>
                <th className="text-right font-medium px-4 py-3">تاریخ خرید</th>
                <th className="text-end font-medium px-4 py-3">بهای تمام‌شده</th>
                <th className="text-end font-medium px-4 py-3">استهلاک انباشته</th>
                <th className="text-end font-medium px-4 py-3">ارزش دفتری</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/fixed-assets/assets/${a.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {a.asset_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{a.name}</div>
                    {a.serial_no && (
                      <div className="text-xs text-[var(--text-tertiary)] tabular-nums">SN: {toFa(a.serial_no)}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{a.category_name}</td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(a.purchase_date)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(a.acquisition_cost)}</td>
                  <td className="px-4 py-3 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(a.accumulated_depreciation)}</td>
                  <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(a.book_value)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS_LABEL[a.status].variant} size="sm">{STATUS_LABEL[a.status].label}</Badge>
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
