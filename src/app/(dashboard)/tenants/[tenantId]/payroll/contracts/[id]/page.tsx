import Link from 'next/link';
import { ArrowRight, FileText, User, Calendar, Briefcase, DollarSign, Shield, Receipt } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getContractAction } from '@/features/payroll/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { ContractActions } from './ContractActions';
import type { ContractType } from '@/features/payroll/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'حکم استخدام' };

const TYPE_LABEL: Record<ContractType, string> = {
  permanent: 'دائم',
  temporary: 'موقت',
  project:   'پروژه‌ای',
  hourly:    'ساعتی',
};

export default async function ContractDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getContractAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const c = result.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <FileText size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold tabular-nums">{c.contract_no}</h1>
            <Badge variant="default" size="sm">{TYPE_LABEL[c.contract_type]}</Badge>
            {c.is_active
              ? <Badge variant="success" size="sm">فعال</Badge>
              : <Badge variant="warning" size="sm">غیرفعال</Badge>}
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            حکم استخدام{' '}
            <Link
              href={`/tenants/${tenantId}/payroll/employees/${c.employee_id}`}
              className="text-[var(--brand-primary)] hover:underline"
            >
              {c.employee_name}
            </Link>
            {' '} • <span className="tabular-nums">{c.employee_personnel_code}</span>
          </p>
        </div>
        <ContractActions tenantId={tenantId} contract={c} />
      </div>

      {!c.is_active && (
        <Alert variant="warning" className="mb-4">
          این حکم در حال حاضر غیرفعال است و در محاسبه فیش حقوقی استفاده نمی‌شود.
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <DollarSign size={13} /> حقوق پایه ماهانه
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(c.base_salary)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Receipt size={13} /> جمع کل مزایای ثابت
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(c.total_monthly_allowances)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">بدون حق اولاد و اضافه‌کار</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calendar size={13} /> دوره
            </div>
            <p className="font-semibold mt-1">{formatDate(c.start_date)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
              تا {c.end_date ? formatDate(c.end_date) : 'نامحدود'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* ساعات کار */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Briefcase size={15} /> ساعات و روزهای کار
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="نوع قرارداد" value={TYPE_LABEL[c.contract_type]} />
              <Row label="سمت" value={c.position_title || '—'} />
              <Row label="روزهای کاری ماه" value={`${toFa(c.working_days_per_month)} روز`} />
              <Row label="ساعات کاری روزانه" value={`${toFa(c.working_hours_per_day)} ساعت`} />
            </dl>
          </CardContent>
        </Card>

        {/* مزایا */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <DollarSign size={15} /> ریزه‌مزایای ماهانه
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="حقوق پایه" value={formatNumber(c.base_salary)} mono />
              <Row label="حق مسکن" value={formatNumber(c.housing_allowance)} mono />
              <Row label="بن خواروبار" value={formatNumber(c.food_allowance)} mono />
              <Row label="ایاب و ذهاب" value={formatNumber(c.transportation_allowance)} mono />
              <Row label="حق اولاد (هر فرزند)" value={formatNumber(c.child_allowance_per_child)} mono />
            </dl>
          </CardContent>
        </Card>

        {/* سایر مزایا */}
        {c.other_allowances.length > 0 && (
          <Card className="md:col-span-2">
            <CardContent className="p-5">
              <h2 className="font-semibold mb-3">سایر مزایای ثابت</h2>
              <table className="w-full text-sm">
                <thead className="text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="text-right font-medium pb-2">عنوان</th>
                    <th className="text-end font-medium pb-2">مبلغ (ریال)</th>
                  </tr>
                </thead>
                <tbody>
                  {c.other_allowances.map((o, idx) => (
                    <tr key={idx} className="border-t border-[var(--border-secondary)]">
                      <td className="py-2">{o.title}</td>
                      <td className="py-2 text-end tabular-nums">{formatNumber(o.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {/* بیمه و مالیات */}
        <Card className="md:col-span-2">
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Shield size={15} /> تنظیمات بیمه و مالیات
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="rounded-md border border-[var(--border-secondary)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">بیمه تأمین اجتماعی</span>
                  {c.insurance_includes
                    ? <Badge variant="success" size="sm">شامل</Badge>
                    : <Badge variant="warning" size="sm">معاف</Badge>}
                </div>
                <p className="text-xs text-[var(--text-tertiary)] mt-1">
                  {c.insurance_includes
                    ? 'سهم کارمند ۷٪ از حقوق کسر و سهم کارفرما ۲۰٪ + بیمه بیکاری ۳٪ به‌عنوان هزینه ثبت می‌شود.'
                    : 'بیمه برای این حکم محاسبه و کسر نمی‌شود.'}
                </p>
              </div>
              <div className="rounded-md border border-[var(--border-secondary)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">مالیات بر حقوق</span>
                  {c.tax_includes
                    ? <Badge variant="success" size="sm">شامل</Badge>
                    : <Badge variant="warning" size="sm">معاف</Badge>}
                </div>
                <p className="text-xs text-[var(--text-tertiary)] mt-1">
                  {c.tax_includes
                    ? 'مالیات طبق پلکان تنظیمات سال محاسبه و کسر می‌شود.'
                    : 'مالیات برای این حکم محاسبه و کسر نمی‌شود.'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {c.notes && (
          <Card className="md:col-span-2">
            <CardContent className="p-5">
              <h2 className="font-semibold mb-2">یادداشت</h2>
              <p className="text-sm">{c.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Link
          href={`/tenants/${tenantId}/payroll/contracts`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست احکام
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-secondary)] pb-1.5 last:border-0">
      <dt className="text-[var(--text-tertiary)] text-xs">{label}</dt>
      <dd className={`font-medium text-end ${mono ? 'tabular-nums' : ''}`}>{value}</dd>
    </div>
  );
}
