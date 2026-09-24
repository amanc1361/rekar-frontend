'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Package } from 'lucide-react';
import {
  Badge,
  DataTable,
  EmptyState,
  Input,
  Select,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { PRODUCT_TYPE_LABELS } from '@/features/inventory/helpers';
import { toFa } from '@/lib/utils';

// مقدار موجودی: جداکننده‌ی هزارگان + حداکثر ۴ رقم اعشار، با ارقام فارسی
const formatQty = (n: number) => toFa(n.toLocaleString('en-US', { maximumFractionDigits: 4 }));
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

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'code',
      header: 'کد',
      width: 'w-24',
      render: (product) => (
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
          {product.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'نام',
      render: (product) => (
        <Link
          href={`/tenants/${tenantId}/inventory/products/${product.id}`}
          className="text-[var(--text-primary)] hover:underline"
        >
          {product.name}
        </Link>
      ),
    },
    {
      key: 'barcode',
      header: 'بارکد',
      width: 'w-32',
      render: (product) =>
        product.barcode ? (
          <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]" dir="ltr">
            {product.barcode}
          </span>
        ) : (
          <span className="text-xs text-[var(--text-tertiary)]">—</span>
        ),
    },
    {
      key: 'stock',
      header: 'موجودی',
      width: 'w-28',
      numeric: true,
      render: (product) => {
        if (!product.track_stock || product.stock_quantity === undefined) {
          return <span className="text-xs text-[var(--text-tertiary)]">—</span>;
        }
        const qty = Number(product.stock_quantity);
        return (
          <span
            className={
              qty < 0
                ? 'text-[var(--danger)]'
                : qty === 0
                  ? 'text-[var(--text-tertiary)]'
                  : 'text-[var(--text-primary)]'
            }
          >
            {formatQty(qty)}
            <span className="ms-1 text-[10px] text-[var(--text-tertiary)]">{product.base_unit}</span>
          </span>
        );
      },
    },
    {
      key: 'type',
      header: 'نوع',
      width: 'w-32',
      render: (product) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {PRODUCT_TYPE_LABELS[product.product_type] ?? product.product_type}
        </span>
      ),
    },
    {
      key: 'unit',
      header: 'واحد',
      width: 'w-20',
      render: (product) => (
        <span className="text-xs text-[var(--text-secondary)]">{product.base_unit}</span>
      ),
    },
    {
      key: 'valuation',
      header: 'روش قیمت‌گذاری',
      width: 'w-28',
      render: (product) => (
        <span className="text-xs text-[var(--text-tertiary)]">
          {product.valuation_method === 'fifo'
            ? 'FIFO'
            : product.valuation_method === 'weighted_average'
              ? 'میانگین موزون'
              : 'میانگین متحرک'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-20',
      render: (product) =>
        product.is_active ? null : <Badge variant="warning">غیرفعال</Badge>,
    },
  ];

  return (
    <div className="space-y-4">
      <TableToolbar
        search={
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="جستجو بر اساس نام، کد، بارکد..."
            aria-label="جستجوی کالاها"
            iconStart={<Search size={14} />}
          />
        }
        filters={
          <>
            <Select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="دسته کالا"
              wrapperClassName="w-44"
            >
              <option value="">همه دسته‌ها</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.path || category.name}
                </option>
              ))}
            </Select>
            <Select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="نوع کالا"
              wrapperClassName="w-36"
            >
              <option value="">همه انواع</option>
              {Object.entries(PRODUCT_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </Select>
          </>
        }
        resultCount={`${toFa(filtered.length)} از ${toFa(initialProducts.length)} کالا`}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(product) => product.id}
        minWidth={720}
        caption="فهرست کالاها"
        empty={
          <EmptyState
            icon={Package}
            title={
              initialProducts.length === 0
                ? 'هنوز کالایی تعریف نشده'
                : 'با این فیلتر کالایی پیدا نشد'
            }
          />
        }
      />
    </div>
  );
}
