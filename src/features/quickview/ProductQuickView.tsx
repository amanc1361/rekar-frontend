'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Loader2, Package } from 'lucide-react';
import {
  kardexAction,
  listWarehousesAction,
  productStockAction,
} from '@/features/inventory/actions';
import { formatNumber } from '@/lib/utils/format';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { StockMovement, Warehouse } from '@/types/api';
import type { ProductDetail } from '@/features/inventory/catalog/types';
import { getProductDetailAction } from '@/features/inventory/catalog/actions';

type StockRow = { warehouse_id: string; quantity: string; avg_cost: string };

const INBOUND = new Set(['in', 'transfer_in', 'adjustment_in', 'opening']);
const MOVE_LABEL: Record<string, string> = {
  in: 'ورود', out: 'خروج', transfer_in: 'انتقال به', transfer_out: 'انتقال از',
  adjustment_in: 'اضافه انبار', adjustment_out: 'کسر انبار', opening: 'اول دوره',
};

/** شش ماه اخیر — برای آخرین خرید و گردش اخیر کافی است و کوئری را سبک نگه می‌دارد */
function sixMonthsAgo(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 6);
  return d.toISOString().slice(0, 10);
}

export function ProductQuickView({ tenantId, productId }: { tenantId: string; productId: string }) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [stock, setStock] = useState<StockRow[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [moves, setMoves] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    // جزئیات کالا، سپس موجودی و کاردکسِ گونه‌ی پیش‌فرض (موازی)
    getProductDetailAction(tenantId, productId)
      .then(async (p) => {
        if (!alive) return;
        if (p.status !== 'success') {
          setError(p.message);
          return;
        }
        const variantId = (p.data.variants.find((v) => v.is_default) ?? p.data.variants[0])?.id ?? productId;
        const [s, w, k] = await Promise.all([
          productStockAction(tenantId, variantId),
          listWarehousesAction(tenantId),
          kardexAction(tenantId, variantId, { from_date: sixMonthsAgo() }),
        ]);
        if (!alive) return;
        setProduct(p.data);
        if (s.status === 'success') setStock(s.data);
        if (w.status === 'success') setWarehouses(w.data);
        if (k.status === 'success') setMoves(k.data.movements ?? []);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tenantId, productId]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 size={20} className="animate-spin text-[var(--text-tertiary)]" />
      </div>
    );
  }
  if (error || !product) {
    return <p className="py-8 text-center text-sm text-[var(--danger)]">{error ?? 'کالا پیدا نشد'}</p>;
  }

  const whName = (id: string) => warehouses.find((w) => w.id === id)?.name ?? '—';
  const totalQty = stock.reduce((s, r) => s + Number(r.quantity || 0), 0);
  const lastPurchase = [...moves]
    .reverse()
    .find((m) => m.movement_type === 'in' && Number(m.unit_cost) > 0);
  const recent = [...moves].reverse().slice(0, 6);
  const tracksStock = (product as { track_stock?: boolean }).track_stock !== false;
  const salePrice =
    (product as { sale_price?: string; base_price?: string }).sale_price ??
    (product as { base_price?: string }).base_price;

  return (
    <div className="space-y-5 text-sm">
      {/* سربرگ */}
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-secondary)]">
          {(product.images.find((i) => i.is_primary) ?? product.images[0])?.card_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={(product.images.find((i) => i.is_primary) ?? product.images[0])?.card_url} alt="" className="h-11 w-11 rounded-xl object-cover" />
          ) : (
            <Package size={20} className="text-[var(--text-tertiary)]" />
          )}
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-[var(--text-primary)]">{product.name}</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            <span className="font-mono">{product.code}</span>
            {' · '}
            واحد: {product.base_unit_name}
          </p>
        </div>
      </div>

      {/* اعداد کلیدی */}
      <div className="grid grid-cols-2 gap-2">
        <Stat
          label="موجودی کل"
          value={tracksStock ? formatNumber(String(totalQty)) : 'ردیابی نمی‌شود'}
          tone={tracksStock && totalQty <= 0 ? 'danger' : undefined}
        />
        {/* بها فقط برای کاربر با مجوز حسابداری؛ برای بقیه سرور نمی‌فرستد */}
        {lastPurchase?.unit_cost !== undefined && (
          <Stat
            label="آخرین خرید"
            value={formatNumber(lastPurchase.unit_cost)}
            hint={formatIsoJalali(lastPurchase.movement_date)}
          />
        )}
        {salePrice && Number(salePrice) > 0 && <Stat label="قیمت فروش" value={formatNumber(salePrice)} />}
        {stock.length > 0 && stock[0]?.avg_cost !== undefined && (
          <Stat
            label="میانگین بها"
            value={formatNumber(String(Math.round(Number(stock[0]?.avg_cost || 0))))}
          />
        )}
      </div>

      {/* موجودی هر انبار */}
      {tracksStock && stock.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-xs font-medium text-[var(--text-tertiary)]">موجودی به تفکیک انبار</h3>
          <div className="divide-y divide-[var(--border-primary)] rounded-lg border border-[var(--border-primary)]">
            {stock.map((r) => (
              <div key={r.warehouse_id} className="flex items-center justify-between px-3 py-2">
                <span className="text-[var(--text-secondary)]">{whName(r.warehouse_id)}</span>
                <span className={`tabular-nums ${Number(r.quantity) <= 0 ? 'text-[var(--danger)]' : ''}`}>
                  {formatNumber(r.quantity)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* گردش اخیر */}
      {recent.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-xs font-medium text-[var(--text-tertiary)]">گردش اخیر</h3>
          <div className="space-y-1">
            {recent.map((m) => {
              const inbound = INBOUND.has(m.movement_type) ? Number(m.quantity) >= 0 : Number(m.quantity) < 0;
              return (
                <div key={m.id} className="flex items-center gap-2 text-xs">
                  {inbound ? (
                    <ArrowDownLeft size={13} className="shrink-0 text-[var(--success)]" />
                  ) : (
                    <ArrowUpRight size={13} className="shrink-0 text-[var(--danger)]" />
                  )}
                  <span className="w-16 shrink-0 text-[var(--text-tertiary)]">
                    {formatIsoJalali(m.movement_date)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[var(--text-secondary)]">
                    {MOVE_LABEL[m.movement_type] ?? m.movement_type} · {whName(m.warehouse_id)}
                  </span>
                  <span className="tabular-nums">{formatNumber(String(Math.abs(Number(m.quantity))))}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ادامه در صفحه‌ی کامل — هر کدام در نوار تب، تب خودش را می‌گیرد */}
      <div className="flex gap-2 pt-1">
        <Link
          href={`/tenants/${tenantId}/inventory/reports/kardex?product=${productId}`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-primary)] px-3 py-2 text-xs hover:bg-[var(--bg-secondary)]"
        >
          کاردکس کامل
        </Link>
        <Link
          href={`/tenants/${tenantId}/inventory/products/${productId}`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-primary)] px-3 py-2 text-xs hover:bg-[var(--bg-secondary)]"
        >
          <ExternalLink size={12} />
          صفحه‌ی کالا
        </Link>
      </div>
    </div>
  );
}

function Stat({
  label, value, hint, tone,
}: { label: string; value: string; hint?: string; tone?: 'danger' }) {
  return (
    <div className="rounded-lg bg-[var(--bg-secondary)] px-3 py-2.5">
      <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
      <div
        className={`mt-0.5 truncate text-base font-semibold tabular-nums ${
          tone === 'danger' ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'
        }`}
      >
        {value}
      </div>
      {hint && <div className="text-[10px] text-[var(--text-tertiary)]">{hint}</div>}
    </div>
  );
}
