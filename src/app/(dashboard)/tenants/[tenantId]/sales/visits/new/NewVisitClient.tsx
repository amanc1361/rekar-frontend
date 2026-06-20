'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { createVisitAction } from '@/features/agents/actions';
import { VISIT_OUTCOME_LABELS } from '@/features/agents/helpers';
import { cn } from '@/lib/utils';
import type { SalesAgent, Customer, VisitOutcome } from '@/types/api';

type Props = {
  tenantId: string;
  agents: SalesAgent[];
  customers: Customer[];
};

export function NewVisitClient({ tenantId, agents, customers }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [agentId, setAgentId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10));
  const [visitTime, setVisitTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [outcome, setOutcome] = useState<VisitOutcome>('order_placed');
  const [locationAddress, setLocationAddress] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!agentId) { setError('ویزیتور را انتخاب کنید'); return; }
    if (!customerId) { setError('مشتری را انتخاب کنید'); return; }

    startTransition(async () => {
      const r = await createVisitAction(tenantId, {
        agent_id: agentId,
        customer_id: customerId,
        visit_date: visitDate,
        visit_time: visitTime || undefined,
        duration_minutes: durationMinutes ? parseInt(durationMinutes, 10) : null,
        outcome,
        notes: notes.trim(),
        location_address: locationAddress.trim(),
      });
      if (r.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/visits`);
      } else { setError(r.message); }
    });
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">
        ثبت ویزیت جدید
      </h1>

      {agents.length === 0 && (
        <Alert variant="warning">
          هیچ ویزیتور فعالی ثبت نشده است. ابتدا از بخش ویزیتورها یک ویزیتور ایجاد کنید.
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert variant="danger">{error}</Alert>}

        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField label="ویزیتور" required>
                <select
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                  className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
                  disabled={agents.length === 0}
                >
                  <option value="">— انتخاب ویزیتور —</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>{a.full_name} ({a.code})</option>
                  ))}
                </select>
              </FormField>
              <FormField label="مشتری" required>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
                >
                  <option value="">— انتخاب مشتری —</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormField label="تاریخ" required>
                <Input
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  dir="ltr"
                />
              </FormField>
              <FormField label="زمان">
                <Input
                  type="time"
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  dir="ltr"
                />
              </FormField>
              <FormField label="مدت (دقیقه)">
                <Input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  dir="ltr"
                  placeholder="مثلاً 30"
                />
              </FormField>
            </div>

            <FormField label="نتیجه ویزیت" required>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {(Object.keys(VISIT_OUTCOME_LABELS) as VisitOutcome[]).map((o) => (
                  <label
                    key={o}
                    className={cn(
                      'relative flex items-center gap-2 rounded-md border-2 p-2 pe-9 cursor-pointer transition-all text-sm',
                      'focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/20',
                      outcome === o
                        ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                        : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                    )}
                  >
                    <input
                      type="radio"
                      name="outcome"
                      value={o}
                      checked={outcome === o}
                      onChange={() => setOutcome(o)}
                      className="accent-[var(--color-brand-500)]"
                    />
                    {outcome === o && (
                      <CheckCircle2 size={16} className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--color-brand-500)]" aria-hidden="true" />
                    )}
                    {VISIT_OUTCOME_LABELS[o]}
                  </label>
                ))}
              </div>
            </FormField>

            <FormField label="آدرس محل ویزیت">
              <Input
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="مثلاً تهران، خیابان ولیعصر..."
              />
            </FormField>

            <FormField label="توضیحات">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
                placeholder="جزئیات ویزیت، نکات مهم، صحبت‌ها و توافقات..."
              />
            </FormField>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
            انصراف
          </Button>
          <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
            ثبت ویزیت
          </Button>
        </div>
      </form>
    </div>
  );
}
