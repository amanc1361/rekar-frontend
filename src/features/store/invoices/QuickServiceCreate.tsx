'use client';

import { useState, useTransition } from 'react';
import { Button, Input } from '@/components/ui';
import { usePermission } from '@/features/rbac/hooks/PermissionsContext';
import { getErrorMessage } from '@/lib/api';
import { createServiceAction } from '@/features/store/services/actions';
import type { Service } from '@/features/store/services/types';

/** Create and select a service without leaving an unsaved invoice. */
export function QuickServiceCreate({ tenantId, unitPrice, onCreated }: {
  tenantId: string; unitPrice: string; onCreated: (service: Service) => void;
}) {
  const canCreate = usePermission('store:service:create');
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('مورد');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!canCreate) return null;
  const create = () => {
    if (pending) return;
    if (!description.trim()) return setError('شرح خدمت را وارد کنید');
    if (!unit.trim()) return setError('واحد شمارش را وارد کنید');
    setError(null);
    start(async () => {
      try {
        const r = await createServiceAction(tenantId, { code: '', description: description.trim(), unit: unit.trim(), unit_price: unitPrice || '0', is_active: true });
        if (r.status === 'error') return setError(r.message);
        onCreated(r.data);
        setOpen(false); setDescription('');
      } catch (e) { setError(getErrorMessage(e)); }
    });
  };
  return (
    <div className="mt-1">
      {!open ? <button type="button" className="text-xs text-[var(--color-brand-600)] underline" onClick={() => setOpen(true)}>تعریف خدمت جدید</button> : (
        <div className="space-y-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-2" aria-label="تعریف خدمت داخل فاکتور" onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
          e.preventDefault(); e.stopPropagation();
          const fields = Array.from(e.currentTarget.querySelectorAll<HTMLInputElement>('input'));
          const next = fields[fields.indexOf(e.target) + 1];
          if (next) next.focus(); else create();
        }}>
          <Input aria-label="شرح خدمت جدید" placeholder="شرح خدمت" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} disabled={pending} />
          <Input aria-label="واحد خدمت جدید" placeholder="واحد شمارش" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={50} disabled={pending} />
          {error && <p role="alert" className="text-xs text-[var(--danger)]">{error}</p>}
          <div className="flex flex-wrap gap-1">
            <Button type="button" size="sm" onClick={create} loading={pending}>ثبت و انتخاب خدمت</Button>
            <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setOpen(false)}>انصراف</Button>
          </div>
        </div>
      )}
    </div>
  );
}
