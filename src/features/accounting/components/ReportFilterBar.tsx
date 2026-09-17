'use client';

import { useState } from 'react';
import { Filter, FileSpreadsheet, Printer } from 'lucide-react';
import {
  Button, FormField, Input,
} from '@/components/ui';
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
  showNonFinalToggle?: boolean;
};

/**
 * ReportFilterBar — نوار فیلتر مشترک بین همه گزارش‌ها
 *
 *  - انتخاب دوره مالی
 *  - بازه تاریخی (اختیاری بسته به گزارش)
 *  - چک‌باکس «شامل اسناد موقت» (اختیاری)
 *  - دکمه اعمال
 *  - دکمه دانلود اکسل (اختیاری)
 */
export function ReportFilterBar({
  fiscalYears, value, onChange, onApply, onDownload, onPrint, printDisabled,
  pending, showDateRange = true, showNonFinalToggle = true,
}: Props) {
  return (
    <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <FormField label="دوره مالی" required htmlFor="rf_fy">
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
            className={cn(
              'h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
              'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
            )}
          >
            {fiscalYears.length === 0 && <option value="">— دوره مالی ندارید —</option>}
            {fiscalYears.map((fy) => (
              <option key={fy.id} value={fy.id}>{fy.name}</option>
            ))}
          </select>
        </FormField>

        {showDateRange && (
          <>
            <FormField label="از تاریخ" htmlFor="rf_from">
              <Input
                id="rf_from"
                type="date"
                dir="ltr"
                value={value.fromDate}
                onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
              />
            </FormField>
            <FormField label="تا تاریخ" htmlFor="rf_to">
              <Input
                id="rf_to"
                type="date"
                dir="ltr"
                value={value.toDate}
                onChange={(e) => onChange({ ...value, toDate: e.target.value })}
              />
            </FormField>
            <FormField label="از سند شماره" htmlFor="rf_fdoc">
              <Input
                id="rf_fdoc"
                type="number"
                min="1"
                dir="ltr"
                placeholder="—"
                value={value.fromDoc ?? ''}
                onChange={(e) => onChange({ ...value, fromDoc: e.target.value })}
              />
            </FormField>
            <FormField label="تا سند شماره" htmlFor="rf_tdoc">
              <Input
                id="rf_tdoc"
                type="number"
                min="1"
                dir="ltr"
                placeholder="—"
                value={value.toDoc ?? ''}
                onChange={(e) => onChange({ ...value, toDoc: e.target.value })}
              />
            </FormField>
          </>
        )}

        <div className="flex items-center gap-2 justify-end">
          <Button
            variant="primary"
            iconStart={<Filter size={14} />}
            onClick={onApply}
            loading={pending}
            disabled={!value.fiscalYearId}
          >
            اعمال
          </Button>
          {onDownload && (
            <Button
              variant="outline"
              iconStart={<FileSpreadsheet size={14} />}
              onClick={onDownload}
              disabled={!value.fiscalYearId}
            >
              اکسل
            </Button>
          )}
          {onPrint && (
            <Button
              variant="outline"
              iconStart={<Printer size={14} />}
              onClick={onPrint}
              disabled={!value.fiscalYearId || printDisabled}
            >
              چاپ
            </Button>
          )}
        </div>
      </div>

      {showNonFinalToggle && (
        <div className="flex items-center gap-6 text-sm text-[var(--text-secondary)]">
          <span className="text-[var(--text-tertiary)]">وضعیت اسناد:</span>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={value.includeNonFinal}
              onChange={(e) => onChange({ ...value, includeNonFinal: e.target.checked })}
              className="w-4 h-4"
            />
            موقت
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={value.includeFinal}
              onChange={(e) => onChange({ ...value, includeFinal: e.target.checked })}
              className="w-4 h-4"
            />
            دائم
          </label>
        </div>
      )}
    </div>
  );
}
