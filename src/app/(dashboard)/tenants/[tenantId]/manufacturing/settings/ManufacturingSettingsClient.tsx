'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useState, useTransition } from 'react';
import { Card, CardContent, Button, Alert, FormField, Input } from '@/components/ui';
import { Save } from 'lucide-react';
import { updateManufacturingSettingsAction } from '@/features/manufacturing/actions';
import type { ManufacturingSettings } from '@/features/manufacturing/types';

type Props = { tenantId: string; initial: ManufacturingSettings };

export function ManufacturingSettingsClient({ tenantId, initial }: Props) {
  const [overheadPct, setOverheadPct] = useState(initial.default_overhead_percent || '0');
  const [laborPerUnit, setLaborPerUnit] = useState(initial.default_labor_per_unit || '0');
  const [autoApply, setAutoApply] = useState(initial.auto_apply_defaults);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setMsg(null);
    startTransition(async () => {
      const r = await updateManufacturingSettingsAction(tenantId, {
        default_overhead_percent: overheadPct || '0',
        default_labor_per_unit: laborPerUnit || '0',
        auto_apply_defaults: autoApply,
      });
      if (r.status === 'error') setMsg({ type: 'error', text: r.message });
      else setMsg({ type: 'success', text: 'تنظیمات ذخیره شد' });
    });
  }

  return (
    <div className="max-w-2xl space-y-4">
      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <Card>
        <CardContent className="p-5 space-y-4">
          <FormField label="نرخ پیش‌فرض سربار" hint="درصدی از هزینه‌ی مواد مصرف‌شده">
            <div className="flex items-center gap-2">
              <Input type="number" value={overheadPct} onChange={(e) => setOverheadPct(e.target.value)} dir="ltr" className="max-w-[160px]" />
              <span className="text-sm text-[var(--text-muted)]">٪</span>
            </div>
          </FormField>

          <FormField label="نرخ پیش‌فرض دستمزد" hint="مبلغ ثابت به ازای هر واحد تولید (ریال)">
            <MoneyInput value={laborPerUnit} onChange={setLaborPerUnit} className="max-w-[220px]" />
          </FormField>

          <div className="flex items-center justify-between py-2 border-t border-[var(--border-primary)]">
            <div>
              <p className="text-sm font-medium">اعمال خودکار نرخ‌ها</p>
              <p className="text-xs text-[var(--text-muted)]">پیشنهاد اعمال نرخ‌های پیش‌فرض هنگام ساخت سفارش</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoApply}
              onClick={() => setAutoApply(!autoApply)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoApply ? 'bg-[var(--brand,#6366f1)]' : 'bg-[var(--border-primary)]'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoApply ? 'translate-x-1' : 'translate-x-6'}`} />
            </button>
          </div>

          <div className="pt-2">
            <Button variant="primary" onClick={save} loading={pending} iconStart={<Save size={16} />}>
              ذخیره تنظیمات
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
