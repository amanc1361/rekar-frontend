'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Wallet, Landmark } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { updateRegisterAction } from '@/features/storefront/actions';
import type { StorefrontRegister } from '@/features/storefront/actions';
import type { CashAccountOption } from '@/features/treasury/actions';

type Props = {
  tenantId: string;
  registers: StorefrontRegister[];
  cashBoxes: CashAccountOption[];
  bankAccounts: CashAccountOption[];
};

export function RegistersManager({ tenantId, registers, cashBoxes, bankAccounts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Record<string, { cash_box_id: string; bank_account_id: string }>>(
    Object.fromEntries(
      registers.map((r) => [
        r.id,
        { cash_box_id: r.cash_box_id ?? '', bank_account_id: r.bank_account_id ?? '' },
      ]),
    ),
  );
  const [msg, setMsg] = useState<{ id: string; type: 'success' | 'error'; text: string } | null>(null);

  function setField(id: string, field: 'cash_box_id' | 'bank_account_id', value: string) {
    setEditing((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  }

  function save(register: StorefrontRegister) {
    const edit = editing[register.id];
    setMsg(null);
    startTransition(async () => {
      const result = await updateRegisterAction(tenantId, register.id, {
        cash_box_id: edit.cash_box_id || null,
        bank_account_id: edit.bank_account_id || null,
      });
      if (result.status === 'success') {
        setMsg({ id: register.id, type: 'success', text: 'اتصال خزانه ذخیره شد' });
        router.refresh();
      } else {
        setMsg({ id: register.id, type: 'error', text: result.message });
      }
    });
  }

  if (registers.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-[var(--text-tertiary)]">
          هنوز صندوقی تعریف نشده است. صندوق پیش‌فرض هنگام اولین فروش ساخته می‌شود.
        </CardContent>
      </Card>
    );
  }

  const noTreasury = cashBoxes.length === 0 && bankAccounts.length === 0;

  return (
    <div className="space-y-4">
      {noTreasury && (
        <div className="rounded-md border border-[var(--color-warning-300)] bg-[var(--color-warning-50)] p-3 text-sm text-[var(--color-warning-800)]">
          هنوز صندوق نقدی یا حساب بانکی در خزانه تعریف نکرده‌اید. ابتدا در بخش خزانه‌داری آن‌ها را بسازید.
        </div>
      )}

      {registers.map((register) => {
        const edit = editing[register.id];
        const dirty =
          edit.cash_box_id !== (register.cash_box_id ?? '') ||
          edit.bank_account_id !== (register.bank_account_id ?? '');

        return (
          <Card key={register.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">{register.name}</h3>
                  <p className="text-xs text-[var(--text-tertiary)]">کد: {register.code}</p>
                </div>
                <span
                  className={
                    register.is_active
                      ? 'text-xs rounded-full px-2 py-0.5 bg-[var(--color-success-100)] text-[var(--color-success-700)]'
                      : 'text-xs rounded-full px-2 py-0.5 bg-[var(--bg-muted)] text-[var(--text-tertiary)]'
                  }
                >
                  {register.is_active ? 'فعال' : 'غیرفعال'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* صندوق نقدی — مقصد پرداخت نقدی */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium mb-1.5">
                    <Wallet size={15} className="text-[var(--text-tertiary)]" />
                    صندوق نقدی (دریافت نقدی)
                  </label>
                  <select
                    value={edit.cash_box_id}
                    onChange={(e) => setField(register.id, 'cash_box_id', e.target.value)}
                    className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                  >
                    <option value="">— انتخاب نشده —</option>
                    {cashBoxes.map((cb) => (
                      <option key={cb.id} value={cb.id}>{cb.name}</option>
                    ))}
                  </select>
                </div>

                {/* حساب بانکی — مقصد پرداخت کارتی */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium mb-1.5">
                    <Landmark size={15} className="text-[var(--text-tertiary)]" />
                    حساب بانکی (دریافت کارتی)
                  </label>
                  <select
                    value={edit.bank_account_id}
                    onChange={(e) => setField(register.id, 'bank_account_id', e.target.value)}
                    className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                  >
                    <option value="">— انتخاب نشده —</option>
                    {bankAccounts.map((ba) => (
                      <option key={ba.id} value={ba.id}>{ba.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between mt-4">
                {msg && msg.id === register.id ? (
                  <span
                    className={
                      msg.type === 'success'
                        ? 'text-sm text-[var(--color-success-600)]'
                        : 'text-sm text-[var(--color-danger-600)]'
                    }
                  >
                    {msg.text}
                  </span>
                ) : (
                  <span />
                )}
                <Button
                  onClick={() => save(register)}
                  disabled={!dirty || pending}
                  size="sm"
                >
                  <Check size={15} />
                  ذخیره اتصال
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
