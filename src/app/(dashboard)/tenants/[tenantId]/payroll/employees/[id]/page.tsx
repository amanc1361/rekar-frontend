import Link from 'next/link';
import { ArrowRight, UserCircle2, Briefcase, CreditCard, Phone, Shield, FileText, Plus, Wallet } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getEmployeeAction, listDepartmentsAction, listPositionsAction,
  listContractsByEmployeeAction,
  listLoansAction,
} from '@/features/payroll/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { EmployeeDetailClient } from './EmployeeDetailClient';
import type { EmployeeStatus, ContractType } from '@/features/payroll/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'پرسنل' };

const STATUS_LABEL: Record<EmployeeStatus, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
  active:     { label: 'فعال',          variant: 'success' },
  inactive:   { label: 'غیرفعال',       variant: 'warning' },
  terminated: { label: 'پایان همکاری',  variant: 'danger' },
};

const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  permanent: 'دائم',
  temporary: 'موقت',
  project:   'پروژه‌ای',
  hourly:    'ساعتی',
};

const GENDER_LABEL: Record<string, string> = { male: 'مرد', female: 'زن' };
const MARITAL_LABEL: Record<string, string> = {
  single: 'مجرد', married: 'متأهل', divorced: 'مطلقه', widowed: 'بیوه',
};

