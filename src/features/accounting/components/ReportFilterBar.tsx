'use client';

import type { ReactNode } from 'react';
import { Filter, FileSpreadsheet, Printer } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { FiscalYearAccounting } from '@/types/api';

export type ReportFilterValue = {
  fiscalYearId: string;
  fromDate: string;
  toDate: string;
  includeNonFinal: boolean;
  includeFinal: boolean;
  /** بازه‌ی شماره سند (اختیاری، در کنار بازه‌ی تاریخ) */
  fromDoc?: string;
  toDoc?: string;
};

export function defaultReportFilter(fiscalYears: FiscalYearAccounting[]): ReportFilterValue {
  const fiscalYear = fiscalYears.find((fy) => fy.status === 'open') ?? fiscalYears[0];
  return {
    fiscalYearId: fiscalYear?.id ?? '',
    fromDate: fiscalYear?.start_date?.slice(0, 10) ?? '',
    toDate: fiscalYear?.end_date?.slice(0, 10) ?? '',
    includeNonFinal: true,
    includeFinal: true,
  };
}

// ─── اجزای فشرده‌ی نوار فیلتر (مشترک بین همه‌ی گزارش‌ها) ───
// ارتفاع کنترل‌ها با کلاس .report-filter در globals.css به ۳۲px می‌رسد.

/** کلاس select های داخل نوار فیلتر */
export const reportSelectClass = cn(
  'w-full rounded-md border bg-[var(--bg-primary)] text-[var(--text-primary)]',
  'border-[var(--border-primary)] focus:border-[var(--color-brand-500)] focus:outline-none'
);

/** قاب نوار فیلتر — همه‌ی فیلدها در یک ردیف (در عرض کم، شکسته می‌شود) */
export function ReportFilterShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'report-filter rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]',
        'px-3 py-2 flex flex-wrap items-end gap-x-1.5 gap-y-2',
        className
      )}
    >
      {children}
    </div>
  );
}

