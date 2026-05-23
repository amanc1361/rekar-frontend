'use client';

import { Warehouse } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Warehouse as WarehouseEntity } from '@/types/api';

type Props = {
  warehouses: WarehouseEntity[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  disabled?: boolean;
  emptyLabel?: string;
};

/**
 * WarehousePicker — select ساده برای انتخاب انبار
 *
 * اگر فقط یک انبار داریم به‌صورت خودکار آن را نشان می‌دهد.
 */
export function WarehousePicker({ warehouses, value, onChange, placeholder, disabled, emptyLabel }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={cn(
        'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
        'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none disabled:opacity-50'
      )}
    >
      <option value="">{placeholder ?? 'انبار انتخاب کنید...'}</option>
      {warehouses.length === 0 ? (
        <option value="" disabled>{emptyLabel ?? 'انباری ندارید — ابتدا یک انبار بسازید'}</option>
      ) : (
        warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.code} — {w.name}{w.is_default ? ' (پیش‌فرض)' : ''}
          </option>
        ))
      )}
    </select>
  );
}
