'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input, Label } from '@/components/ui';
import { createCashBoxAction, updateCashBoxAction } from '@/features/treasury/actions';
import type { CashBox } from '@/types/api';

type Props = {
  tenantId: string;
  initial?: CashBox;
};

export function CashBoxForm({ tenantId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initial?.name ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [currencyCode] = useState(initial?.currency_code ?? 'IRR');
  const [custodianName, setCustodianName] = useState(initial?.custodian_name ?? '');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? false);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = initial
        ? await updateCashBoxAction(tenantId, initial.id, {
            name, description, custodian_name: custodianName, location,
            ledger_account_id: initial.ledger_account_id ?? null,
            is_active: isActive, is_default: isDefault,
          })
        : await createCashBoxAction(tenantId, {
            code: code || undefined, name, description, currency_code: currencyCode,
            custodian_name: custodianName, location, is_default: isDefault,
          });
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/treasury/pos/cash-boxes/${result.data.id}`);
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label required>نام صندوق</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً صندوق اصلی" />
          </div>
          <div>
            <Label>کد</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="در صورت خالی، خودکار" disabled={!!initial} />
          </div>
          <div>
            <Label>ارز</Label>
            <Input value={currencyCode} disabled />
          </div>
          <div>
            <Label>مسئول صندوق</Label>
            <Input value={custodianName} onChange={(e) => setCustodianName(e.target.value)} placeholder="نام مسئول" />
          </div>
          <div className="md:col-span-2">
            <Label>محل صندوق</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="مثلاً دفتر مرکزی" />
          </div>
          <div className="md:col-span-2">
            <Label>توضیحات</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="flex items-center gap-6 pt-2 border-t border-[var(--border-primary)]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
            <span className="text-sm">پیش‌فرض</span>
          </label>
          {initial && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span className="text-sm">فعال</span>
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={() => router.back()}>انصراف</Button>
          <Button variant="primary" iconStart={<Save size={14} />} onClick={submit} loading={pending}>
            {initial ? 'ذخیره' : 'افزودن'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
