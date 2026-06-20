import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Alert } from '@/components/ui';
import { verifyPaymentAction } from '@/features/subscription/actions';
import { formatPriceTomanFromIRR } from '@/features/subscription/helpers';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';

type Params = { tenantId: string };
type Search = {
  payment_id?: string;
  Authority?: string;
  authority?: string;
  Status?: string;
  status?: string;
};

export default async function CallbackPage({
  params, searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const paymentId = sp.payment_id;
  const authority = sp.Authority || sp.authority || '';
  const status = sp.Status || sp.status || '';

  if (!paymentId) {
    redirect(`/tenants/${tenantId}/subscription?error=missing_params`);
  }

  // تأیید پرداخت با backend (سمت سرور به سرور با زرین‌پال صحبت می‌کنه)
  const result = await verifyPaymentAction(tenantId, paymentId, authority, status);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="max-w-2xl py-6">
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <XCircle size={48} className="text-[var(--danger)] mx-auto" />
            <h1 className="text-xl font-bold">خطا در تأیید پرداخت</h1>
            <Alert variant="danger">{result.message}</Alert>
            <p className="text-sm text-[var(--text-secondary)]">
              اگر مبلغ از حساب شما کسر شده باشد، طی ۷۲ ساعت آینده به‌صورت خودکار بازگشت داده می‌شود.
            </p>
            <div className="pt-4">
              <Link href={`/tenants/${tenantId}/subscription`}>
                <Button variant="outline" iconStart={<RefreshCw size={14} />}>بازگشت به اشتراک</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      </TenantModulePageContainer>
    );
  }

  const { payment, subscription } = result.data;

  if (payment.status === 'verified') {
    return (
      <TenantModulePageContainer>
      <div className="max-w-2xl py-6">
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <CheckCircle2 size={48} className="text-[var(--success)] mx-auto" />
            <h1 className="text-xl font-bold">پرداخت موفق</h1>
            <p className="text-sm">
              مبلغ {formatPriceTomanFromIRR(payment.amount_irr)} با موفقیت پرداخت شد.
            </p>
            {payment.gateway_ref_id && (
              <p className="text-xs text-[var(--text-tertiary)]">
                شماره پیگیری: <span className="font-mono" dir="ltr">{payment.gateway_ref_id}</span>
              </p>
            )}
            {subscription && (
              <Alert variant="success">
                اشتراک شما تا{' '}
                <strong>
                  {subscription.current_period_end
                    ? formatIsoJalali(subscription.current_period_end.slice(0,10))
                    : ''}
                </strong>{' '}
                فعال است.
              </Alert>
            )}
            <div className="pt-4 flex gap-2 justify-center">
              <Link href={`/tenants/${tenantId}`}>
                <Button>ورود به پیشخوان</Button>
              </Link>
              <Link href={`/tenants/${tenantId}/subscription`}>
                <Button variant="outline">مشاهده اشتراک</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      </TenantModulePageContainer>
    );
  }

  // failed
  return (
    <TenantModulePageContainer>
    <div className="max-w-2xl py-6">
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <XCircle size={48} className="text-[var(--danger)] mx-auto" />
          <h1 className="text-xl font-bold">پرداخت ناموفق</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {payment.failure_reason || 'پرداخت تأیید نشد.'}
          </p>
          <div className="pt-4">
            <Link href={`/tenants/${tenantId}/subscription`}>
              <Button>تلاش مجدد</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
