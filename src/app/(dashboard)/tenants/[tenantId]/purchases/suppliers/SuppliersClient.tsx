'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, User, Building2, Truck } from 'lucide-react';
import { Badge, Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { Supplier } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: Supplier[];
};

export function SuppliersClient({ tenantId, initialList }: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'person' | 'company'>('all');

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialList.filter((s) => {
      if (typeFilter !== 'all' && s.supplier_type !== typeFilter) return false;
      if (!search) return true;
      return (
        s.name.toLowerCase().includes(lower) ||
        s.code.toLowerCase().includes(lower) ||
        s.phone?.includes(search) ||
        s.national_id?.includes(search)
      );
    });
  }, [initialList, search, typeFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو نام، کد، تلفن، کد ملی..." className="ps-10" />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className={cn('h-10 rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
        >
          <option value="all">همه</option>
          <option value="person">حقیقی</option>
          <option value="company">حقوقی</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Truck size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {initialList.length === 0 ? 'هنوز تامین‌کننده تعریف نشده' : 'تامین‌کننده پیدا نشد'}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">کد</th>
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start w-20">نوع</th>
                <th className="px-3 py-2 text-start w-32">تلفن</th>
                <th className="px-3 py-2 text-end w-32">مهلت پرداخت</th>
                <th className="px-3 py-2 w-20">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{s.code}</td>
                  <td className="px-3 py-2">
                    <Link href={`/tenants/${tenantId}/purchases/suppliers/${s.id}`} className="text-[var(--text-primary)] hover:underline">
                      {s.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      {s.supplier_type === 'company' ? <Building2 size={11} /> : <User size={11} />}
                      {s.supplier_type === 'company' ? 'حقوقی' : 'حقیقی'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">{s.phone || '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                    {s.payment_terms_days > 0 ? `${s.payment_terms_days} روز` : '—'}
                  </td>
                  <td className="px-3 py-2">{!s.is_active && <Badge variant="warning">غیرفعال</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[var(--text-tertiary)]">{filtered.length} از {initialList.length} تامین‌کننده</p>
    </div>
  );
}
