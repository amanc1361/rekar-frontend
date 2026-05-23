'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, User, Building2 } from 'lucide-react';
import { Badge, Input } from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import type { Customer } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: Customer[];
};

export function CustomersClient({ tenantId, initialList }: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'person' | 'company'>('all');

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialList.filter((c) => {
      if (typeFilter !== 'all' && c.customer_type !== typeFilter) return false;
      if (!search) return true;
      return (
        c.name.toLowerCase().includes(lower) ||
        c.code.toLowerCase().includes(lower) ||
        c.phone?.includes(search) ||
        c.national_id?.includes(search)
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
          <User size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {initialList.length === 0 ? 'هنوز مشتری تعریف نشده' : 'مشتری پیدا نشد'}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">کد</th>
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start w-20">نوع</th>
                <th className="px-3 py-2 text-start w-32">تلفن</th>
                <th className="px-3 py-2 text-end w-36">سقف اعتبار</th>
                <th className="px-3 py-2 w-20">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{c.code}</td>
                  <td className="px-3 py-2">
                    <Link href={`/tenants/${tenantId}/sales/customers/${c.id}`} className="text-[var(--text-primary)] hover:underline">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      {c.customer_type === 'company' ? <Building2 size={11} /> : <User size={11} />}
                      {c.customer_type === 'company' ? 'حقوقی' : 'حقیقی'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">{c.phone || '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">{Number(c.credit_limit) > 0 ? formatNumber(c.credit_limit) : '—'}</td>
                  <td className="px-3 py-2">{!c.is_active && <Badge variant="warning">غیرفعال</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[var(--text-tertiary)]">{filtered.length} از {initialList.length} مشتری</p>
    </div>
  );
}
