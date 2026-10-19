import Link from 'next/link';
import { Boxes, Building, Calculator, ClipboardCheck, FileBarChart, MapPin, Plus } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Button, Card, CardContent } from '@/components/ui';
import { runReportAction } from '@/features/fixedassets/actions';
import { STATUS } from '@/features/fixedassets/components/labels';
import { money } from '@/features/fixedassets/components/format';
import { loadBase } from '@/features/fixedassets/server/load';
import type { AssetStatus } from '@/features/fixedassets/types';
import { toFa } from '@/lib/utils';

export const metadata = { title: 'دارایی ثابت' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const base = await loadBase(tenantId);
  const reg = base.can.reports ? await runReportAction(tenantId, 'register', { per_page: '1000' }) : null;
  const rows = reg?.status === 'success' ? reg.data.data.rows : [];
  const totals = reg?.status === 'success' ? reg.data.data.totals ?? {} : {};
  const byStatus = rows.reduce<Record<string, number>>((m, r) => ({ ...m, [String(r.status)]: (m[String(r.status)] ?? 0) + 1 }), {});
  const b = `/tenants/${tenantId}/fixed-assets`;
  const links = [
    { href: `${b}/assets`, icon: Building, title: 'دارایی‌ها', d: 'کارت دارایی، تحصیل، انتقال، فروش و اسقاط' },
    { href: `${b}/depreciation`, icon: Calculator, title: 'استهلاک', d: 'پیش‌نمایش و ثبت گروهی استهلاک دوره' },
    { href: `${b}/categories`, icon: Boxes, title: 'گروه‌های دارایی', d: 'پیش‌فرض‌های عمر و روش استهلاک' },
    { href: `${b}/locations`, icon: MapPin, title: 'محل‌ها و تحویل‌گیرندگان', d: 'محل استقرار و مسئول' },
    { href: `${b}/counts`, icon: ClipboardCheck, title: 'شمارش فیزیکی', d: 'کنترل وجود و وضعیت اموال' },
    { href: `${b}/reports`, icon: FileBarChart, title: 'گزارش‌ها', d: 'دفتر دارایی‌ها، استهلاک، واگذاری، تطبیق' },
  ];
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mb-5 mt-1 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">دارایی ثابت</h1>
          <p className="mt-1 text-sm text-[var(--text-tertiary)]">چرخه‌ی کامل دارایی از تحصیل تا واگذاری؛ آثار مالی از راه موتور ثبت حسابداری</p>
        </div>
        {base.can.create && <Link href={`${b}/assets/new`}><Button iconStart={<Plus size={14} />}>دارایی جدید</Button></Link>}
      </div>
      {reg?.status === 'success' && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['تعداد دارایی‌ها', toFa(rows.length)], ...(base.can.costs ? [['بهای دفتری', money(totals.cost as string)],
            ['استهلاک انباشته', money(totals.accumulated_depreciation as string)], ['ارزش دفتری', money(totals.net_book_value as string)]] : [])].map(([k, v]) => (
            <Card key={k}><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">{k}</p><p className="mt-1 text-xl font-semibold tabular-nums">{v}</p></CardContent></Card>
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2 text-xs">
          {(Object.keys(STATUS) as AssetStatus[]).filter((s) => byStatus[s]).map((s) => (
            <Link key={s} href={`${b}/assets?status=${s}`} className="rounded-full border border-[var(--border-primary)] px-3 py-1 hover:bg-[var(--interactive-hover)]">
              {STATUS[s].label}: {toFa(byStatus[s])}
            </Link>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>
            <Card className="h-full transition-colors hover:border-[var(--border-focus)]"><CardContent className="flex items-start gap-3 p-4">
              <l.icon size={20} className="mt-0.5 text-[var(--module-fixed-assets)]" />
              <div><p className="font-medium">{l.title}</p><p className="mt-0.5 text-xs text-[var(--text-tertiary)]">{l.d}</p></div>
            </CardContent></Card>
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
