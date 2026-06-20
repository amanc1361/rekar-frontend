import Link from 'next/link';
import {
  ArrowRight, Building, DollarSign, TrendingDown, Calendar,
  User, MapPin, Hash, FileText, Calculator,
} from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getAssetAction,
  listAssetDepHistoryAction,
  listAssetDisposalsAction,
  listAssetMaintenanceAction,
} from '@/features/fixedassets/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { AssetDetailActions } from './AssetDetailActions';
import type { AssetStatus, DepreciationMethod } from '@/features/fixedassets/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'دارایی' };

const STATUS_LABEL: Record<AssetStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  active:       { label: 'فعال',          variant: 'success' },
  under_repair: { label: 'در حال تعمیر',   variant: 'warning' },
  idle:         { label: 'متوقف',          variant: 'default' },
  disposed:     { label: 'واگذار شده',     variant: 'danger' },
  written_off:  { label: 'معدوم شده',      variant: 'danger' },
};

const METHOD_LABEL: Record<DepreciationMethod, string> = {
  straight_line:        'خطی',
  declining:            'نزولی',
  units_of_production:  'واحد تولید',
};

export default async function AssetDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [result, historyR, disposalsR, maintenanceR] = await Promise.all([
    getAssetAction(tenantId, id),
    listAssetDepHistoryAction(tenantId, id),
    listAssetDisposalsAction(tenantId, id),
    listAssetMaintenanceAction(tenantId, id),
  ]);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const a = result.data;
  const usefulLifeYears = Math.round(a.useful_life_months / 12);
  const depreciableBase = Number(a.acquisition_cost) - Number(a.salvage_value);
  const depProgress = depreciableBase > 0
    ? Math.round((Number(a.accumulated_depreciation) / depreciableBase) * 100)
    : 0;
  const remainingMonths = Math.max(0, a.useful_life_months - Math.round((Number(a.accumulated_depreciation) / depreciableBase) * a.useful_life_months));

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Building size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold">{a.name}</h1>
            <Badge variant={STATUS_LABEL[a.status].variant} size="sm">
              {STATUS_LABEL[a.status].label}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <Hash size={12} />
            <span className="font-mono tabular-nums">{a.asset_no}</span>
            <span>•</span>
            <Link
              href={`/tenants/${tenantId}/fixed-assets/categories`}
              className="hover:underline"
            >
              {a.category_name}
            </Link>
          </p>
        </div>
        <AssetDetailActions tenantId={tenantId} asset={a} />
      </div>

      {a.status === 'disposed' && (
        <Alert variant="warning" className="mb-4">
          این دارایی در تاریخ {a.disposal_date ? formatDate(a.disposal_date) : ''} واگذار شده است
          {Number(a.disposal_amount) > 0 && (
            <> به مبلغ <span className="font-bold tabular-nums">{formatNumber(a.disposal_amount)}</span> ریال</>
          )}
          .
        </Alert>
      )}

      {/* ۴ آمار کلیدی */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <DollarSign size={13} /> بهای تمام‌شده
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(a.acquisition_cost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <TrendingDown size={13} /> استهلاک انباشته
            </div>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">
              {formatNumber(a.accumulated_depreciation)}
            </p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{toFa(depProgress)}٪ از مبنای استهلاک</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calculator size={13} /> ارزش دفتری
            </div>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">
              {formatNumber(a.book_value)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calendar size={13} /> عمر باقی‌مانده
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{toFa(remainingMonths)} ماه</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">از {toFa(a.useful_life_months)} ماه کل</p>
          </CardContent>
        </Card>
      </div>

      {/* نوار پیشرفت استهلاک */}
      <Card className="mb-5">
        <CardContent className="p-5">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="font-semibold">پیشرفت استهلاک</h2>
            <span className="text-sm text-[var(--text-tertiary)]">{toFa(depProgress)}٪</span>
          </div>
          <div className="w-full bg-[var(--bg-secondary)] rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-[var(--brand-primary)] transition-all"
              style={{ width: `${Math.min(100, depProgress)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-[var(--text-tertiary)] mt-2">
            <span>۰</span>
            <span>مبنای استهلاک: <span className="tabular-nums font-medium">{formatNumber(depreciableBase)}</span> ریال</span>
          </div>
        </CardContent>
      </Card>

      {/* جزئیات در دو ستون */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <FileText size={15} /> شناسایی
            </h3>
            <dl className="space-y-2 text-sm">
              <Row label="شماره دارایی" value={a.asset_no} mono />
              <Row label="گروه" value={`${a.category_code} — ${a.category_name}`} />
              {a.serial_no && <Row label="شماره سریال" value={toFa(a.serial_no)} mono />}
              {a.description && <Row label="توضیحات" value={a.description} />}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Calendar size={15} /> تاریخ‌ها
            </h3>
            <dl className="space-y-2 text-sm">
              <Row label="تاریخ خرید" value={formatDate(a.purchase_date)} />
              <Row label="تاریخ بهره‌برداری" value={formatDate(a.in_service_date)} />
              {a.last_depreciated_date && (
                <Row label="آخرین استهلاک" value={formatDate(a.last_depreciated_date)} />
              )}
              <Row label="تاریخ ثبت" value={formatDate(a.created_at)} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Calculator size={15} /> پارامترهای استهلاک
            </h3>
            <dl className="space-y-2 text-sm">
              <Row label="روش" value={METHOD_LABEL[a.depreciation_method]} />
              <Row label="عمر مفید" value={`${toFa(usefulLifeYears)} سال (${toFa(a.useful_life_months)} ماه)`} />
              <Row label="ارزش اسقاط" value={`${formatNumber(a.salvage_value)} ریال`} />
              {a.depreciation_method === 'declining' && Number(a.declining_rate) > 0 && (
                <Row label="نرخ سالانه" value={`${toFa((Number(a.declining_rate) * 100).toFixed(1))}٪`} />
              )}
              {a.depreciation_method === 'units_of_production' && Number(a.total_units) > 0 && (
                <>
                  <Row label="کل واحدهای قابل تولید" value={`${formatNumber(a.total_units)} واحد`} />
                  <Row label="واحدهای تولیدشده تاکنون" value={`${formatNumber(a.units_produced_to_date)} واحد`} />
                </>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <MapPin size={15} /> محل و امانت‌دار
            </h3>
            <dl className="space-y-2 text-sm">
              {a.location && <Row label="محل استقرار" value={a.location} />}
              {a.custodian_employee_name && (
                <Row
                  label="پرسنل امانت‌دار"
                  value={
                    <Link
                      href={`/tenants/${tenantId}/payroll/employees/${a.custodian_employee_id}`}
                      className="text-[var(--brand-primary)] hover:underline flex items-center gap-1"
                    >
                      <User size={11} /> {a.custodian_employee_name}
                    </Link>
                  }
                />
              )}
              {!a.location && !a.custodian_employee_name && (
                <p className="text-xs text-[var(--text-tertiary)]">اطلاعاتی ثبت نشده</p>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* تاریخچه استهلاک */}
      {historyR.status === 'success' && historyR.data.length > 0 && (
        <Card className="mt-4">
          <CardContent className="p-0">
            <div className="p-5 border-b border-[var(--border-secondary)]">
              <h2 className="font-semibold">تاریخچه استهلاک</h2>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                {toFa(historyR.data.length)} رکورد ماهانه ثبت شده
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-3 py-2">دوره</th>
                    <th className="text-end font-medium px-3 py-2">ارزش دفتری ابتدا</th>
                    <th className="text-end font-medium px-3 py-2">استهلاک</th>
                    <th className="text-end font-medium px-3 py-2">ارزش دفتری پایان</th>
                  </tr>
                </thead>
                <tbody>
                  {historyR.data.map((l) => (
                    <tr key={l.id} className="border-t border-[var(--border-secondary)]">
                      <td className="px-3 py-2">
                        <Link
                          href={`/tenants/${tenantId}/fixed-assets/depreciation/${l.period_id}`}
                          className="font-mono text-xs tabular-nums text-[var(--brand-primary)] hover:underline"
                        >
                          {formatDate(l.created_at)}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(l.opening_book_value)}</td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(l.depreciation_amount)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(l.closing_book_value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* تاریخچه واگذاری */}
      {disposalsR.status === 'success' && disposalsR.data.length > 0 && (
        <Card className="mt-4">
          <CardContent className="p-0">
            <div className="p-5 border-b border-[var(--border-secondary)]">
              <h2 className="font-semibold">تاریخچه واگذاری</h2>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                {toFa(disposalsR.data.length)} مورد ثبت شده
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-3 py-2">شماره</th>
                    <th className="text-right font-medium px-3 py-2">تاریخ</th>
                    <th className="text-right font-medium px-3 py-2">نوع</th>
                    <th className="text-end font-medium px-3 py-2">ارزش دفتری</th>
                    <th className="text-end font-medium px-3 py-2">مبلغ</th>
                    <th className="text-end font-medium px-3 py-2">سود/زیان</th>
                  </tr>
                </thead>
                <tbody>
                  {disposalsR.data.map((d) => {
                    const gl = Number(d.gain_loss);
                    return (
                      <tr key={d.id} className="border-t border-[var(--border-secondary)]">
                        <td className="px-3 py-2 font-mono text-xs tabular-nums">
                          <Link
                            href={`/tenants/${tenantId}/fixed-assets/disposals/${d.id}`}
                            className="text-[var(--brand-primary)] hover:underline"
                          >
                            {d.disposal_no}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-[var(--text-tertiary)]">{formatDate(d.disposal_date)}</td>
                        <td className="px-3 py-2 text-[var(--text-tertiary)]">{d.disposal_type}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(d.book_value_snapshot)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(d.sale_amount)}</td>
                        <td className={`px-3 py-2 text-end tabular-nums font-bold ${
                          gl > 0 ? 'text-[var(--brand-success)]' : gl < 0 ? 'text-[var(--brand-danger)]' : ''
                        }`}>{formatNumber(Math.abs(gl))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* تاریخچه تعمیرات */}
      {maintenanceR.status === 'success' && maintenanceR.data.length > 0 && (
        <Card className="mt-4">
          <CardContent className="p-0">
            <div className="p-5 border-b border-[var(--border-secondary)]">
              <h2 className="font-semibold">تاریخچه تعمیرات</h2>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                {toFa(maintenanceR.data.length)} رکورد ثبت شده
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-3 py-2">شماره</th>
                    <th className="text-right font-medium px-3 py-2">تاریخ</th>
                    <th className="text-right font-medium px-3 py-2">شرح</th>
                    <th className="text-center font-medium px-3 py-2">سرمایه‌ای</th>
                    <th className="text-end font-medium px-3 py-2">هزینه</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenanceR.data.map((m) => (
                    <tr key={m.id} className="border-t border-[var(--border-secondary)]">
                      <td className="px-3 py-2 font-mono text-xs tabular-nums">
                        <Link
                          href={`/tenants/${tenantId}/fixed-assets/maintenance/${m.id}`}
                          className="text-[var(--brand-primary)] hover:underline"
                        >
                          {m.maintenance_no}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[var(--text-tertiary)]">{formatDate(m.maintenance_date)}</td>
                      <td className="px-3 py-2 max-w-md truncate" title={m.description}>{m.description}</td>
                      <td className="px-3 py-2 text-center text-xs">
                        {m.capitalize ? <span className="text-[var(--brand-primary)]">✓</span> : '—'}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums font-bold">{formatNumber(m.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/fixed-assets/assets`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست دارایی‌ها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}

function Row({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-secondary)] pb-1.5 last:border-0">
      <dt className="text-[var(--text-tertiary)] text-xs">{label}</dt>
      <dd className={`font-medium ${mono ? 'font-mono tabular-nums text-xs' : ''}`}>{value}</dd>
    </div>
  );
}
