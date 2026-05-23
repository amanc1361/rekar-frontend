'use client';

import { useState, useEffect } from 'react';
import { Wallet, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { listCashBoxesAction } from '../actions';
import type { CashBox } from '@/types/api';

type Props = {
  tenantId: string;
  value: CashBox | null;
  onChange: (cb: CashBox | null) => void;
  disabled?: boolean;
  placeholder?: string;
};

export function CashBoxPicker({ tenantId, value, onChange, disabled, placeholder }: Props) {
  const [items, setItems] = useState<CashBox[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const r = await listCashBoxesAction(tenantId, true);
      if (cancelled) return;
      if (r.status === 'success') setItems(r.data);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId]);

  if (value) {
    return (
      <div className="flex items-center gap-2 h-11 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <Wallet size={14} className="text-[var(--text-tertiary)] shrink-0" />
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{value.code}</span>
        <span className="text-sm text-[var(--text-primary)] truncate flex-1">{value.name}</span>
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
        const cb = items.find(i => i.id === e.target.value);
        if (cb) onChange(cb);
      }}
      className={cn(
        'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
        'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
      )}
    >
      <option value="" disabled>{placeholder ?? 'انتخاب صندوق...'}</option>
      {items.map(cb => (
        <option key={cb.id} value={cb.id}>{cb.code} — {cb.name}</option>
      ))}
    </select>
  );
}
