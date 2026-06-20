import { redirect } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Badge, Alert } from '@/components/ui';
import { getPaymentAction } from '@/features/subscription/actions';
import { paymentStatusLabel, paymentStatusColor, formatPriceTomanFromIRR } from '@/features/subscription/helpers';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';

type Params = { tenantId: string; id: string };

export default async function PaymentDetailPage({ params }: { params: Promise<Params> }) {
  const { tenantId, id } = await params;
  const result = await getPaymentAction(tenantId, id);

  if (result.status === 'error') {
    redirect(`/tenants/${tenantId}/subscription/payments?error=${encodeURIComponent(result.message)}`);
  }
  const p = result.data;

  return (
    <TenantModulePageContainer>
    <div className="max-w-2xl space-y-6">
      <div>
        <RouteBreadcrumbs tenantId={tenantId} />
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">جزئیات پرداخت</h1>
          <Badge variant={paymentStatusColor(p.status)} size="md">{paymentStatusLabel(p.status)}</Badge>
        </div>
      </div>

      {p.failure_reason && (
        <Alert variant="danger">{p.failure_reason}</Alert>
      )}

      <Card>
        <CardContent className="p-5 space-y-3">
          <Field label="مبلغ" value={formatPriceTomanFromIRR(p.amount_irr)} />
          <Field label="درگاه" value={p.gateway} />
          <Field label="شناسه ارجاع زرین‌پال" value={p.gateway_authority || '—'} mono />
          <Field label="شماره پیگیری" value={p.gateway_ref_id || '—'} mono />
          <Field label="شماره کارت" value={p.gateway_card_pan || '—'} mono />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-3">
          <Field label="زمان آغاز" value={formatIsoDateTimeJalali(p.initiated_at)} />
          <Field label="زمان پرداخت" value={p.paid_at ? formatIsoDateTimeJalali(p.paid_at) : '—'} />
          <Field label="زمان تأیید" value={p.verified_at ? formatIsoDateTimeJalali(p.verified_at) : '—'} />
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-[var(--text-secondary)]">{label}</span>
      <span className={mono ? 'font-mono' : ''} dir={mono ? 'ltr' : undefined}>{value}</span>
    </div>
  );
}
