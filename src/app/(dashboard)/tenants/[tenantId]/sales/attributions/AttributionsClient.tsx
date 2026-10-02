'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { Plus, X, UserPlus } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import {
  createAttributionAction, revokeAttributionAction,
} from '@/features/agents/actions';
import { ATTRIBUTION_STATUS_LABELS, ATTRIBUTION_STATUS_BADGES } from '@/features/agents/helpers';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { MarketerAttribution, SalesAgent, Customer } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  initialList: MarketerAttribution[];
  marketers: SalesAgent[];
  customers: Customer[];
};

export function AttributionsClient({ tenantId, initialList, marketers, customers }: Props) {
  const [list, setList] = useState(initialList);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [marketerId, setMarketerId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [attributedAt, setAttributedAt] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setMarketerId('');
    setCustomerId('');
    setAttributedAt(new Date().toISOString().slice(0, 10));
    setNotes('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!marketerId) { setError('بازاریاب را انتخاب کنید'); return; }
    if (!customerId) { setError('مشتری را انتخاب کنید'); return; }

    startTransition(async () => {
      const r = await createAttributionAction(tenantId, {
        marketer_agent_id: marketerId,
        customer_id: customerId,
        attributed_at: attributedAt,
        notes: notes.trim(),
      });
      if (r.status === 'success') {
        setList((cur) => [r.data, ...cur]);
        setShowForm(false);
        resetForm();
      } else { setError(r.message); }
    });
  };

  const handleRevoke = async (a: MarketerAttribution) => {
    if (!await confirmAction(`لغو ارجاع مشتری "${a.customer_name}" به بازاریاب "${a.marketer_name}"؟`)) return;
    startTransition(async () => {
      const r = await revokeAttributionAction(tenantId, a.id);
      if (r.status === 'success') {
        setList((cur) => cur.map((x) => (x.id === a.id ? { ...x, status: 'revoked' } : x)));
      } else { setError(r.message); }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">
            ارجاع‌های بازاریاب
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-0.5">
            {toFa(list.length)} رکورد — معرفی مشتری توسط بازاریاب‌ها
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            iconStart={<Plus size={14} />}
            onClick={() => setShowForm(true)}
            disabled={marketers.length === 0}
          >
            ارجاع جدید
          </Button>
        </div>
      </div>

      {marketers.length === 0 && (
        <Alert variant="warning">
          هیچ بازاریاب فعالی ثبت نشده است. ابتدا یک agent از نوع "بازاریاب" ایجاد کنید.
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2">
                <UserPlus size={14} />
                ثبت ارجاع جدید
              </h3>
              <button onClick={() => setShowForm(false)} className="text-[var(--text-tertiary)]">
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField label="بازاریاب" required>
                  <select
                    value={marketerId}
                    onChange={(e) => setMarketerId(e.target.value)}
                    className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
                  >
                    <option value="">— انتخاب بازاریاب —</option>
                    {marketers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.full_name} ({m.code}){m.marketer_validity_months ? ` — ${m.marketer_validity_months} ماه` : ''}
                      </option>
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
              <FormField label="تاریخ ارجاع">
                <JalaliDateInput value={attributedAt} onChange={(isoDate) => setAttributedAt(isoDate)} />
              </FormField>
              <FormField label="توضیحات">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
                  placeholder="چگونگی معرفی، توافقات..."
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={pending}>
                  انصراف
                </Button>
                <Button type="submit" variant="primary" loading={pending}>
                  ثبت
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {list.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              هیچ ارجاعی ثبت نشده است.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="p-3 text-start">بازاریاب</th>
                  <th className="p-3 text-start">مشتری</th>
                  <th className="p-3 text-start">تاریخ ارجاع</th>
                  <th className="p-3 text-start">معتبر تا</th>
                  <th className="p-3 text-start">وضعیت</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                    <td className="p-3 font-medium text-sm">{a.marketer_name}</td>
                    <td className="p-3 text-sm">{a.customer_name}</td>
                    <td className="p-3 text-xs">{formatIsoJalali(a.attributed_at)}</td>
                    <td className="p-3 text-xs">{formatIsoJalali(a.valid_until)}</td>
                    <td className="p-3">
                      <Badge variant={ATTRIBUTION_STATUS_BADGES[a.status]} size="sm">
                        {ATTRIBUTION_STATUS_LABELS[a.status]}
                      </Badge>
                    </td>
                    <td className="p-3 text-end">
                      {a.status === 'active' && (
                        <Button variant="ghost" size="sm" onClick={() => handleRevoke(a)} disabled={pending}>
                          لغو
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
