'use client';

import { useState, useEffect } from 'react';
import { Landmark, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { listBanksAction } from '../actions';
import type { BankAccount } from '@/types/api';

type Props = {
  tenantId: string;
  value: BankAccount | null;
  onChange: (b: BankAccount | null) => void;
  disabled?: boolean;
  placeholder?: string;
};

export function BankAccountPicker({ tenantId, value, onChange, disabled, placeholder }: Props) {
  const [items, setItems] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const r = await listBanksAction(tenantId, true);
      if (cancelled) return;
      if (r.status === 'success') setItems(r.data);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId]);

  if (value) {
    return (
      <div className="flex items-center gap-2 h-11 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <Landmark size={14} className="text-[var(--text-tertiary)] shrink-0" />
        <span className="text-sm text-[var(--text-primary)] truncate flex-1">{value.bank_name} — {value.name}</span>
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0" dir="ltr">{value.account_number}</span>
        {!disabled && (
          <button type="button" onClick={() => onChange(null)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]" aria-label="حذف">
            <X size={14} />
          </button>
        )}
      </div>
    );
  }

  return (
    <select
      value=""
      disabled={disabled || loading}
      onChange={(e) => {
        const b = items.find(i => i.id === e.target.value);
        if (b) onChange(b);
      }}
      className={cn(
        'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
        'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
      )}
    >
      <option value="" disabled>{placeholder ?? 'انتخاب حساب بانکی...'}</option>
      {items.map(b => (
        <option key={b.id} value={b.id}>{b.bank_name} — {b.name} ({b.account_number})</option>
      ))}
    </select>
  );
}
