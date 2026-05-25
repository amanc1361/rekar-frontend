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
};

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
 *  - انتخاب سال مالی
 *  - بازه تاریخی (اختیاری بسته به گزارش)
 *  - چک‌باکس «شامل اسناد موقت» (اختیاری)
 *  - دکمه اعمال
 *  - دکمه دانلود Excel (اختیاری)
 */
export function ReportFilterBar({
  fiscalYears, value, onChange, onApply, onDownload, onPrint, printDisabled,
  pending, showDateRange = true, showNonFinalToggle = true,
}: Props) {
  return (
    <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <FormField label="سال مالی" required htmlFor="rf_fy">
          <select
            id="rf_fy"
            value={value.fiscalYearId}
            onChange={(e) => onChange({ ...value, fiscalYearId: e.target.value })}
            className={cn(
              'h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
              'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
            )}
          >
            {fiscalYears.length === 0 && <option value="">— سال مالی ندارید —</option>}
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
              Excel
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
        <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={value.includeNonFinal}
            onChange={(e) => onChange({ ...value, includeNonFinal: e.target.checked })}
            className="w-4 h-4"
          />
          شامل اسناد موقت (temp) — پیش‌فرض فقط قطعی (final) ها هستند
        </label>
      )}
    </div>
  );
}
