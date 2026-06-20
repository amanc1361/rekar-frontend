'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, X, FileSignature, Wallet, Landmark, FileText, RefreshCw, Info, CheckCircle2, Receipt, PackageX } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import {
  createRuleAction, updateRuleAction,
} from '@/features/notification/actions';
import type {
  AlertRule, RuleType, ScheduleType, NotifSeverity,
  CreateRuleRequest, UpdateRuleRequest,
} from '@/features/notification/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  initialRule?: AlertRule;
};

type FormState = {
  name: string;
  description: string;
  rule_type: RuleType;
  params: Record<string, any>;
  schedule: ScheduleType;
  is_active: boolean;
  severity: NotifSeverity;
};

const DEFAULT_FORM: FormState = {
  name: '',
  description: '',
  rule_type: 'cheque_due_soon',
  params: { days_ahead: 7 },
  schedule: 'daily',
  is_active: true,
  severity: 'warning',
};

const RULE_TYPE_OPTIONS: {
  value: RuleType;
  label: string;
  description: string;
  icon: any;
  defaultParams: Record<string, any>;
  defaultSeverity: NotifSeverity;
}[] = [
  {
    value: 'cheque_due_soon',
    label: 'سررسید چک نزدیک',
    description: 'هشدار برای چک‌هایی که چند روز تا سررسید آن‌ها مانده',
    icon: FileSignature,
    defaultParams: { days_ahead: 7 },
    defaultSeverity: 'warning',
  },
  {
    value: 'cheque_overdue',
    label: 'چک معوق',
    description: 'هشدار برای چک‌هایی که سررسید آن‌ها گذشته و هنوز وصول/پرداخت نشده‌اند',
    icon: FileSignature,
    defaultParams: {},
    defaultSeverity: 'danger',
  },
  {
    value: 'budget_overrun',
    label: 'تجاوز از بودجه',
    description: 'هشدار وقتی هزینه‌های یک حساب از درصد مشخصی از بودجه سالانه بگذرد',
    icon: Wallet,
    defaultParams: { threshold_pct: 80 },
    defaultSeverity: 'danger',
  },
  {
    value: 'unreconciled_bank',
    label: 'تراکنش‌های بانکی تطبیق نشده',
    description: 'هشدار وقتی تراکنش‌های بانکی قدیمی هنوز با دفاتر تطبیق داده نشده‌اند',
    icon: Landmark,
    defaultParams: {},
    defaultSeverity: 'warning',
  },
  {
    value: 'open_entries_aged',
    label: 'اسناد قدیمی پیش‌نویس',
    description: 'هشدار وقتی اسنادی بیش از N روز در وضعیت پیش‌نویس مانده‌اند',
    icon: FileText,
    defaultParams: { aged_days: 7 },
    defaultSeverity: 'warning',
  },
  {
    value: 'pending_adjustments',
    label: 'تعدیلات معوق',
    description: 'هشدار وقتی تعدیلات پایان دوره در حالت pending هستند',
    icon: RefreshCw,
    defaultParams: {},
    defaultSeverity: 'info',
  },
  {
    value: 'invoice_overdue',
    label: 'فاکتور فروش معوق',
    description: 'هشدار برای فاکتورهای تأییدشده‌ای که سررسید آن‌ها گذشته و کامل پرداخت نشده‌اند',
    icon: Receipt,
    defaultParams: { grace_days: 0 },
    defaultSeverity: 'warning',
  },
  {
    value: 'low_stock',
    label: 'کم‌موجودی کالا',
    description: 'هشدار برای کالاهایی که موجودی آن‌ها به نقطه‌ی سفارش رسیده یا کمتر شده است',
    icon: PackageX,
    defaultParams: { max_items: 100 },
    defaultSeverity: 'warning',
  },
];

