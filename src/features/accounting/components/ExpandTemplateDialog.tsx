'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, X } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { expandTemplateAction } from '../actions';
import { MoneyInput } from './MoneyInput';
import type { EntryTemplate, FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  template: EntryTemplate;
  fiscalYears: FiscalYearAccounting[];
  onClose: () => void;
};

/**
 * ExpandTemplateDialog — کاربر مقادیر متغیرها را پر می‌کند، سند draft ساخته می‌شود
 */
export function ExpandTemplateDialog({ tenantId, template, fiscalYears, onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fiscalYearId, setFiscalYearId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [entryDate, setEntryDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const v of template.variables) {
      init[v.key] = v.default ?? '';
    }
    return init;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // چک required variables
    for (const v of template.variables) {
      if (v.required && !values[v.key]?.trim()) {
        setError('متغیر "' + v.label + '" الزامی است');
        return;
      }
    }

    startTransition(async () => {
      const result = await expandTemplateAction(tenantId, template.id, {
        fiscal_year_id: fiscalYearId,
        entry_date: entryDate,
        description: description || undefined,
        variable_values: values,
      });
      if (result.ok && result.data) {
        router.push(`/tenants/${tenantId}/accounting/journal/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا در ساخت سند');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-[var(--bg-elevated)] rounded-lg shadow-xl border border-[var(--border-primary)] w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)] sticky top-0 bg-[var(--bg-elevated)]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles size={18} />
            استفاده از قالب
          </h2>
          <button type="button" onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="p-3 rounded-md bg-[var(--bg-secondary)]">
            <p className="text-xs text-[var(--text-tertiary)]">قالب</p>
            <p className="text-sm font-medium text-[var(--text-primary)] mt-0.5">{template.name}</p>
            {template.description && (
              <p className="text-xs text-[var(--text-secondary)] mt-1">{template.description}</p>
            )}
          </div>

          <FormField label="دوره مالی" required htmlFor="exp_fy">
            <select
              id="exp_fy"
              value={fiscalYearId}
              onChange={(e) => setFiscalYearId(e.target.value)}
              className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              {fiscalYears.map((fy) => (
                <option key={fy.id} value={fy.id}>{fy.name}</option>
              ))}
            </select>
          </FormField>

          <FormField label="تاریخ سند" required htmlFor="exp_date">
            <Input id="exp_date" type="date" dir="ltr" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required />
          </FormField>

          {/* Variables */}
          {template.variables.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[var(--border-primary)]">
              <p className="text-xs text-[var(--text-tertiary)]">مقادیر متغیرها</p>
              {template.variables.map((v) => (
                <FormField
                  key={v.key}
                  label={v.label + (v.required ? ' *' : '')}
                  htmlFor={`var_${v.key}`}
                >
                  {v.type === 'number' ? (
                    <MoneyInput
                      value={values[v.key] ?? ''}
                      onChange={(val) => setValues({ ...values, [v.key]: val })}
                    />
                  ) : v.type === 'date' ? (
                    <Input
                      id={`var_${v.key}`}
                      type="date"
                      dir="ltr"
                      value={values[v.key] ?? ''}
                      onChange={(e) => setValues({ ...values, [v.key]: e.target.value })}
                    />
                  ) : (
                    <Input
                      id={`var_${v.key}`}
                      value={values[v.key] ?? ''}
                      onChange={(e) => setValues({ ...values, [v.key]: e.target.value })}
                    />
                  )}
                </FormField>
              ))}
            </div>
          )}

          <FormField label="شرح سند" htmlFor="exp_desc" hint="خالی بگذارید تا خودکار ساخته شود">
            <Input id="exp_desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              ساخت سند
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
