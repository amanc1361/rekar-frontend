import Link from 'next/link';
import { Plus, Wallet, Star } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { listCashBoxesAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = { params: Promise<{ tenantId: string }> };

export default async function CashBoxesPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listCashBoxesAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold">صندوق‌های فروشگاهی (POS)</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">مدیریت موجودی نقدی</p>
        </div>
        <Alert variant="danger">{result.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const items = result.data;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold">صندوق‌های فروشگاهی (POS)</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">مدیریت موجودی نقدی</p>
        </div>
        <Permitted permission="treasury:cash_box:create">
          <Link href={`/tenants/${tenantId}/treasury/pos/cash-boxes/new`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>افزودن صندوق</Button>
        </Link>
        </Permitted>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <Wallet size={36} className="mx-auto mb-3 text-[var(--text-tertiary)] opacity-40" />
          <h3 className="font-semibold mb-1">هنوز صندوقی ندارید</h3>
          <p className="text-sm text-[var(--text-tertiary)] mb-4">برای مدیریت موجودی نقدی، یک صندوق ایجاد کنید</p>
          <Permitted permission="treasury:cash_box:create">
          <Link href={`/tenants/${tenantId}/treasury/pos/cash-boxes/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>افزودن صندوق</Button>
          </Link>
        </Permitted>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((cb) => (
            <Link key={cb.id} href={`/tenants/${tenantId}/treasury/pos/cash-boxes/${cb.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)]">
                        <Wallet size={16} />
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{cb.name}</div>
                        <div className="font-mono text-[10px] text-[var(--text-tertiary)]">{cb.code}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {cb.is_default && <Badge variant="warning" size="sm"><Star size={10} className="me-1 inline" />پیش‌فرض</Badge>}
                      {!cb.is_active && <Badge variant="default" size="sm">غیرفعال</Badge>}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--text-tertiary)]">موجودی</div>
                    <div className="text-lg font-semibold tabular-nums text-emerald-600">
                      {formatNumber(cb.balance ?? 0)}
                      <span className="text-xs text-[var(--text-tertiary)] mx-1">{cb.currency_code}</span>
                    </div>
                    {cb.custodian_name && (
                      <div className="text-xs text-[var(--text-tertiary)] mt-1">مسئول: {cb.custodian_name}</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
    </TenantModulePageContainer>
  );
}
