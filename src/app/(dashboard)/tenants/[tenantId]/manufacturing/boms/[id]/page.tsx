import Link from 'next/link';
import { BOMPublicationPanel } from '@/features/manufacturing/components/BOMPublicationPanel';
import { Package, ArrowRight, Trash2 } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getBOMAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { DeleteBOMButton } from './DeleteBOMButton';
import { BOMExplodeViewer } from '@/features/manufacturing/components/BOMExplodeViewer';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { MaterialAvailabilityChecker } from '@/features/manufacturing/components/MaterialAvailabilityChecker';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'فرمول ساخت' };

export default async function BOMDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [result, whs] = await Promise.all([getBOMAction(tenantId, id), listWarehousesAction(tenantId)]);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const b = result.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{b.name}</h1>
            <Badge variant="default" size="sm">{b.code}</Badge>
            {b.is_default && <Badge variant="info" size="sm">پیش‌فرض</Badge>}
            {b.is_active ? (
              <Badge variant="success" size="sm">فعال</Badge>
            ) : (
              <Badge variant="warning" size="sm">غیرفعال</Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            نسخه {toFa(b.version)}
            {b.description && ` • ${b.description}`}
          </p>
        </div>
        {!b.published_at && <DeleteBOMButton tenantId={tenantId} id={b.id} />}
      </div>

      <BOMPublicationPanel tenantId={tenantId} bom={b} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">محصول هدف</p>
            <p className="font-semibold mt-1">{b.product_name}</p>
            <p className="text-xs text-[var(--text-tertiary)] tabular-nums mt-0.5">{b.product_code}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">خروجی هر اجرا</p>
            <p className="font-semibold tabular-nums mt-1">
              {formatNumber(b.output_quantity)} {b.output_unit}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">تعداد مواد</p>
            <p className="font-semibold tabular-nums mt-1">{toFa(b.items.length)} ماده اولیه</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-secondary)]">
            <h2 className="font-semibold flex items-center gap-2">
              <Package size={15} />
              مواد اولیه
            </h2>
          </div>
          {b.items.length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-[var(--text-tertiary)]">
              ماده‌ای تعریف نشده است
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                <tr>
                  <th className="text-right font-medium px-4 py-2 w-12">#</th>
                  <th className="text-right font-medium px-4 py-2">ماده</th>
                  <th className="text-end font-medium px-4 py-2">مقدار</th>
                  <th className="text-end font-medium px-4 py-2">ضایعات</th>
                  <th className="text-right font-medium px-4 py-2">یادداشت</th>
                </tr>
              </thead>
              <tbody>
                {b.items.map((it, idx) => (
                  <tr key={it.id} className="border-t border-[var(--border-secondary)]">
                    <td className="px-4 py-2.5 text-[var(--text-tertiary)] tabular-nums">{toFa(idx + 1)}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{it.component_name}</div>
                      <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{it.component_code}</div>
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">
                      {formatNumber(it.quantity)} {it.unit}
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">
                      {Number(it.wastage_percent) > 0 ? `${toFa(it.wastage_percent)}٪` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-tertiary)]">{it.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {b.notes && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)] mb-1">یادداشت</p>
            <p className="text-sm">{b.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-6">
        <BOMExplodeViewer tenantId={tenantId} bomId={b.id} />
      </div>

      <div className="mt-6">
        <MaterialAvailabilityChecker tenantId={tenantId} bomId={b.id} warehouses={whs.status === 'success' ? whs.data.filter((w) => w.is_active).map((w) => ({ id: w.id, name: w.name })) : []} />
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Link
          href={`/tenants/${tenantId}/manufacturing/boms`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست فرمول‌ها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}
