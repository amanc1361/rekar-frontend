import Link from 'next/link';
import { BarChart3, Warehouse as WarehouseIcon, PackageX } from 'lucide-react';
import { productStockAction } from '@/features/inventory/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { Product, Warehouse } from '@/types/api';

type Props = {
  tenantId: string;
  product: Product;
  warehouses: Warehouse[];
};

/**
 * ProductStockPanel — کارت موجودی فعلی کالا به‌تفکیک انبار
 *
 * موجودی هر انبار، میانگین قیمت، و ارزش ریالی را نشان می‌دهد و یک لینک
 * سریع به کاردکس همان کالا دارد. (پیش‌تر productStockAction بدون استفاده بود.)
 */
export async function ProductStockPanel({ tenantId, product, warehouses }: Props) {
  const result = await productStockAction(tenantId, product.id);
  const rows = result.status === 'success' ? result.data : [];

  const whName = (id: string) =>
    warehouses.find((w) => w.id === id)?.name ?? '—';

  const totalQty = rows.reduce((sum, r) => sum + Number(r.quantity || 0), 0);
  const totalValue = rows.reduce((sum, r) => sum + Number(r.total_value || 0), 0);
  // مبالغ فقط برای کاربر با مجوز حسابداری؛ برای بقیه سرور نمی‌فرستد و ستون‌ها نمایش داده نمی‌شوند
  const showMoney = rows.some((r) => r.avg_cost !== undefined);

  return (
    <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-primary)]">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <WarehouseIcon size={16} className="text-[var(--text-muted)]" />
          موجودی فعلی این کالا
        </h2>
        <Link
          href={`/tenants/${tenantId}/inventory/reports/kardex?product=${product.id}`}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium text-[var(--color-brand-600)] border border-[var(--color-brand-500)] hover:bg-[color-mix(in_srgb,var(--color-brand-500)_10%,transparent)] transition-colors"
        >
          <BarChart3 size={14} />
          مشاهده کاردکس
        </Link>
      </div>

      {!product.track_stock ? (
        <div className="px-5 py-6 text-center text-sm text-[var(--text-muted)]">
          ردیابی موجودی برای این کالا فعال نیست.
        </div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <PackageX size={24} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            این کالا در هیچ انباری موجودی ندارد.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-5 py-2.5 text-start font-medium">انبار</th>
                  <th className="px-5 py-2.5 text-start font-medium">موجودی</th>
                  {showMoney && <th className="px-5 py-2.5 text-start font-medium">میانگین قیمت (ریال)</th>}
                  {showMoney && <th className="px-5 py-2.5 text-start font-medium">ارزش کل (ریال)</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.warehouse_id}
                    className="border-t border-[var(--border-primary)]"
                  >
                    <td className="px-5 py-2.5 text-[var(--text-primary)]">{whName(r.warehouse_id)}</td>
                    <td className="px-5 py-2.5 text-[var(--text-primary)] tabular-nums">
                      {formatNumber(r.quantity)}
                      <span className="text-[var(--text-tertiary)] text-xs me-1"> {product.base_unit}</span>
                    </td>
                    {showMoney && <td className="px-5 py-2.5 text-[var(--text-secondary)] tabular-nums">{formatNumber(r.avg_cost ?? '')}</td>}
                    {showMoney && <td className="px-5 py-2.5 text-[var(--text-secondary)] tabular-nums">{formatNumber(r.total_value ?? '')}</td>}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-medium">
                  <td className="px-5 py-2.5 text-[var(--text-primary)]">مجموع</td>
                  <td className="px-5 py-2.5 text-[var(--text-primary)] tabular-nums">
                    {formatNumber(totalQty)}
                    <span className="text-[var(--text-tertiary)] text-xs me-1"> {product.base_unit}</span>
                  </td>
                  {showMoney && (
                    <>
                    <td className="px-5 py-2.5"></td>
                    <td className="px-5 py-2.5 text-[var(--text-primary)] tabular-nums">{formatNumber(totalValue)}</td>
                    </>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