/** یک پارامتر فیلتر: برچسب کوچک + کنترل */
export function ReportFilterField({
  label, htmlFor, required, className, children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <label htmlFor={htmlFor} className="text-[11px] leading-4 text-[var(--text-tertiary)] whitespace-nowrap">
        {label}
        {required && <span className="text-[var(--danger)] ms-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

/** دکمه‌های اعمال/خروجی — انتهای ردیف */
export function ReportFilterActions({ children }: { children: ReactNode }) {
  return <div className="rf-actions flex items-center gap-1.5 ms-auto">{children}</div>;
}

/** چک‌باکس‌های کوچک هم‌تراز با ارتفاع کنترل‌ها */
export function ReportFilterCheck({
  checked, onChange, children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-1.5 cursor-pointer select-none text-xs text-[var(--text-secondary)] whitespace-nowrap">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-3.5 h-3.5"
      />
      {children}
    </label>
  );
}

type Props = {
  fiscalYears: FiscalYearAccounting[];
  value: ReportFilterValue;
  onChange: (value: ReportFilterValue) => void;
  onApply: () => void;
  onDownload?: () => void;
  onPrint?: () => void;
  printDisabled?: boolean;
  pending?: boolean;
  showDateRange?: boolean;
  /** بازه‌ی شماره سند — فقط برای گزارش‌هایی که آن را به سرور می‌فرستند */
  showDocRange?: boolean;
  showNonFinalToggle?: boolean;
  /** پارامترهای اختصاصی هر گزارش (سرفصل، نوع تفصیلی، ...) — در ابتدای همان ردیف */
  children?: ReactNode;
};

/**
 * ReportFilterBar — نوار فیلتر مشترک بین همه گزارش‌ها، در یک ردیف فشرده
 *
 *  - پارامترهای اختصاصی گزارش (children)
 *  - دوره مالی
 *  - بازه تاریخ و شماره سند (اختیاری بسته به گزارش)
 *  - وضعیت اسناد: موقت / دائم (اختیاری)
 *  - دکمه‌های اعمال / اکسل / چاپ
 */
export function ReportFilterBar({
  fiscalYears, value, onChange, onApply, onDownload, onPrint, printDisabled,
  pending, showDateRange = true, showDocRange = false, showNonFinalToggle = true, children,
}: Props) {
  return (
    <ReportFilterShell>
      {children}

      <ReportFilterField label="دوره مالی" required htmlFor="rf_fy" className="w-28">
        <select
          id="rf_fy"
          value={value.fiscalYearId}
          onChange={(e) => {
            const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
            onChange({
              ...value,
              fiscalYearId: e.target.value,
              fromDate: fiscalYear?.start_date?.slice(0, 10) ?? '',
              toDate: fiscalYear?.end_date?.slice(0, 10) ?? '',
            });
          }}
          className={reportSelectClass}
        >
          {fiscalYears.length === 0 && <option value="">— دوره مالی ندارید —</option>}
          {fiscalYears.map((fy) => (
            <option key={fy.id} value={fy.id}>{fy.name}</option>
          ))}
        </select>
      </ReportFilterField>

      {showDateRange && (
        <>
          <ReportFilterField label="از تاریخ" htmlFor="rf_from" className="w-32">
            <Input
              id="rf_from"
              type="date"
              dir="ltr"
              value={value.fromDate}
              onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
            />
          </ReportFilterField>
          <ReportFilterField label="تا تاریخ" htmlFor="rf_to" className="w-32">
            <Input
              id="rf_to"
              type="date"
              dir="ltr"
              value={value.toDate}
              onChange={(e) => onChange({ ...value, toDate: e.target.value })}
            />
          </ReportFilterField>
        </>
      )}

      {showDateRange && showDocRange && (
        <>
          <ReportFilterField label="از سند" htmlFor="rf_fdoc" className="w-14">
            <Input
              id="rf_fdoc"
              type="number"
              min="1"
              dir="ltr"
              placeholder="—"
              value={value.fromDoc ?? ''}
              onChange={(e) => onChange({ ...value, fromDoc: e.target.value })}
            />
          </ReportFilterField>
          <ReportFilterField label="تا سند" htmlFor="rf_tdoc" className="w-14">
            <Input
              id="rf_tdoc"
              type="number"
              min="1"
              dir="ltr"
              placeholder="—"
              value={value.toDoc ?? ''}
              onChange={(e) => onChange({ ...value, toDoc: e.target.value })}
            />
          </ReportFilterField>
        </>
      )}

      {showNonFinalToggle && (
        <ReportFilterField label="وضعیت اسناد">
          <div className="h-8 flex items-center gap-2">
            <ReportFilterCheck
              checked={value.includeNonFinal}
              onChange={(checked) => onChange({ ...value, includeNonFinal: checked })}
            >
              موقت
            </ReportFilterCheck>
            <ReportFilterCheck
              checked={value.includeFinal}
              onChange={(checked) => onChange({ ...value, includeFinal: checked })}
            >
              دائم
            </ReportFilterCheck>
          </div>
        </ReportFilterField>
      )}

      <ReportFilterActions>
        <Button
          variant="primary"
          iconStart={<Filter size={13} />}
          onClick={onApply}
          loading={pending}
          disabled={!value.fiscalYearId}
        >
          اعمال
        </Button>
        {onDownload && (
          <Button
            variant="outline"
            className="rf-icon"
            title="خروجی اکسل"
            aria-label="خروجی اکسل"
            onClick={onDownload}
            disabled={!value.fiscalYearId}
          >
            <FileSpreadsheet size={15} />
          </Button>
        )}
        {onPrint && (
          <Button
            variant="outline"
            className="rf-icon"
            title="چاپ"
            aria-label="چاپ"
            onClick={onPrint}
            disabled={!value.fiscalYearId || printDisabled}
          >
            <Printer size={15} />
          </Button>
        )}
      </ReportFilterActions>
    </ReportFilterShell>
  );
}
