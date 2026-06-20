import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPriceListsAction, listCouponsAction } from '@/features/pricing/actions';
import { Alert, Card, CardContent, Button, Badge } from '@/components/ui';
import Link from 'next/link';
import { Tags, Ticket, ArrowRight, Plus, ListChecks, Percent, Clock } from 'lucide-react';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'قیمت‌گذاری و تخفیف' };

export default async function PricingHubPage({ params }: Props) {
  const { tenantId } = await params;
  const [plR, coupR] = await Promise.all([
    listPriceListsAction(tenantId),
    listCouponsAction(tenantId),
  ]);

  if (plR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{plR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const priceLists = plR.data;
  const coupons = coupR.status === 'success' ? coupR.data : [];

  const today = new Date().toISOString().slice(0, 10);
  const activeCoupons = coupons.filter((c) =>
    c.is_active && c.valid_from <= today && c.valid_to >= today
  );
  const expiredCoupons = coupons.filter((c) => c.valid_to < today);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between mt-1 mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            قیمت‌گذاری و تخفیف
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            لیست قیمت per مشتری، تخفیف کل سند و کوپن‌های تخفیف
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]">
                <Tags size={14} />
              </div>
              <Badge variant="default" size="sm">
                {toFa(priceLists.filter((p) => p.is_active).length)} فعال
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">لیست قیمت</p>
            <p className="text-xl font-bold tabular-nums mt-1">{toFa(priceLists.length)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]">
                <Ticket size={14} />
              </div>
              <Badge variant="success" size="sm">معتبر</Badge>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">کوپن فعال</p>
            <p className="text-xl font-bold tabular-nums mt-1">{toFa(activeCoupons.length)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--warning-bg,#fef3c7)] text-[var(--warning,#92400e)]">
                <Clock size={14} />
              </div>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">کوپن منقضی</p>
            <p className="text-xl font-bold tabular-nums mt-1">{toFa(expiredCoupons.length)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]">
                <Percent size={14} />
              </div>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">مجموع استفاده</p>
            <p className="text-xl font-bold tabular-nums mt-1">
              {toFa(coupons.reduce((s, c) => s + c.current_usage_count, 0))}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
        <Link href={`/tenants/${tenantId}/sales/pricing/lists`}>
          <Card className="hover:bg-[var(--bg-secondary)]/30 transition-colors cursor-pointer h-full">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-md bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]">
                <Tags size={18} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">لیست‌های قیمت</p>
                <p className="text-xs text-[var(--text-tertiary)]">
                  قیمت‌های متفاوت برای مشتریان مختلف (B2B، عمده، خرده، VIP)
                </p>
              </div>
              <ArrowRight size={14} className="text-[var(--text-tertiary)]" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/tenants/${tenantId}/sales/pricing/coupons`}>
          <Card className="hover:bg-[var(--bg-secondary)]/30 transition-colors cursor-pointer h-full">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-md bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]">
                <Ticket size={18} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">کوپن‌های تخفیف</p>
                <p className="text-xs text-[var(--text-tertiary)]">
                  کدهای تخفیف با اعتبار زمانی، حداقل/حداکثر مبلغ و سقف استفاده
                </p>
              </div>
              <ArrowRight size={14} className="text-[var(--text-tertiary)]" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Price Lists */}
      {priceLists.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <ListChecks size={14} />
                لیست‌های قیمت
              </h3>
              <Link href={`/tenants/${tenantId}/sales/pricing/lists/new`}>
                <Button variant="ghost" size="sm" iconStart={<Plus size={11} />}>
                  جدید
                </Button>
              </Link>
            </div>

            <div className="space-y-1">
              {priceLists.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  href={`/tenants/${tenantId}/sales/pricing/lists/${p.id}/edit`}
                  className="flex items-center gap-3 p-2 rounded-md hover:bg-[var(--bg-secondary)]/40 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      {p.is_default && <Badge variant="info" size="sm">پیش‌فرض</Badge>}
                      {!p.is_active && <Badge variant="default" size="sm">غیرفعال</Badge>}
                    </div>
                    {p.description && (
                      <p className="text-xs text-[var(--text-tertiary)] truncate mt-0.5">{p.description}</p>
                    )}
                  </div>
                  <Badge variant="default" size="sm">{toFa(p.item_count)} محصول</Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </TenantModulePageContainer>
  );
}
