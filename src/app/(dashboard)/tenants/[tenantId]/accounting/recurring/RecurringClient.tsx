'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Trash2, RotateCw, Calendar, Repeat } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  createRecurringAction, deleteRecurringAction, runDueRecurringAction,
} from '@/features/accounting/actions';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import type { EntryTemplate, RecurringEntry, RecurringFrequency } from '@/types/api';

type Props = {
  tenantId: string;
  initialRecurring: RecurringEntry[];
  templates: EntryTemplate[];
};

const freqLabels: Record<RecurringFrequency, string> = {
  daily: 'روزانه',
  weekly: 'هفتگی',
  monthly: 'ماهانه',
  yearly: 'سالانه',
};

export function RecurringClient({ tenantId, initialRecurring, templates }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [runReport, setRunReport] = useState<string | null>(null);

  // form state
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [dayOfMonth, setDayOfMonth] = useState<string>('1');
  const [dayOfWeek, setDayOfWeek] = useState<string>('0');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState<string>('');
  const [varValues, setVarValues] = useState<Record<string, string>>({});

  const selectedTemplate = templates.find((t) => t.id === templateId);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === 'F2' && templates.length > 0) {
        event.preventDefault();
        setShowForm(true);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [templates.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError('نام الزامی است'); return; }
    if (!templateId) { setError('قالب را انتخاب کنید'); return; }

    startTransition(async () => {
      const result = await createRecurringAction(tenantId, {
        template_id: templateId,
        name: name.trim(),
        frequency,
        day_of_month: frequency === 'monthly' ? Number(dayOfMonth) : undefined,
        day_of_week: frequency === 'weekly' ? Number(dayOfWeek) : undefined,
        start_date: startDate,
        end_date: endDate || undefined,
        variable_values: varValues,
      });
      if (result.ok) {
        setShowForm(false);
        setName('');
        setVarValues({});
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!await confirmAction('سند دوره‌ای حذف شود؟')) return;
    startTransition(async () => {
      const result = await deleteRecurringAction(tenantId, id);
      if (result.status === 'success') {
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const handleRunDue = () => {
    setError(null);
    setSuccess(null);
    setRunReport(null);
    startTransition(async () => {
      const result = await runDueRecurringAction(tenantId);
      if (result.status === 'success') {
        const r = result.data;
        if (r.total_run === 0) {
          setRunReport('هیچ سند دوره‌ای موعد اجرا نداشت');
        } else {
          setRunReport(
            `${toFa(r.successful)} سند با موفقیت ساخته شد، ${toFa(r.failed)} ناموفق`
          );
        }
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {runReport && <Alert variant="info">{runReport}</Alert>}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          iconStart={<RotateCw size={14} />}
          onClick={handleRunDue}
          loading={pending && !showForm}
        >
          اجرای اسناد موعدرسیده
        </Button>
        <div className="group relative inline-flex">
          <Button
            variant="primary"
            size="sm"
            iconStart={<Plus size={14} />}
            onClick={() => setShowForm(!showForm)}
            disabled={templates.length === 0}
            aria-keyshortcuts="F2"
          >
            افزودن جدید
          </Button>
          <span className="pointer-events-none absolute end-0 top-full z-10 mt-1.5 whitespace-nowrap rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            میانبر: <kbd className="font-mono text-[10px]">F2</kbd>
          </span>
        </div>
      </div>

      {templates.length === 0 && (
        <Alert variant="warning">
          <p className="text-sm">
            ابتدا یک قالب فعال بسازید تا بتوانید سند دوره‌ای از آن تعریف کنید.
          </p>
          <Link
            href={`/tenants/${tenantId}/accounting/templates`}
            className="mt-2 inline-block text-sm text-[var(--text-primary)] hover:underline"
          >
            رفتن به قالب‌ها →
          </Link>
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="نام" required htmlFor="rec_name">
                <Input id="rec_name" value={name} onChange={(e) => setName(e.target.value)} placeholder="استهلاک ماهانه" required />
              </FormField>

              <FormField label="قالب" required htmlFor="rec_template">
                <select
                  id="rec_template"
                  value={templateId}
                  onChange={(e) => { setTemplateId(e.target.value); setVarValues({}); }}
                  className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="دوره" required htmlFor="rec_freq">
                  <select
                    id="rec_freq"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                    className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
                  >
                    {Object.entries(freqLabels).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </FormField>

                {frequency === 'monthly' && (
                  <FormField label="روز ماه (۱-۳۱)" required htmlFor="rec_dom">
                    <MoneyInput value={dayOfMonth} onChange={setDayOfMonth} />
                  </FormField>
                )}

                {frequency === 'weekly' && (
                  <FormField label="روز هفته" required htmlFor="rec_dow">
                    <select
                      id="rec_dow"
                      value={dayOfWeek}
                      onChange={(e) => setDayOfWeek(e.target.value)}
                      className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
                    >
                      <option value="0">شنبه</option>
                      <option value="1">یکشنبه</option>
                      <option value="2">دوشنبه</option>
                      <option value="3">سه‌شنبه</option>
                      <option value="4">چهارشنبه</option>
                      <option value="5">پنجشنبه</option>
                      <option value="6">جمعه</option>
                    </select>
                  </FormField>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="تاریخ شروع" required htmlFor="rec_start">
                  <Input id="rec_start" type="date" dir="ltr" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                </FormField>
                <FormField label="تاریخ پایان" htmlFor="rec_end" hint="اختیاری">
                  <Input id="rec_end" type="date" dir="ltr" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </FormField>
              </div>

              {/* template variables */}
              {selectedTemplate && selectedTemplate.variables.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--border-primary)]">
                  <p className="text-xs text-[var(--text-tertiary)]">مقادیر ثابت متغیرها</p>
                  {selectedTemplate.variables.map((v) => (
                    <FormField key={v.key} label={v.label} htmlFor={`rec_var_${v.key}`}>
                      <Input
                        id={`rec_var_${v.key}`}
                        type={v.type === 'number' ? 'text' : v.type === 'date' ? 'date' : 'text'}
                        dir={v.type === 'number' || v.type === 'date' ? 'ltr' : undefined}
                        value={varValues[v.key] ?? ''}
                        onChange={(e) => setVarValues({ ...varValues, [v.key]: e.target.value })}
                      />
                    </FormField>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={pending}>
                  انصراف
                </Button>
                <Button type="submit" variant="primary" loading={pending}>
                  ذخیره
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {initialRecurring.length === 0 ? (
        <div className="text-center py-12 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Repeat size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            هنوز سند دوره‌ای تعریف نشده است
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start w-24">دوره</th>
                <th className="px-3 py-2 text-start w-32">اجرای بعدی</th>
                <th className="px-3 py-2 text-start w-32">آخرین اجرا</th>
                <th className="px-3 py-2 text-start w-20">وضعیت</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {initialRecurring.map((r) => (
                <tr key={r.id} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-3 py-2 text-[var(--text-primary)]">{r.name}</td>
                  <td className="px-3 py-2 text-[var(--text-secondary)]">{freqLabels[r.frequency]}</td>
                  <td className="px-3 py-2 text-[var(--text-secondary)] tabular-nums" dir="ltr">
                    {formatIsoJalali(r.next_run_date ?? '')}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-secondary)] tabular-nums" dir="ltr">
                    {formatIsoJalali(r.last_run_date ?? '')}
                  </td>
                  <td className="px-3 py-2">
                    {r.is_active ? (
                      <Badge variant="success">فعال</Badge>
                    ) : (
                      <Badge variant="default">غیرفعال</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      disabled={pending}
                      className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
