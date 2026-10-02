'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { createDepPeriodAction } from '@/features/fixedassets/actions';
import { toFa } from '@/lib/utils';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export function DepPeriodCreator({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState('1404');
  const [month, setMonth] = useState('1');
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onCreate() {
    setError(null);
    const y = parseInt(year);
    const m = parseInt(month);
    if (!y || y < 1300) {
      setError('سال نامعتبر');
      return;
    }
    if (!m || m < 1 || m > 12) {
      setError('ماه نامعتبر');
      return;
    }
    if (!endDate) {
      setError('تاریخ پایان الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await createDepPeriodAction(tenantId, {
        year_jalali: y, month_jalali: m,
        end_date: endDate,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/depreciation/${r.data.id}`);
    });
  }

  if (!open) {
    return (
      <Button iconStart={<Plus size={14} />} onClick={() => setOpen(true)}>
        دوره جدید
      </Button>
    );
  }

  return (
    <Card className="w-full md:w-[420px]">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">دوره استهلاک جدید</h3>
          <button onClick={() => setOpen(false)} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
            <X size={16} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="سال جلالی" required>
            <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} dir="ltr" min={1300} max={1500} />
          </FormField>
          <FormField label="ماه" required>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
            >
              {JALALI_MONTHS.map((n, i) => (
                <option key={i} value={i + 1}>{toFa(i + 1)} - {n}</option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField label="تاریخ پایان دوره (میلادی)" required hint="معمولاً آخرین روز ماه">
          <JalaliDateInput value={endDate} onChange={(isoDate) => setEndDate(isoDate)} required />
        </FormField>
        <FormField label="یادداشت">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={pending}>انصراف</Button>
          <Button size="sm" onClick={onCreate} loading={pending} iconStart={<Save size={13} />}>
            ایجاد
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
