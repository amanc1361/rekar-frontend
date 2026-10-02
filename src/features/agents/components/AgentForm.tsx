'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Briefcase, Percent, MapPin, Users as UsersIcon, CheckCircle2 } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { createAgentAction, updateAgentAction } from '@/features/agents/actions';
import type { CreateAgentInput } from '@/features/agents/api';
import {
  AGENT_TYPE_LABELS, COMMISSION_TYPE_LABELS, COMMISSION_BASE_LABELS,
} from '@/features/agents/helpers';
import { cn } from '@/lib/utils';
import type { SalesAgent, AgentType, CommissionType, CommissionBase, AgentStatus } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  initial?: SalesAgent;
};

export function AgentForm({ tenantId, mode, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState(initial?.code ?? '');
  const [fullName, setFullName] = useState(initial?.full_name ?? '');
  const [agentType, setAgentType] = useState<AgentType>(initial?.agent_type ?? 'sales_rep');
  const [nationalCode, setNationalCode] = useState(initial?.national_code ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [territory, setTerritory] = useState(initial?.territory ?? '');
  const [canIssueInvoices, setCanIssueInvoices] = useState(initial?.can_issue_invoices ?? false);
  const [visitAllowancePerDay, setVisitAllowancePerDay] = useState(initial?.visit_allowance_per_day ?? '');
  const [defaultCommissionType, setDefaultCommissionType] = useState<CommissionType>(
    initial?.default_commission_type ?? '',
  );
  const [defaultCommissionRate, setDefaultCommissionRate] = useState(initial?.default_commission_rate ?? '');
  const [defaultFixedPerInvoice, setDefaultFixedPerInvoice] = useState(initial?.default_fixed_per_invoice ?? '');
  const [defaultCommissionBase, setDefaultCommissionBase] = useState<CommissionBase>(
    initial?.default_commission_base ?? 'net',
  );
  const [marketerValidityMonths, setMarketerValidityMonths] = useState(
    initial?.marketer_validity_months?.toString() ?? '',
  );
  const [status, setStatus] = useState<AgentStatus>(initial?.status ?? 'active');
  const [hireDate, setHireDate] = useState(initial?.hire_date ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const isVisitor = agentType === 'visitor';
  const isMarketer = agentType === 'marketer';
  const showCanIssue = isVisitor;
  const showValidityMonths = isMarketer;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!code.trim()) { setError('کد agent الزامی است'); return; }
    if (!fullName.trim()) { setError('نام الزامی است'); return; }

    // اعتبار کمیسیون: اگر type ست شده، نیاز به مقادیر دارد
    if (defaultCommissionType === 'percentage' && !defaultCommissionRate) {
      setError('برای نوع درصدی، درصد کمیسیون الزامی است'); return;
    }
    if (defaultCommissionType === 'fixed' && !defaultFixedPerInvoice) {
      setError('برای نوع ثابت، مبلغ ثابت الزامی است'); return;
    }
    if (defaultCommissionType === 'mixed' && (!defaultCommissionRate || !defaultFixedPerInvoice)) {
      setError('برای نوع ترکیبی، هم درصد و هم مبلغ ثابت لازم است'); return;
    }

    const input: CreateAgentInput = {
      code: code.trim(),
      full_name: fullName.trim(),
      agent_type: agentType,
      national_code: nationalCode.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      territory: territory.trim(),
      can_issue_invoices: isMarketer ? false : canIssueInvoices,
      visit_allowance_per_day: isVisitor && visitAllowancePerDay ? visitAllowancePerDay : null,
      default_commission_type: defaultCommissionType,
      default_commission_rate: defaultCommissionRate ? defaultCommissionRate : null,
      default_fixed_per_invoice: defaultFixedPerInvoice ? defaultFixedPerInvoice : null,
      default_commission_base: defaultCommissionBase,
      marketer_validity_months: isMarketer && marketerValidityMonths
        ? parseInt(marketerValidityMonths, 10)
        : null,
      status,
      hire_date: hireDate || undefined,
      notes: notes.trim(),
    };

    startTransition(async () => {
      const result = mode === 'create'
        ? await createAgentAction(tenantId, input)
        : await updateAgentAction(tenantId, initial!.id, input);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/agents/list`);
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* Type selector — به‌صورت چیپ بزرگ‌تر برای انتخاب آسان */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Briefcase size={14} />
            نوع agent
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {(['sales_rep', 'visitor', 'marketer'] as AgentType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setAgentType(t)}
                disabled={mode === 'edit'}
                aria-pressed={agentType === t}
                className={cn(
                  'relative min-h-20 overflow-hidden rounded-md border-2 p-3 pe-10 text-sm text-start transition-all disabled:opacity-60',
                  'focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]/20',
                  agentType === t
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                )}
              >
                {agentType === t && (
                  <>
                    <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                    <CheckCircle2
                      size={18}
                      className="absolute end-3 top-3 text-[var(--color-brand-500)]"
                      aria-hidden="true"
                    />
                  </>
                )}
                <div className="font-semibold">{AGENT_TYPE_LABELS[t]}</div>
                <div
                  className={cn(
                    'text-xs mt-1',
                    agentType === t ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]',
                  )}
                >
                  {t === 'sales_rep' && 'فاکتور صادر می‌کند و کمیسیون می‌گیرد'}
                  {t === 'visitor' && 'سفارش می‌گیرد یا فاکتور صادر می‌کند'}
                  {t === 'marketer' && 'مشتری معرفی می‌کند'}
                </div>
              </button>
            ))}
          </div>
          {mode === 'edit' && (
            <p className="text-xs text-[var(--text-tertiary)]">
              ⓘ نوع agent پس از ایجاد قابل تغییر نیست.
            </p>
          )}
        </CardContent>
      </Card>

      {/* اطلاعات اصلی */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <UsersIcon size={14} />
            اطلاعات شخصی
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="کد" required>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="مثلاً AG001"
                dir="ltr"
                disabled={mode === 'edit'}
                className="font-mono tabular-nums"
              />
            </FormField>
            <FormField label="نام و نام خانوادگی" required>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </FormField>
            <FormField label="کد ملی">
              <Input value={nationalCode} onChange={(e) => setNationalCode(e.target.value)} dir="ltr" />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="تلفن همراه">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" placeholder="0912..." />
            </FormField>
            <FormField label="ایمیل">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                dir="ltr"
                placeholder="example@..."
              />
            </FormField>
            <FormField label="تاریخ استخدام">
              <JalaliDateInput value={hireDate} onChange={(isoDate) => setHireDate(isoDate)} />
            </FormField>
          </div>

          <FormField label="آدرس">
            <Input value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      {/* تنظیمات مخصوص نوع */}
      {(isVisitor || isMarketer) && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <MapPin size={14} />
              تنظیمات مخصوص {AGENT_TYPE_LABELS[agentType]}
            </h2>

            {isVisitor && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <FormField label="منطقه فعالیت">
                    <Input
                      value={territory}
                      onChange={(e) => setTerritory(e.target.value)}
                      placeholder="مثلاً غرب تهران"
                    />
                  </FormField>
                  <FormField label="حق ویزیت روزانه (ریال)">
                    <MoneyInput
                      value={visitAllowancePerDay}
                      onChange={setVisitAllowancePerDay}
                      placeholder="0"
                    />
                  </FormField>
                </div>
                <label className="flex items-start gap-2 p-3 rounded-md border border-[var(--border-primary)] cursor-pointer hover:bg-[var(--bg-secondary)]/30">
                  <input
                    type="checkbox"
                    checked={canIssueInvoices}
                    onChange={(e) => setCanIssueInvoices(e.target.checked)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-medium">اجازه صدور فاکتور</div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      اگر فعال شود، این ویزیتور می‌تواند مستقیماً فاکتور صادر کند. در غیر این صورت فقط سفارش می‌گیرد.
                    </div>
                  </div>
                </label>
              </>
            )}

            {isMarketer && (
              <FormField label="دوره اعتبار ارجاع (ماه)">
                <Input
                  type="number"
                  min={1}
                  max={120}
                  value={marketerValidityMonths}
                  onChange={(e) => setMarketerValidityMonths(e.target.value)}
                  placeholder="مثلاً 6"
                  dir="ltr"
                />
                <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                  مشتری معرفی‌شده برای این مدت زمان به این بازاریاب نسبت داده می‌شود و کمیسیون فروش‌های آن مدت محاسبه می‌گردد.
                </p>
              </FormField>
            )}
          </CardContent>
        </Card>
      )}

      {/* تنظیمات کمیسیون پیش‌فرض */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Percent size={14} />
              تنظیمات کمیسیون پیش‌فرض
            </h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              این مقادیر هنگامی استفاده می‌شوند که قاعده خاصی (rule) برای محصول/دسته/مشتری تعریف نشده باشد.
            </p>
          </div>

          <FormField label="روش محاسبه">
            <select
              value={defaultCommissionType}
              onChange={(e) => setDefaultCommissionType(e.target.value as CommissionType)}
              className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="">— انتخاب کنید —</option>
              <option value="percentage">{COMMISSION_TYPE_LABELS.percentage}</option>
              <option value="fixed">{COMMISSION_TYPE_LABELS.fixed}</option>
              <option value="mixed">{COMMISSION_TYPE_LABELS.mixed}</option>
            </select>
          </FormField>

          {defaultCommissionType && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(defaultCommissionType === 'percentage' || defaultCommissionType === 'mixed') && (
                <FormField label="درصد (0-100)">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={defaultCommissionRate}
                    onChange={(e) => setDefaultCommissionRate(e.target.value)}
                    placeholder="مثلاً 5"
                    dir="ltr"
                  />
                </FormField>
              )}
              {(defaultCommissionType === 'fixed' || defaultCommissionType === 'mixed') && (
                <FormField label="مبلغ ثابت per فاکتور (ریال)">
                  <MoneyInput
                    value={defaultFixedPerInvoice}
                    onChange={setDefaultFixedPerInvoice}
                    placeholder="0"
                  />
                </FormField>
              )}
            </div>
          )}

          <FormField label="پایه محاسبه">
            <select
              value={defaultCommissionBase}
              onChange={(e) => setDefaultCommissionBase(e.target.value as CommissionBase)}
              className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              {(['gross', 'net', 'collected'] as CommissionBase[]).map((b) => (
                <option key={b} value={b}>{COMMISSION_BASE_LABELS[b]}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">
              {defaultCommissionBase === 'gross' && 'بر اساس مبلغ قبل از تخفیف'}
              {defaultCommissionBase === 'net' && 'بر اساس مبلغ پس از تخفیف، قبل از مالیات'}
              {defaultCommissionBase === 'collected' && 'فقط پس از وصول پول از مشتری'}
            </p>
          </FormField>
        </CardContent>
      </Card>

      {/* وضعیت + توضیحات */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <FormField label="وضعیت">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AgentStatus)}
              className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="active">فعال</option>
              <option value="inactive">غیرفعال</option>
            </select>
          </FormField>

          <FormField label="توضیحات">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              placeholder="توضیحات تکمیلی..."
            />
          </FormField>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره
        </Button>
      </div>
    </form>
  );
}