export default async function EmployeeDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [empR, deptR, posR, contractsR, loansR] = await Promise.all([
    getEmployeeAction(tenantId, id),
    listDepartmentsAction(tenantId),
    listPositionsAction(tenantId),
    listContractsByEmployeeAction(tenantId, id),
    listLoansAction(tenantId, { employee_id: id, status: 'active' }),
  ]);

  if (empR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{empR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const e = empR.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <UserCircle2 size={22} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold">{e.full_name}</h1>
            <Badge variant={STATUS_LABEL[e.status].variant} size="sm">{STATUS_LABEL[e.status].label}</Badge>
            <Badge variant="default" size="sm">{e.personnel_code}</Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            کد ملی: <span dir="ltr" className="tabular-nums">{toFa(e.national_id)}</span>
            {e.position_title && <> • {e.position_title}</>}
            {e.department_name && <> • {e.department_name}</>}
          </p>
        </div>
        <EmployeeDetailClient
          tenantId={tenantId}
          employee={e}
          departments={deptR.status === 'success' ? deptR.data : []}
          positions={posR.status === 'success' ? posR.data : []}
        />
      </div>

      {e.status === 'terminated' && (
        <Alert variant="warning" className="mb-4">
          <strong>پایان همکاری ثبت شده:</strong> {e.termination_date ? formatDate(e.termination_date) : ''}
          {e.termination_reason && <> — {e.termination_reason}</>}
        </Alert>
      )}

      {/* احکام پرسنل */}
      <Card className="mb-4">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold flex items-center gap-2">
              <FileText size={15} /> احکام استخدام
            </h2>
            {e.status !== 'terminated' && (
              <Link href={`/tenants/${tenantId}/payroll/contracts/new?employee_id=${e.id}`}>
                <Button size="sm" variant="outline" iconStart={<Plus size={13} />}>حکم جدید</Button>
              </Link>
            )}
          </div>
          {contractsR.status === 'error' || (contractsR.status === 'success' && contractsR.data.length === 0) ? (
            <p className="text-sm text-[var(--text-tertiary)] text-center py-6">
              هنوز حکمی برای این پرسنل صادر نشده است
            </p>
          ) : contractsR.status === 'success' ? (
            <div className="rounded-md border border-[var(--border-secondary)] overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-3 py-2">شماره</th>
                    <th className="text-right font-medium px-3 py-2">نوع</th>
                    <th className="text-right font-medium px-3 py-2">تاریخ شروع</th>
                    <th className="text-end font-medium px-3 py-2">حقوق پایه</th>
                    <th className="text-end font-medium px-3 py-2">جمع مزایا</th>
                    <th className="text-center font-medium px-3 py-2">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {contractsR.data.map((c) => (
                    <tr key={c.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2 font-mono text-xs tabular-nums">
                        <Link
                          href={`/tenants/${tenantId}/payroll/contracts/${c.id}`}
                          className="text-[var(--brand-primary)] hover:underline"
                        >
                          {c.contract_no}
                        </Link>
                      </td>
                      <td className="px-3 py-2">{CONTRACT_TYPE_LABEL[c.contract_type]}</td>
                      <td className="px-3 py-2 text-[var(--text-tertiary)]">{formatDate(c.start_date)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(c.base_salary)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(c.total_monthly_allowances)}</td>
                      <td className="px-3 py-2 text-center">
                        {c.is_active
                          ? <Badge variant="success" size="sm">فعال</Badge>
                          : <Badge variant="warning" size="sm">غیرفعال</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* وام‌های فعال پرسنل */}
      {loansR.status === 'success' && loansR.data.data.length > 0 && (
        <Card className="mb-4">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold flex items-center gap-2">
                <Wallet size={15} /> وام‌های فعال
              </h2>
              <Link href={`/tenants/${tenantId}/payroll/loans/new?employee_id=${e.id}`}>
                <Button size="sm" variant="outline" iconStart={<Plus size={13} />}>وام جدید</Button>
              </Link>
            </div>
            <div className="rounded-md border border-[var(--border-secondary)] overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-3 py-2">شماره</th>
                    <th className="text-right font-medium px-3 py-2">شروع</th>
                    <th className="text-end font-medium px-3 py-2">قسط ماهانه</th>
                    <th className="text-center font-medium px-3 py-2">اقساط</th>
                    <th className="text-end font-medium px-3 py-2">مانده</th>
                  </tr>
                </thead>
                <tbody>
                  {loansR.data.data.map((l) => (
                    <tr key={l.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2 font-mono text-xs tabular-nums">
                        <Link
                          href={`/tenants/${tenantId}/payroll/loans/${l.id}`}
                          className="text-[var(--brand-primary)] hover:underline"
                        >
                          {l.loan_no}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[var(--text-tertiary)]">{formatDate(l.start_date)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(l.installment_amount)}</td>
                      <td className="px-3 py-2 text-center text-xs tabular-nums">
                        {toFa(l.paid_installments)} / {toFa(l.installment_count)}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums font-bold">{formatNumber(l.remaining_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* اطلاعات شخصی */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <UserCircle2 size={15} /> اطلاعات شخصی
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="نام پدر" value={e.father_name} />
              <Row label="جنسیت" value={e.gender ? GENDER_LABEL[e.gender] : '—'} />
              <Row label="تاریخ تولد" value={e.birth_date ? formatDate(e.birth_date) : '—'} />
              <Row label="وضعیت تأهل" value={e.marital_status ? MARITAL_LABEL[e.marital_status] : '—'} />
              <Row label="افراد تحت تکفل" value={toFa(e.dependent_count)} />
              <Row label="تعداد فرزندان" value={toFa(e.child_count)} />
            </dl>
          </CardContent>
        </Card>

        {/* اطلاعات شغلی */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Briefcase size={15} /> اطلاعات شغلی
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="تاریخ استخدام" value={formatDate(e.hire_date)} />
              <Row label="دپارتمان" value={e.department_name || '—'} />
              <Row label="سمت" value={e.position_title || '—'} />
              {e.termination_date && <Row label="تاریخ پایان همکاری" value={formatDate(e.termination_date)} />}
            </dl>
          </CardContent>
        </Card>

        {/* راه‌های ارتباطی */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Phone size={15} /> راه‌های ارتباطی
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="موبایل" value={e.phone ? toFa(e.phone) : '—'} ltr />
              <Row label="ایمیل" value={e.email || '—'} ltr={!!e.email} />
              <Row label="آدرس" value={e.address || '—'} />
            </dl>
          </CardContent>
        </Card>

        {/* اطلاعات بانکی */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <CreditCard size={15} /> اطلاعات بانکی
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="نام بانک" value={e.bank_name || '—'} />
              <Row label="شماره حساب" value={e.bank_account_no ? toFa(e.bank_account_no) : '—'} ltr />
              <Row label="شماره شبا" value={e.bank_sheba ? toFa(e.bank_sheba) : '—'} ltr />
            </dl>
          </CardContent>
        </Card>

        {/* بیمه و مالیات */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Shield size={15} /> بیمه و مالیات
            </h2>
            <dl className="space-y-2 text-sm">
              <Row label="شماره بیمه تأمین اجتماعی" value={e.insurance_no ? toFa(e.insurance_no) : '—'} ltr />
              <Row label="شماره پرونده مالیاتی" value={e.tax_file_no ? toFa(e.tax_file_no) : '—'} ltr />
            </dl>
          </CardContent>
        </Card>

        {e.notes && (
          <Card>
            <CardContent className="p-5">
              <h2 className="font-semibold mb-3">یادداشت</h2>
              <p className="text-sm">{e.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Link
          href={`/tenants/${tenantId}/payroll/employees`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست پرسنل
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}

function Row({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-secondary)] pb-1.5 last:border-0">
      <dt className="text-[var(--text-tertiary)] text-xs">{label}</dt>
      <dd dir={ltr ? 'ltr' : undefined} className={`font-medium text-end${ltr ? ' tabular-nums' : ''}`}>{value}</dd>
    </div>
  );
}
