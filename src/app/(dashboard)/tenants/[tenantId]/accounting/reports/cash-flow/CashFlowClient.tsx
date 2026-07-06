'use client';

import { useState, useTransition } from 'react';
import {
  Printer, Waves, TrendingUp, TrendingDown, AlertCircle, CheckCircle2, BadgeInfo,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, formatDateTime, formatNumber, toFa } from '@/lib/utils';
import { cashFlowAction } from '@/features/accounting/actions';
import type {
  FiscalYearAccounting, Tenant, User,
} from '@/types/api';
import type {
  CashFlowReport, CashFlowMethod, CashFlowSection, CashFlowLine,
} from '@/features/accounting/api';
import { CashFlowPrintView } from './CashFlowPrintView';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
};

export function CashFlowClient({ tenantId, fiscalYears, tenant, user }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const defaultFY = activeFY ?? fiscalYears[0];
  const [fromDate, setFromDate] = useState<string>(defaultFY?.start_date.slice(0, 10) ?? '');
  const [toDate, setToDate] = useState<string>(defaultFY?.end_date.slice(0, 10) ?? '');
  const [method, setMethod] = useState<CashFlowMethod>('indirect');

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<CashFlowReport | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await cashFlowAction(tenantId, fyId, fromDate, toDate, method);
      if (result.status === 'success') {
        setReport(result.data);
      } else {
        setError(result.message ?? 'خطا در دریافت گزارش');
      }
    });
  };

  const print = () => {
    if (!report) {
      setError('ابتدا گزارش را دریافت کنید');
      return;
    }
    setPrintDateTime(formatDateTime(new Date()));
    window.setTimeout(() => window.print(), 0);
  };

  const selectedFy = fiscalYears.find((f) => f.id === fyId);

  return (
    <>
      <div className="space-y-4">
        {/* فیلترها */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <FormField label="دوره مالی" htmlFor="fy">
                <select
                  id="fy"
                  value={fyId}
                  onChange={(e) => {
                    const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
                    setFyId(e.target.value);
                    setFromDate(fiscalYear?.start_date.slice(0, 10) ?? '');
                    setToDate(fiscalYear?.end_date.slice(0, 10) ?? '');
                  }}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[var(--text-primary)]"
                >
                  {fiscalYears.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="از تاریخ" htmlFor="fromDate">
                <Input
                  id="fromDate" type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </FormField>

              <FormField label="تا تاریخ" htmlFor="toDate">
                <Input
                  id="toDate" type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </FormField>

              <FormField label="روش تهیه" htmlFor="method">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMethod('indirect')}
                    className={cn(
                      "flex-1 h-10 px-3 rounded-md border-2 text-sm transition-all",
                      method === 'indirect'
                        ? "border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm"
                        : "border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--color-brand-300)]"
                    )}
                  >
                    غیرمستقیم
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod('direct')}
                    className={cn(
                      "flex-1 h-10 px-3 rounded-md border-2 text-sm transition-all",
                      method === 'direct'
                        ? "border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm"
                        : "border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--color-brand-300)]"
                    )}
                  >
                    مستقیم
                  </button>
                </div>
              </FormField>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="text-xs text-[var(--text-tertiary)] flex items-start gap-1.5 max-w-xl">
                <BadgeInfo size={12} className="mt-0.5 shrink-0" />
                {method === 'indirect'
                  ? 'روش غیرمستقیم: از سود خالص شروع و تعدیلات غیرنقدی اعمال می‌شود (متداول‌تر).'
                  : 'روش مستقیم: نمایش مستقیم دریافت‌ها و پرداخت‌های نقدی (طبق استاندارد ۲ ایران).'}
              </p>
              <div className="flex items-center gap-2">
                {report && (
                  <Button
                    variant="outline" size="sm"
                    iconStart={<Printer size={13} />}
                    onClick={print}
                  >
                    چاپ
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={apply}
                  loading={pending}
                  iconStart={<Waves size={13} />}
                >
                  دریافت گزارش
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {error && <Alert variant="danger">{error}</Alert>}

        {report && (
          <>
            {/* بررسی موازنه */}
            {!report.is_balanced && (
              <Alert variant="warning">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="font-semibold">عدم موازنه در صورت جریان وجوه نقد</p>
                    <p className="text-xs mt-1">
                      تغییر خالص محاسبه‌شده: <span className="tabular-nums">{formatNumber(report.net_cash_change)}</span> | 
                      تغییر واقعی موجودی نقد: <span className="tabular-nums">{formatNumber(report.calculated_net_change)}</span> |
                      اختلاف: <span className="tabular-nums font-semibold">{formatNumber(report.difference)}</span>
                    </p>
                    <p className="text-xs mt-1 text-[var(--text-tertiary)]">
                      این اختلاف ممکن است به دلیل عدم تنظیم درست cash_flow_category برای برخی حساب‌ها باشد.
                    </p>
                  </div>
                </div>
              </Alert>
            )}

            {report.is_balanced && (
              <Alert variant="success">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 size={16} />
                  <span>گزارش موازنه است. تغییر خالص با تفاوت موجودی ابتدا و پایان دوره مطابقت دارد.</span>
                </div>
              </Alert>
            )}

            {/* خلاصه */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <SummaryCard
                icon={<TrendingUp size={18} />}
                label="موجودی نقد ابتدای دوره"
                value={formatNumber(report.cash_at_beginning)}
                color="default"
              />
              <SummaryCard
                icon={<Waves size={18} />}
                label="تغییر خالص وجه نقد"
                value={formatNumber(report.net_cash_change)}
                color={Number(report.net_cash_change) >= 0 ? 'success' : 'danger'}
              />
              <SummaryCard
                icon={<TrendingUp size={18} />}
                label="موجودی نقد پایان دوره"
                value={formatNumber(report.cash_at_end)}
                color="default"
              />
            </div>

            {/* بخش‌های اصلی */}
            <SectionTable section={report.operating} />
            <SectionTable section={report.investing} />
            <SectionTable section={report.financing} />

            {/* جمع نهایی */}
            <Card>
              <CardContent className="p-5">
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-2 font-semibold">تغییر خالص وجه نقد</td>
                      <td className={cn(
                        "py-2 text-end tabular-nums font-semibold",
                        Number(report.net_cash_change) < 0 && "text-[var(--danger)]"
                      )}>
                        {Number(report.net_cash_change) < 0
                          ? `(${formatNumber(Math.abs(Number(report.net_cash_change)).toString())})`
                          : formatNumber(report.net_cash_change)}
                      </td>
                    </tr>
                    <tr className="border-t border-[var(--border-primary)]">
                      <td className="py-2 text-[var(--text-secondary)]">موجودی وجه نقد در ابتدای دوره</td>
                      <td className="py-2 text-end tabular-nums">{formatNumber(report.cash_at_beginning)}</td>
                    </tr>
                    <tr className="border-t-2 border-[var(--text-primary)]">
                      <td className="py-3 font-bold">موجودی وجه نقد در پایان دوره</td>
                      <td className="py-3 text-end tabular-nums font-bold text-base">{formatNumber(report.cash_at_end)}</td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {report && (
        <CashFlowPrintView
          report={report}
          tenant={tenant}
          user={user}
          fiscalYearName={selectedFy?.name ?? ''}
          printDateTime={printDateTime}
        />
      )}
    </>
  );
}

// ── Section Table ────────────────────────────────────────

function SectionTable({ section }: { section: CashFlowSection | null }) {
  if (!section) return null;

  const sectionColor: Record<string, string> = {
    operating: 'bg-[#eff6ff] dark:bg-[#1e3a8a]/20',
    investing: 'bg-[#fef3c7] dark:bg-[#92400e]/20',
    financing: 'bg-[#dcfce7] dark:bg-[#15803d]/20',
    none:      'bg-[var(--bg-secondary)]',
  };

  const categoryLabel: Record<string, string> = {
    operating: 'فعالیت‌های عملیاتی',
    investing: 'فعالیت‌های سرمایه‌گذاری',
    financing: 'فعالیت‌های تأمین مالی',
    none:      '',
  };

  return (
    <Card>
      <CardContent className="p-0">
        <div className={cn("px-5 py-3 border-b border-[var(--border-primary)]", sectionColor[section.category])}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[var(--text-primary)]">{section.title}</h3>
            <Badge variant="default">{categoryLabel[section.category]}</Badge>
          </div>
        </div>
        {section.lines.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-tertiary)]">
            هیچ تراکنش جریان نقد در این بخش یافت نشد
          </div>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {section.lines.map((line, i) => (
                <LineRow key={i} line={line} />
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

function LineRow({ line }: { line: CashFlowLine }) {
  const amount = Number(line.amount);
  const isNegative = amount < 0 || line.is_negative;

  return (
    <tr className={cn(
      "border-t border-[var(--border-primary)] first:border-t-0",
      line.is_subtotal && "bg-[var(--bg-secondary)] font-semibold"
    )}>
      <td className="px-5 py-2.5">
        <div className="flex items-center gap-2">
          {line.account_code && (
            <span className="text-xs font-mono text-[var(--text-tertiary)] tabular-nums">
              {toFa(line.account_code)}
            </span>
          )}
          <span className={cn(line.is_subtotal && "font-bold")}>{line.label}</span>
        </div>
      </td>
      <td className={cn(
        "px-5 py-2.5 text-end tabular-nums",
        isNegative && "text-[var(--danger)]",
        line.is_subtotal && "font-bold"
      )}>
        {isNegative
          ? `(${formatNumber(Math.abs(amount).toString())})`
          : formatNumber(line.amount)}
      </td>
    </tr>
  );
}

function SummaryCard({
  icon, label, value, color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: 'default' | 'warning' | 'success' | 'danger';
}) {
  const colorMap: Record<string, string> = {
    default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
    warning: 'bg-[#fef3c7] text-[#92400e]',
    success: 'bg-[#dcfce7] text-[#15803d]',
    danger:  'bg-[#fee2e2] text-[#991b1b]',
  };
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg shrink-0", colorMap[color])}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[var(--text-tertiary)] truncate">{label}</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{value}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
