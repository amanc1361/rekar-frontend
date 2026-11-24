'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useRef, useState } from 'react';
import { Input, SearchableSelect, type SearchableOption } from '@/components/ui';
import { listPartiesAction } from '../parties/actions';
import type { EmployeeShareType, LineInput } from './types';

type Line = LineInput & { performer_label?: string };
const cellCls = 'h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';

/** کارکن انجام‌دهنده‌ی خدمت و سهم او (فقط ردیف خدمت فاکتور فروش). پیش‌نمایش سهم از خالص ردیف؛ رقم ذخیره‌شده را سرور حساب می‌کند. */
export function EmployeeShareRow({ tenantId, line, net, onChange }: {
  tenantId: string; line: Line; net: bigint; onChange: (patch: Partial<Line>) => void;
}) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const search = async (q: string) => {
    const n = ++seq.current;
    setLoading(true);
    const r = await listPartiesAction(tenantId, { type: 'employee', q, perPage: 20 });
    if (n !== seq.current) return;
    setLoading(false);
    if (r.status === 'success') setOptions(r.data.items.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}` })));
  };
  const type = line.employee_share_type ?? '';
  const pct = Number(line.employee_share_percent || 0);
  const preview = type === 'percentage' ? (net * BigInt(Math.round(pct * 10000))) / 1000000n
    : type === 'fixed_amount' ? BigInt(Math.round(Number((line.employee_share_amount || '0').replace(/,/g, '')))) : 0n;
  const over = type === 'fixed_amount' && preview > net;
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
      <span>کارکن انجام‌دهنده:</span>
      <div className="w-56">
        <SearchableSelect aria-label="کارکن انجام‌دهنده" placeholder="جست‌وجوی کارکن" options={options} value={line.performed_by_party_id ?? null} loading={loading}
          selectedLabel={line.performer_label ?? ''} onSearch={search}
          onChange={(id, o) => onChange({ performed_by_party_id: id, performer_label: o?.name ?? '', ...(id ? {} : { employee_share_type: '', employee_share_percent: '', employee_share_amount: '' }) })} />
      </div>
      {line.performed_by_party_id && (<>
        <span>سهم کارکن:</span>
        <select aria-label="نوع سهم کارکن" className={cellCls} value={type} onChange={(e) => onChange({ employee_share_type: e.target.value as '' | EmployeeShareType })}>
          <option value="">بدون سهم</option><option value="percentage">درصد</option><option value="fixed_amount">مبلغ</option>
        </select>
        {type === 'percentage' && (
          <Input aria-label="درصد سهم کارکن" inputMode="decimal" dir="ltr" className="h-8 w-20" value={line.employee_share_percent ?? ''}
            onChange={(e) => onChange({ employee_share_percent: e.target.value })} />
        )}
        {type === 'fixed_amount' && (
          <MoneyInput aria-label="مبلغ سهم کارکن" className="h-8 w-32" value={line.employee_share_amount ?? ''}
            onChange={(value) => onChange({ employee_share_amount: value })} />
        )}
        {type && (
          <span className={over || pct > 100 ? 'text-[var(--danger)]' : ''}>
            = {preview.toLocaleString('fa-IR')} ریال{type === 'percentage' && ' از خالص ردیف'}{over && ' (بیش از خالص ردیف)'}{pct > 100 && ' (درصد بیش از ۱۰۰)'}
          </span>
        )}
      </>)}
    </div>
  );
}