export function RuleFormClient({ tenantId, mode, initialRule }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => {
    if (mode === 'edit' && initialRule) {
      return {
        name: initialRule.name,
        description: initialRule.description || '',
        rule_type: initialRule.rule_type,
        params: (initialRule.params as Record<string, any>) || {},
        schedule: initialRule.schedule,
        is_active: initialRule.is_active,
        severity: initialRule.severity,
      };
    }
    return DEFAULT_FORM;
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedType = RULE_TYPE_OPTIONS.find((o) => o.value === form.rule_type);

  const handleRuleTypeChange = (newType: RuleType) => {
    if (mode === 'edit') return; // در edit نمی‌توان type را تغییر داد
    const opt = RULE_TYPE_OPTIONS.find((o) => o.value === newType);
    if (!opt) return;
    setForm((f) => ({
      ...f,
      rule_type: newType,
      params: opt.defaultParams,
      severity: opt.defaultSeverity,
    }));
  };

  const handleSubmit = () => {
    if (!form.name.trim()) {
      setError('نام قانون الزامی است'); return;
    }
    setError(null);
    startTransition(async () => {
      if (mode === 'create') {
        const req: CreateRuleRequest = {
          name: form.name,
          description: form.description,
          rule_type: form.rule_type,
          params: form.params,
          schedule: form.schedule,
          is_active: form.is_active,
          severity: form.severity,
        };
        const r = await createRuleAction(tenantId, req);
        if (r.status === 'error') { setError(r.message); return; }
        router.push(`/tenants/${tenantId}/notifications/rules`);
      } else if (initialRule) {
        const req: UpdateRuleRequest = {
          name: form.name,
          description: form.description,
          params: form.params,
          schedule: form.schedule,
          is_active: form.is_active,
          severity: form.severity,
        };
        const r = await updateRuleAction(tenantId, initialRule.id, req);
        if (r.status === 'error') { setError(r.message); return; }
        router.push(`/tenants/${tenantId}/notifications/rules`);
      }
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {mode === 'create' ? 'قانون جدید' : 'ویرایش قانون'}
          </h1>
        </div>
        <Link href={`/tenants/${tenantId}/notifications/rules`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* Rule Type Selection (only in create) */}
      {mode === 'create' && (
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold text-sm mb-3">نوع قانون</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {RULE_TYPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = form.rule_type === opt.value;
                return (
                  <button
                    key={opt.value} type="button"
                    onClick={() => handleRuleTypeChange(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      'relative overflow-hidden rounded-md border-2 p-3 pe-10 text-start transition-all',
                      'focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]/20',
                      active
                        ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                        : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                    )}
                  >
                    {active && (
                      <>
                        <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                        <CheckCircle2 size={18} className="absolute end-3 top-3 text-[var(--color-brand-500)]" aria-hidden="true" />
                      </>
                    )}
                    <div className="flex items-center gap-2 mb-1">
                      <Icon size={14} className={active ? 'text-[var(--color-brand-500)]' : 'text-[var(--text-tertiary)]'} />
                      <span className="font-semibold text-sm">{opt.label}</span>
                    </div>
                    <p className={cn('text-xs', active ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]')}>
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Basic Info */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">اطلاعات قانون</h3>
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              نام قانون <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              type="text" value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              disabled={pending}
              placeholder="مثلاً: یادآوری چک‌های هفته آینده"
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">توضیحات</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              disabled={pending}
              rows={2}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Type-specific params */}
      {selectedType && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">پارامترها</h3>
            <Alert variant="info">
              <div className="flex items-start gap-2 text-xs">
                <Info size={13} className="shrink-0 mt-0.5" />
                <p>{selectedType.description}</p>
              </div>
            </Alert>
            <ParamsForm
              ruleType={form.rule_type}
              params={form.params}
              onChange={(p) => setForm((f) => ({ ...f, params: p }))}
              disabled={pending}
            />
          </CardContent>
        </Card>
      )}

      {/* Schedule + Severity */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">تنظیمات اجرا</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">زمان‌بندی</label>
              <select
                value={form.schedule}
                onChange={(e) => setForm((f) => ({ ...f, schedule: e.target.value as ScheduleType }))}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="daily">روزانه</option>
                <option value="weekly">هفتگی</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">شدت اعلان</label>
              <select
                value={form.severity}
                onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as NotifSeverity }))}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="info">اطلاع‌رسانی</option>
                <option value="warning">هشدار</option>
                <option value="danger">بحرانی</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="checkbox" checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  disabled={pending}
                  className="w-4 h-4"
                />
                قانون فعال است
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2 sticky bottom-4">
        <Link href={`/tenants/${tenantId}/notifications/rules`}>
          <Button variant="ghost" iconStart={<X size={14} />}>انصراف</Button>
        </Link>
        <Button
          variant="primary" onClick={handleSubmit} loading={pending}
          iconStart={<Save size={14} />}
        >
          {mode === 'create' ? 'ساخت قانون' : 'ذخیره تغییرات'}
        </Button>
      </div>
    </div>
  );
}

// ── Type-specific Params Form ───────────────────────────────

function ParamsForm({
  ruleType, params, onChange, disabled,
}: {
  ruleType: RuleType;
  params: Record<string, any>;
  onChange: (p: Record<string, any>) => void;
  disabled: boolean;
}) {
  switch (ruleType) {
    case 'cheque_due_soon':
      return (
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            چند روز قبل از سررسید هشدار داده شود؟
          </label>
          <input
            type="number" min={1} max={90}
            value={params.days_ahead || 7}
            onChange={(e) => onChange({ days_ahead: parseInt(e.target.value) || 7 })}
            disabled={disabled}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            بین ۱ تا ۹۰ روز
          </p>
        </div>
      );

    case 'budget_overrun':
      return (
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            وقتی به چند درصد بودجه رسید هشدار داده شود؟
          </label>
          <input
            type="number" min={50} max={200}
            value={params.threshold_pct || 80}
            onChange={(e) => onChange({ threshold_pct: parseInt(e.target.value) || 80 })}
            disabled={disabled}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            بین ۵۰٪ تا ۲۰۰٪. مثلاً ۸۰٪ یعنی قبل از تجاوز هشدار می‌دهد، ۱۰۰٪ یعنی فقط بعد از تجاوز
          </p>
        </div>
      );

    case 'open_entries_aged':
      return (
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            بعد از چند روز هشدار داده شود؟
          </label>
          <input
            type="number" min={1} max={365}
            value={params.aged_days || 7}
            onChange={(e) => onChange({ aged_days: parseInt(e.target.value) || 7 })}
            disabled={disabled}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            اسنادی که بیش از این مدت در پیش‌نویس مانده‌اند
          </p>
        </div>
      );

    case 'invoice_overdue':
      return (
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            چند روز مهلت پس از سررسید قبل از هشدار؟
          </label>
          <input
            type="number" min={0} max={90}
            value={params.grace_days ?? 0}
            onChange={(e) => onChange({ grace_days: parseInt(e.target.value) || 0 })}
            disabled={disabled}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            ۰ یعنی همان روز سررسید. مثلاً ۳ یعنی ۳ روز پس از سررسید هشدار بده
          </p>
        </div>
      );

    case 'low_stock':
      return (
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            حداکثر تعداد کالا در هر بار هشدار
          </label>
          <input
            type="number" min={1} max={200}
            value={params.max_items || 100}
            onChange={(e) => onChange({ max_items: parseInt(e.target.value) || 100 })}
            disabled={disabled}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            آستانه از «نقطه‌ی سفارش» هر کالا خوانده می‌شود؛ این فقط سقف تعداد اعلان است
          </p>
        </div>
      );

    case 'cheque_overdue':
    case 'unreconciled_bank':
    case 'pending_adjustments':
      return (
        <p className="text-xs text-[var(--text-tertiary)]">
          این نوع قانون پارامتر اضافی ندارد
        </p>
      );

    default:
      return null;
  }
}
