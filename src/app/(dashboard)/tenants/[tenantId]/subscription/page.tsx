import Link from 'next/link';
import { AutoRenewToggle } from '@/features/subscription/components/AutoRenewToggle';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Badge, Alert, Button } from '@/components/ui';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';
import { Calendar, CheckCircle2, AlertCircle, History, Sparkles } from 'lucide-react';
import {
  getMySubscriptionAction, listMyPaymentsAction, moduleStatusAction,
} from '@/features/subscription/actions';
import {
  subscriptionStatusLabel, subscriptionStatusColor,
  formatPriceTomanFromIRR,
} from '@/features/subscription/helpers';
import { PlanCard } from '@/features/subscription/components/PlanCard';

type Params = { tenantId: string };

export default async function SubscriptionPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  const [subResult, paymentsResult, statusResult] = await Promise.all([
    getMySubscriptionAction(tenantId),
    listMyPaymentsAction(tenantId, { per_page: 5 }),
    moduleStatusAction(tenantId),
  ]);

  // ردیف اشتراک قدیمی (پلنی) برای شرکت‌های قدیمی‌تر وجود ندارد؛ وضعیت از مدل ماژولی (moduleStatus) نمایش داده می‌شود
  const sub = subResult.status === 'success' ? subResult.data : null;
  const mod = statusResult.status === 'success' ? statusResult.data : null;
  const payments = paymentsResult.status === 'success' ? paymentsResult.data.data : [];

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold">
          اشتراک
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          مدیریت اشتراک، خرید پلن جدید و مشاهده تاریخچه پرداخت‌ها
        </p>
      </div>

      {/* وضعیت فعلی */}
      {sub ? (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <h2 className="text-lg font-semibold">وضعیت اشتراک شما</h2>
                  <Badge variant={subscriptionStatusColor(sub.status)} size="md">
                    {subscriptionStatusLabel(sub.status)}
                  </Badge>
                </div>

                {sub.plan ? (
                  <p className="text-sm">
                    پلن فعال: <span className="font-semibold">{sub.plan.name}</span> ({formatPriceTomanFromIRR(sub.plan.price_irr)} در ماه)
                  </p>
                ) : sub.status === 'trial' ? (
                  <p className="text-sm text-[var(--text-secondary)]">
                    در دوره آزمایشی ۱۵ روزه هستید — پس از پایان، باید یکی از پلن‌ها را خریداری کنید.
                  </p>
                ) : (
                  <p className="text-sm text-[var(--text-secondary)]">پلن فعالی ندارید.</p>
                )}

                {sub.is_active && sub.days_remaining > 0 && (
                  <p className="text-sm text-[var(--text-secondary)] mt-2 flex items-center gap-2">
                    <Calendar size={14} />
                    <span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {sub.days_remaining} روز
                      </span>{' '}
                      تا پایان اشتراک باقی مانده
                    </span>
                  </p>
                )}

                {!sub.is_active && (
                  <Alert variant="danger" className="mt-3">
                    اشتراک شما منقضی شده است. برای ادامه استفاده، یکی از پلن‌ها را خریداری کنید.
                  </Alert>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-lg font-semibold">وضعیت اشتراک شما</h2>
              {mod && (
                <Badge variant={mod.is_trial ? 'info' : mod.active_modules > 0 ? 'success' : 'danger'} size="md">
                  {mod.is_trial ? 'دوره‌ی آزمایشی' : mod.active_modules > 0 ? 'فعال' : 'بدون ماژول فعال'}
                </Badge>
              )}
            </div>
            {mod ? (
              <div className="space-y-2 text-sm text-[var(--text-secondary)]">
                <p>
                  ماژول‌های فعال: <span className="font-semibold text-[var(--text-primary)]">{mod.active_modules.toLocaleString('fa-IR')}</span>
                </p>
                {mod.days_left !== null && mod.days_left > 0 && (
                  <p className="flex items-center gap-2">
                    <Calendar size={14} />
                    <span>
                      <span className="font-semibold text-[var(--text-primary)]">{mod.days_left.toLocaleString('fa-IR')} روز</span>{' '}
                      تا پایان {mod.is_trial ? 'دوره‌ی آزمایشی' : 'اشتراک'} باقی مانده
                      {mod.expires_at && <> ({formatIsoJalali(mod.expires_at.slice(0, 10))})</>}
                    </span>
                  </p>
                )}
                {mod.active_modules === 0 && (
                  <Alert variant="danger" className="mt-3">ماژول فعالی ندارید. برای ادامه‌ی استفاده، ماژول‌های لازم را خریداری کنید.</Alert>
                )}
              </div>
            ) : (
              <Alert variant="danger">{subResult.status === 'error' ? subResult.message : 'وضعیت اشتراک در دسترس نیست'}</Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* پلن‌ها */}
      <AutoRenewToggle
        tenantId={tenantId}
        initial={statusResult.status === 'success' ? statusResult.data.auto_renew : false}
      />

      {/* فروش ماژولی است: هر ماژول جدا خریداری می‌شود، نه در قالب بسته */}
      <Card>
        <CardContent className="p-6">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
            <Sparkles size={18} className="text-[var(--color-brand-500)]" />
            ماژول‌های ریکار
          </h2>
          <p className="mb-4 text-sm text-[var(--text-secondary)]">
            فقط آنچه لازم دارید بخرید — انبار، فروش، تولید، حقوق و بقیه، هر کدام جدا.
          </p>
          <Link href={`/tenants/${tenantId}/subscription/modules`}>
            <Button>مشاهده و خرید ماژول‌ها</Button>
          </Link>
        </CardContent>
      </Card>

      {/* تاریخچه پرداخت‌ها */}
      {payments.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="px-6 py-4 border-b border-[var(--border-primary)] flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <History size={16} />
                آخرین پرداخت‌ها
              </h2>
              <Link
                href={`/tenants/${tenantId}/subscription/payments`}
                className="text-sm text-[var(--color-brand-600)] hover:underline"
              >
                مشاهده همه ←
              </Link>
            </div>
            <div className="divide-y divide-[var(--border-secondary)]">
              {payments.map((p) => (
                <Link
                  key={p.id}
                  href={`/tenants/${tenantId}/subscription/payments/${p.id}`}
                  className="block px-6 py-3 hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{formatPriceTomanFromIRR(p.amount_irr)}</p>
                      <p className="text-xs text-[var(--text-tertiary)] mt-1">
                        {formatIsoDateTimeJalali(p.initiated_at)}
                      </p>
                    </div>
                    <div className="text-left">
                      {p.status === 'verified' ? (
                        <CheckCircle2 size={18} className="text-[var(--success)]" />
                      ) : p.status === 'failed' ? (
                        <AlertCircle size={18} className="text-[var(--danger)]" />
                      ) : (
                        <span className="text-xs text-[var(--text-tertiary)]">
                          {p.status === 'pending' ? 'در انتظار' :
                           p.status === 'redirected' ? 'در درگاه' : p.status}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
    </TenantModulePageContainer>
  );
}
