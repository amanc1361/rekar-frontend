import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from 'next/link';
import {
  AlertTriangle, AlertCircle, PackageX, ShoppingCart,
  ChevronLeft, Plus, Package,
} from 'lucide-react';
import { lowStockAction, listStockAction, listExpiringBatchesAction } from '@/features/inventory/actions';
import { Alert } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { StockBalance } from '@/types/api';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'هشدارهای موجودی' };

export default async function StockAlertsPage({ params }: Props) {
  const { tenantId } = await params;

  // هم low-stock (که endpoint مخصوصی دارد) و هم all stock را می‌گیریم
  // تا بتوانیم وضعیت کامل را تحلیل کنیم
  const [lowStockRes, allStockRes, expiringRes] = await Promise.all([
    lowStockAction(tenantId),
    listStockAction(tenantId),
    listExpiringBatchesAction(tenantId, 90),
  ]);

  if (lowStockRes.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{lowStockRes.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const allStock = allStockRes.status === 'success' ? allStockRes.data : [];

  // طبقه‌بندی محصولات
  const classified = allStock.map(s => classifyStock(s));

  const outOfStock = classified.filter(c => c.status === 'out');
  const critical = classified.filter(c => c.status === 'critical');
  const needsReorder = classified.filter(c => c.status === 'reorder');
  const healthy = classified.filter(c => c.status === 'healthy');

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        هشدارهای موجودی
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        محصولاتی که نیاز به سفارش مجدد دارند یا موجودی‌شان کم/تمام شده است
      </p>

      {expiringRes.status === 'success' && expiringRes.data.length > 0 && (
        <div className="mb-6 rounded-xl border border-[var(--color-warning-300,var(--border-primary))] bg-[var(--bg-primary)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center gap-2">
            <AlertTriangle size={16} className="text-[var(--warning)]" />
            <span className="font-semibold text-sm">بچ‌های در حال انقضا (۹۰ روز آینده)</span>
            <span className="text-xs text-[var(--text-muted)]">— {toFa(expiringRes.data.length)} مورد</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2 text-start">شماره بچ</th>
                  <th className="px-4 py-2 text-center">موجودی</th>
                  <th className="px-4 py-2 text-center">تاریخ انقضا</th>
                </tr>
              </thead>
              <tbody>
                {expiringRes.data.map((b) => (
                  <tr key={b.id} className="border-t border-[var(--border-primary)]">
                    <td className="px-4 py-2 font-mono" dir="ltr">{b.batch_number}</td>
                    <td className="px-4 py-2 text-center tabular-nums">{toFa(Number(b.quantity))}</td>
                    <td className="px-4 py-2 text-center text-[var(--warning)]">
                      {b.expiry_date ? formatIsoJalali(b.expiry_date) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard
          icon={PackageX}
          label="موجود نیست"
          value={toFa(outOfStock.length)}
          accent="red"
          desc="موجودی صفر یا منفی"
        />
        <KPICard
          icon={AlertCircle}
          label="بحرانی"
          value={toFa(critical.length)}
          accent="amber"
          desc="کمتر از حداقل تعیین‌شده"
        />
        <KPICard
          icon={AlertTriangle}
          label="نیاز به سفارش"
          value={toFa(needsReorder.length)}
          accent="blue"
          desc="بالاتر از حداقل، کمتر از نقطه سفارش"
        />
        <KPICard
          icon={Package}
          label="وضعیت سالم"
          value={toFa(healthy.length)}
          accent="green"
          desc="موجودی کافی"
        />
      </div>

      {/* Out of Stock */}
      <AlertSection
        title="موجود نیست"
        items={outOfStock}
        tenantId={tenantId}
        emptyMessage="هیچ محصولی بدون موجودی نیست — عالی!"
        variant="red"
        icon={PackageX}
      />

      {/* Critical */}
      <AlertSection
        title="موجودی بحرانی"
        items={critical}
        tenantId={tenantId}
        emptyMessage="هیچ محصول بحرانی نیست"
        variant="amber"
        icon={AlertCircle}
      />

      {/* Reorder needed */}
      <AlertSection
        title="نیاز به سفارش مجدد"
        items={needsReorder}
        tenantId={tenantId}
        emptyMessage="همه محصولات بالاتر از نقطه سفارش هستند"
        variant="blue"
        icon={AlertTriangle}
      />
    </TenantModulePageContainer>
  );
}

// ─── Stock classification ──────────────────────────────────────────

type StockStatus = 'out' | 'critical' | 'reorder' | 'healthy';

type ClassifiedStock = StockBalance & {
  status: StockStatus;
  qty: number;
  minLevel: number;
  reorderAt: number | null;
};

function classifyStock(s: StockBalance): ClassifiedStock {
  const qty = Number(s.quantity);
  // «حداقل موجودی» حذف شد (تصمیم مالک محصول)؛ بدون آن دسته‌ی «بحرانی» خالی می‌ماند
  // و «ناموجود» و «رسیده به نقطه سفارش» مثل قبل کار می‌کنند.
  const minLevel = 0;
  const reorderAt = s.reorder_point ? Number(s.reorder_point) : null;

  let status: StockStatus;
  if (qty <= 0) {
    status = 'out';
  } else if (qty < minLevel) {
    status = 'critical';
  } else if (reorderAt !== null && qty <= reorderAt) {
    status = 'reorder';
  } else {
    status = 'healthy';
  }

  return { ...s, status, qty, minLevel, reorderAt };
}

// ─── KPI Card ──────────────────────────────────────────────────────

function KPICard({
  icon: Icon, label, value, accent, desc,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  accent: 'green' | 'blue' | 'amber' | 'red';
  desc: string;
}) {
  const colors: Record<typeof accent, { bg: string; fg: string }> = {
    green: { bg: 'rgba(4, 120, 87, 0.1)',  fg: '#047857' },
    blue:  { bg: 'rgba(29, 78, 216, 0.1)', fg: '#1d4ed8' },
    amber: { bg: 'rgba(180, 83, 9, 0.1)',  fg: '#b45309' },
    red:   { bg: 'rgba(185, 28, 28, 0.1)', fg: '#b91c1c' },
  };
  const c = colors[accent];

  return (
    <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs text-[var(--text-tertiary)]">{label}</span>
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center"
          style={{ background: c.bg, color: c.fg }}
        >
          <Icon size={14} />
        </div>
      </div>
      <div className="text-2xl font-bold text-[var(--text-primary)] tabular">{value}</div>
      <div className="text-[11px] text-[var(--text-tertiary)] mt-1">{desc}</div>
    </div>
  );
}

// ─── Alert Section (table) ─────────────────────────────────────────

function AlertSection({
  title, items, tenantId, emptyMessage, variant, icon: Icon,
}: {
  title: string;
  items: ClassifiedStock[];
  tenantId: string;
  emptyMessage: string;
  variant: 'red' | 'amber' | 'blue';
  icon: React.ComponentType<{ size?: number; className?: string }>;
}) {
  const colors: Record<typeof variant, { fg: string; bg: string }> = {
    red:   { fg: '#b91c1c', bg: 'rgba(185, 28, 28, 0.08)' },
    amber: { fg: '#b45309', bg: 'rgba(180, 83, 9, 0.08)' },
    blue:  { fg: '#1d4ed8', bg: 'rgba(29, 78, 216, 0.08)' },
  };
  const c = colors[variant];

  return (
    <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] mb-4 overflow-hidden">
      <div
        className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-soft)]"
        style={{ background: c.bg }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: c.fg }}>
            <Icon size={16} />
          </span>
          <h2 className="font-bold text-[var(--text-primary)]">{title}</h2>
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.5)', color: c.fg }}
          >
            {toFa(items.length)}
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-8 text-sm text-[var(--text-tertiary)]">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="text-right font-normal px-4 py-2">کالا</th>
                <th className="text-right font-normal px-4 py-2">انبار</th>
                <th className="text-left font-normal px-4 py-2 tabular">موجودی</th>
                <th className="text-left font-normal px-4 py-2 tabular">حداقل</th>
                <th className="text-left font-normal px-4 py-2 tabular">نقطه سفارش</th>
                <th className="text-left font-normal px-4 py-2">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr
                  key={`${item.variant_id}-${item.warehouse_id}`}
                  className="border-t border-[var(--border-soft)] hover:bg-[var(--bg-secondary)]"
                >
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/tenants/${tenantId}/inventory/products`}
                      className="font-medium hover:text-[var(--brand-600)]"
                    >
                      {item.product_name}
                    </Link>
                    <div className="text-[10px] text-[var(--text-tertiary)] font-mono">
                      {item.product_code}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                    {item.warehouse_name}
                  </td>
                  <td
                    className="px-4 py-2.5 text-left tabular font-semibold"
                    style={{ color: c.fg }}
                  >
                    {formatNumber(item.qty)}
                    <span className="text-[10px] text-[var(--text-tertiary)] ms-1">{item.base_unit}</span>
                  </td>
                  <td className="px-4 py-2.5 text-left tabular text-[var(--text-secondary)]">
                    {formatNumber(item.minLevel)}
                  </td>
                  <td className="px-4 py-2.5 text-left tabular text-[var(--text-secondary)]">
                    {item.reorderAt !== null ? formatNumber(item.reorderAt) : '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/tenants/${tenantId}/inventory/documents/new?type=receipt&product=${item.variant_id}`}
                      className="inline-flex items-center gap-1 text-xs text-[var(--brand-600)] hover:underline"
                    >
                      <Plus size={11} />
                      ثبت رسید
                      <ChevronLeft size={11} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
