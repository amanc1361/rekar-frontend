'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Package } from 'lucide-react';
import { Badge, Card, CardContent, Input } from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { PRODUCT_TYPE_LABELS } from '@/features/inventory/helpers';
import type { Product, ProductCategory } from '@/types/api';

type Props = {
  tenantId: string;
  initialProducts: Product[];
  categories: ProductCategory[];
};

export function ProductsClient({ tenantId, initialProducts, categories }: Props) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialProducts.filter((p) => {
      if (categoryFilter && p.category_id !== categoryFilter) return false;
      if (typeFilter && p.product_type !== typeFilter) return false;
      if (search) {
        return (
          p.name.toLowerCase().includes(lower) ||
          p.code.toLowerCase().includes(lower) ||
          p.barcode?.toLowerCase().includes(lower) ||
          p.sku?.toLowerCase().includes(lower)
        );
      }
      return true;
    });
  }, [initialProducts, search, categoryFilter, typeFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <Input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام، کد، بارکد..."
            className="ps-10"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={cn('h-10 rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
        >
          <option value="">همه دسته‌ها</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.path || c.name}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={cn('h-10 rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
        >
          <option value="">همه انواع</option>
          {Object.entries(PRODUCT_TYPE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Package size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {initialProducts.length === 0 ? 'هنوز کالایی تعریف نشده' : 'با این فیلتر کالایی پیدا نشد'}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-24">کد</th>
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start w-32">نوع</th>
                <th className="px-3 py-2 text-start w-20">واحد</th>
                <th className="px-3 py-2 text-start w-28">روش قیمت‌گذاری</th>
                <th className="px-3 py-2 w-20">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{p.code}</td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/tenants/${tenantId}/inventory/products/${p.id}`}
                      className="text-[var(--text-primary)] hover:underline"
                    >
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">
                    {PRODUCT_TYPE_LABELS[p.product_type] ?? p.product_type}
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{p.base_unit}</td>
                  <td className="px-3 py-2 text-xs text-[var(--text-tertiary)]">
                    {p.valuation_method === 'fifo' ? 'FIFO' :
                     p.valuation_method === 'weighted_average' ? 'میانگین موزون' : 'میانگین متحرک'}
                  </td>
                  <td className="px-3 py-2">
                    {p.is_active ? null : <Badge variant="warning">غیرفعال</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-[var(--text-tertiary)]">
        {filtered.length} از {initialProducts.length} کالا
      </p>
    </div>
  );
}
