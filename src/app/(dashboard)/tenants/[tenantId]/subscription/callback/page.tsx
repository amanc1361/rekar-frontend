import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Alert } from '@/components/ui';
import { verifyPaymentAction, verifyModulePurchaseAction } from '@/features/subscription/actions';
import type { VerifyPaymentResult } from '@/types/api';
import { formatPriceTomanFromIRR } from '@/features/subscription/helpers';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';

type Params = { tenantId: string };
type Search = {
  payment_id?: string;
 trackId?: string;
 success?: string;
  kind?: string;
  Authority?: string;
  authority?: string;
  Token?: string;
  token?: string;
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
  const authority = sp.Authority || sp.authority || sp.Token || sp.token || sp.trackId || '';
  const status = sp.trackId ? (sp.success ?? '') : (sp.Status || sp.status || '');

  if (!paymentId) {
    redirect(`/tenants/${tenantId}/subscription?error=missing_params`);
  }

  // تأیید پرداخت با backend؛ درگاه با نوع ذخیره‌شده‌ی پرداخت انتخاب می‌شود.
  // kind=modules یعنی خرید ماژولی — مسیر تأییدش جداست چون سبد ماژول را
  // فعال می‌کند نه یک پلن.
  const result =
    sp.kind === 'modules'
      ? await verifyModulePurchaseAction(tenantId, paymentId, authority)
      : await verifyPaymentAction(tenantId, paymentId, authority, status);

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
              اگر مبلغ از حساب شما کسر شده است، پیش از پرداخت دوباره وضعیت را بررسی کنید. اگر اشتراک فعال نشد، شماره پیگیری را به پشتیبانی بدهید.
            </p>
            <div className="pt-4 flex flex-wrap justify-center gap-2">
              <form action={`/tenants/${tenantId}/subscription/callback`} method="get">
                <input type="hidden" name="payment_id" value={paymentId} />
                <input type="hidden" name="Authority" value={authority} />
                <input type="hidden" name="Status" value={status} />
                {sp.kind === 'modules' && <input type="hidden" name="kind" value="modules" />}
                <Button type="submit" iconStart={<RefreshCw size={14} />}>بررسی دوباره پرداخت</Button>
              </form>
              <Link href={`/tenants/${tenantId}/subscription`}>
                <Button variant="outline">بازگشت به اشتراک</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      </TenantModulePageContainer>
    );
  }

  // خرید ماژولی: پاسخ فقط activated دارد و ماژول‌ها همان لحظه فعال
  // شده‌اند، پس مستقیم به فهرست ماژول‌ها برمی‌گردیم.
  if (sp.kind === 'modules') {
    redirect(`/tenants/${tenantId}/subscription/modules?activated=1`);
  }

  const { payment, subscription } = result.data as VerifyPaymentResult;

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
