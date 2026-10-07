'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Card, CardContent, Input, Pagination } from '@/components/ui';
import { formatDate, toFa } from '@/lib/utils';
import type { Asset, AssetStatus, Category, Location, PageMeta } from '../types';
import { STATUS } from './labels';
import { NativeSelect, money } from './ui';

export function AssetsList({ tenantId, assets, meta, categories, locations, showCosts }: {
  tenantId: string; assets: Asset[]; meta?: PageMeta; categories: Category[]; locations: Location[]; showCosts: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') ?? '');
  const go = (patch: Record<string, string>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in patch)) p.delete('page');
    router.push(`${path}?${p.toString()}`);
  };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
        <form onSubmit={(e) => { e.preventDefault(); go({ q }); }} className="relative">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجوی کد، پلاک، عنوان یا سریال…" className="ps-9" aria-label="جست‌وجو" />
        </form>
        <NativeSelect value={sp.get('category_id') ?? ''} onChange={(v) => go({ category_id: v })} ariaLabel="گروه">
          <option value="">همه‌ی گروه‌ها</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
        <NativeSelect value={sp.get('location_id') ?? ''} onChange={(v) => go({ location_id: v })} ariaLabel="محل">
          <option value="">همه‌ی محل‌ها</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </NativeSelect>
        <NativeSelect value={sp.get('status') ?? ''} onChange={(v) => go({ status: v })} ariaLabel="وضعیت">
          <option value="">همه‌ی وضعیت‌ها</option>{(Object.keys(STATUS) as AssetStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
        </NativeSelect>
      </div>
      <Card><CardContent className="p-0">
        {assets.length === 0 ? <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">دارایی‌ای یافت نشد.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]"><tr>
              <th className="px-4 py-3 text-right font-medium">کد</th><th className="text-right font-medium">پلاک</th><th className="text-right font-medium">عنوان</th>
              <th className="text-right font-medium">گروه</th><th className="text-right font-medium">محل</th><th className="text-right font-medium">تاریخ بهره‌برداری</th>
              <th className="text-right font-medium">وضعیت</th>{showCosts && <><th className="text-end font-medium">بهای دفتری</th><th className="px-4 text-end font-medium">ارزش دفتری</th></>}
            </tr></thead>
            <tbody>{assets.map((a) => (
              <tr key={a.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                <td className="px-4 py-2.5 tabular-nums"><Link href={`/tenants/${tenantId}/fixed-assets/assets/${a.id}`} className="font-medium hover:underline">{a.asset_code}</Link></td>
                <td className="tabular-nums">{a.asset_tag ?? ''}</td>
                <td><Link href={`/tenants/${tenantId}/fixed-assets/assets/${a.id}`} className="hover:underline">{a.title}</Link></td>
                <td>{a.category_name}</td><td>{a.location_name}</td>
                <td className="tabular-nums">{a.in_service_date ? formatDate(a.in_service_date) : ''}</td>
                <td><Badge variant={STATUS[a.status].variant} size="sm">{STATUS[a.status].label}</Badge></td>
                {showCosts && <><td className="text-end tabular-nums">{money(a.cost)}</td><td className="px-4 text-end tabular-nums">{money(a.net_book_value)}</td></>}
              </tr>))}
            </tbody>
          </table></div>
        )}
      </CardContent></Card>
      {meta && meta.total > meta.per_page && (
        <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)]">
          <span>{toFa(meta.total)} دارایی</span>
          <Pagination page={meta.page} perPage={meta.per_page} total={meta.total} />
        </div>
      )}
    </div>
  );
}
