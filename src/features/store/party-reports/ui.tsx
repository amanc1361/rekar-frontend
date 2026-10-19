'use client';

import { useRef, useState } from 'react';
import { SearchableSelect, type SearchableOption } from '@/components/ui';
import { listPartiesAction } from '../parties/actions';
import type { PartyType } from '../parties/types';

export const money = (v: string | number | null | undefined) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? Math.round(Math.abs(n)).toLocaleString('fa-IR') : '۰';
};
export const nature = (v: string | number) => (Number(v) > 0 ? 'بدهکار' : Number(v) < 0 ? 'بستانکار' : 'بی‌حساب');

export function downloadFile(data: string, filename: string, type: string) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** انتخاب طرف حساب با جست‌وجوی خود فروشگاه (اختیاری: فقط یک نوع) */
export function PartySelect({ tenantId, value, onChange, type, id }: {
  tenantId: string; value: string | null; onChange: (id: string | null, label: string) => void; type?: PartyType; id?: string;
}) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const search = async (q: string) => {
    const n = ++seq.current;
    setLoading(true);
    const r = await listPartiesAction(tenantId, { q, type: type ?? '', perPage: 20 });
    if (n !== seq.current) return;
    setLoading(false);
    if (r.status === 'success') setOptions(r.data.items.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}` })));
  };
  return (
    <SearchableSelect id={id} aria-label="طرف حساب" placeholder="جست‌وجوی نام یا کد طرف حساب" options={options} value={value} loading={loading}
      selectedLabel={label} onSearch={search} onChange={(pid, o) => { setLabel(o?.name ?? ''); onChange(pid, o?.name ?? ''); }} />
  );
}
