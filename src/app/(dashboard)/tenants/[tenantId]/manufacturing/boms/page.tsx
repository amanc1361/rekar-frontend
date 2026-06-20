import Link from 'next/link';
import { Plus, Package } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listBOMsAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'فرمول‌های ساخت' };

export default async function BOMsPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listBOMsAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const boms = result.data.data ?? [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">فرمول‌های ساخت</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            تعریف ترکیب مواد اولیه و مقدار خروجی برای ساخت هر محصول
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/manufacturing/boms/new`}>
          <Button iconStart={<Plus size={14} />}>فرمول جدید</Button>
        </Link>
      </div>

      {boms.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Package size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز فرمول ساختی تعریف نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              فرمول ساخت (BOM) ترکیبی از مواد اولیه است که برای ساخت یک محصول لازم است.
            </p>
            <div className="mt-5">
              <Link href={`/tenants/${tenantId}/manufacturing/boms/new`}>
                <Button iconStart={<Plus size={14} />}>ایجاد اولین فرمول</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">کد</th>
                <th className="text-right font-medium px-4 py-3">نام فرمول</th>
                <th className="text-right font-medium px-4 py-3">محصول</th>
                <th className="text-right font-medium px-4 py-3">نسخه</th>
                <th className="text-end font-medium px-4 py-3">خروجی</th>
                <th className="text-end font-medium px-4 py-3">تعداد ماده</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {boms.map((b) => (
                <tr key={b.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/manufacturing/boms/${b.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {b.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium">{b.name}</td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    <span className="text-xs text-[var(--text-tertiary)] tabular-nums ms-1">{b.product_code}</span>
                    {b.product_name}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--text-tertiary)]">{toFa(b.version)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {formatNumber(b.output_quantity)} {b.output_unit}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">{toFa(b.items?.length ?? 0)}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {b.is_default && <Badge variant="info" size="sm">پیش‌فرض</Badge>}
                      {b.is_active ? (
                        <Badge variant="success" size="sm">فعال</Badge>
                      ) : (
                        <Badge variant="warning" size="sm">غیرفعال</Badge>
                      )}
                    </div>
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
