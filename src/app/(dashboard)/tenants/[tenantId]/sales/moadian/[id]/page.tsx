import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Badge, Alert } from '@/components/ui';
import { ExternalLink } from 'lucide-react';
import { getSubmissionAction } from '@/features/moadian/actions';
import { moadianStatusLabel, moadianStatusColor } from '@/features/moadian/helpers';
import { InquireButton } from './InquireButton';
import { requirePermission } from '@/features/rbac/server/guard';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';

type Params = { tenantId: string; id: string };

export default async function SubmissionDetailPage({ params }: { params: Promise<Params> }) {
  const { tenantId, id } = await params;
  await requirePermission(tenantId, 'moadian:submit:read', `/tenants/${tenantId}`);
  const result = await getSubmissionAction(tenantId, id);
  if (result.status === 'error') {
    redirect(`/tenants/${tenantId}/sales/moadian?error=${encodeURIComponent(result.message)}`);
  }
  const s = result.data;

  return (
    <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">جزئیات ارسال</h1>
            <Badge variant={moadianStatusColor(s.status)} size="md">
              {moadianStatusLabel(s.status)}
            </Badge>
          </div>
        </div>

        {s.error_message && (
          <Alert variant="danger">
            <p className="font-semibold">{s.error_code || 'خطا'}</p>
            <p className="text-sm mt-1">{s.error_message}</p>
          </Alert>
        )}

        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold mb-2">اطلاعات شناسایی</h2>
            <Field label="INO (شناسه تولید شده)" value={s.ino} mono />
            <Field label="شماره مرجع (Reference Number)" value={s.reference_number || '—'} mono />
            <Field label="IRTAXID (شناسه یکتای سامانه)" value={s.irtaxid || '—'} mono />
            <Field
              label="صورتحساب فروش"
              value={
                <Link
                  href={`/tenants/${tenantId}/sales/documents/${s.sales_document_id}`}
                  className="text-[var(--brand-primary)] hover:underline flex items-center gap-1"
                >
                  <ExternalLink size={12} /> مشاهده سند فروش
                </Link>
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold mb-2">زمان‌بندی</h2>
            <Field
              label="ساخته شده"
              value={formatIsoDateTimeJalali(s.created_at)}
            />
            <Field
              label="ارسال شده"
              value={s.submitted_at ? formatIsoDateTimeJalali(s.submitted_at) : '—'}
            />
            <Field
              label="تأیید شده"
              value={s.confirmed_at ? formatIsoDateTimeJalali(s.confirmed_at) : '—'}
            />
          </CardContent>
        </Card>

        {(s.status === 'submitted' || s.status === 'pending') && s.reference_number && (
          <Card>
            <CardContent className="p-5">
              <h2 className="font-semibold mb-2">استعلام وضعیت</h2>
              <p className="text-sm text-[var(--text-muted)] mb-3">
                برای دریافت وضعیت نهایی این صورتحساب از سامانه، بر روی دکمه زیر کلیک کنید.
              </p>
              <InquireButton tenantId={tenantId} submissionId={s.id} />
            </CardContent>
          </Card>
        )}
      </div>
    </TenantModulePageContainer>
  );
}

function Field({
  label, value, mono,
}: {
  label: string; value: React.ReactNode; mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--border-secondary)] last:border-0">
      <span className="text-xs text-[var(--text-muted)]">{label}</span>
      <span className={mono ? 'font-mono text-sm' : 'text-sm'} dir={mono ? 'ltr' : undefined}>
        {value}
      </span>
    </div>
  );
}
