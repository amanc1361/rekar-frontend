'use client';

import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { goodsMovementXlsxUrl } from '@/features/reports/xlsxUrls';
import { useState, useTransition } from 'react';
import { Search, FileBarChart } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { goodsMovementAction, type GoodsMovementRow } from '@/features/inventory/actions/stock';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { todayIsoDate, isoToJalali, jalaliToIso } from '@/lib/utils/jalali';
import type { Warehouse } from '@/types/api';

type Props = {
  tenantId: string;
  warehouses: Warehouse[];
};

// بازه‌ی پیش‌فرض: ابتدای سال شمسی جاری (فروردین ۱) تا امروز
function defaultRange(): { start: string; end: string } {
  const today = todayIsoDate();
  const jToday = isoToJalali(today);
  const start = jToday ? jalaliToIso({ year: jToday.year, month: 1, day: 1 }) : today;
  return { start, end: today };
}

/**
 * GoodsMovementClient — گزارش گردش کالا با فیلتر بازه و انبار.
 * برای هر کالا: اول دوره، ورود، خروج، پایان دوره (تعدادی و ریالی).
 */
export function GoodsMovementClient({ tenantId, warehouses }: Props) {
  // پیش‌فرض: ابتدای سال شمسی جاری تا امروز
  const range = defaultRange();
  const [fromDate, setFromDate] = useState(range.start);
  const [toDate, setToDate] = useState(range.end);
  const [warehouseId, setWarehouseId] = useState('');
  const [rows, setRows] = useState<GoodsMovementRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();

  const runReport = () => {
    setError(null);
    startTransition(async () => {
      const res = await goodsMovementAction(tenantId, {
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        warehouse_id: warehouseId || undefined,
      });
      if (res.status === 'success') {
        setRows(res.data);
      } else {
        setError(res.message);
        setRows(null);
      }
    });
  };

  // مجموع‌ها
  // جمع ستون‌ها — هم ارزش هم مقدار (مقدار فقط وقتی واحدها یکسان باشند معنادار است،
  // ولی برای کنترل کلی گردش انبار مفید است)
  const totals = (rows ?? []).reduce(
    (acc, r) => ({
      openingQty: acc.openingQty + Number(r.opening_qty || 0),
      openingValue: acc.openingValue + Number(r.opening_value || 0),
      inQty: acc.inQty + Number(r.in_qty || 0),
      inValue: acc.inValue + Number(r.in_value || 0),
      outQty: acc.outQty + Number(r.out_qty || 0),
      outValue: acc.outValue + Number(r.out_value || 0),
      closingQty: acc.closingQty + Number(r.closing_qty || 0),
      closingValue: acc.closingValue + Number(r.closing_value || 0),
    }),
    { openingQty: 0, openingValue: 0, inQty: 0, inValue: 0, outQty: 0, outValue: 0, closingQty: 0, closingValue: 0 }
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end" data-no-print>
        <ExcelButton
          url={goodsMovementXlsxUrl({
            warehouseId: warehouseId || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            periodLabel: fromDate && toDate ? `${fromDate} تا ${toDate}` : undefined,
          })}
          disabled={!rows || rows.length === 0}
        />
      </div>

      <PaginatedTablePrint
        printClass="goods-movement-print"
        title="گردش کالا"
        orientation="landscape"
        meta={[
          fromDate && toDate ? `دوره: ${fromDate} تا ${toDate}` : '',
          warehouseId ? 'انبار انتخابی' : 'همه‌ی انبارها',
        ].filter(Boolean)}
        columns={[
          { header: 'کد', width: '20mm' },
          { header: 'نام کالا' },
          { header: 'واحد', width: '14mm', align: 'center' },
          { header: 'مقدار اول', numeric: true },
          { header: 'ارزش اول', numeric: true },
          { header: 'ورود', numeric: true },
          { header: 'ارزش ورود', numeric: true },
          { header: 'خروج', numeric: true },
          { header: 'ارزش خروج', numeric: true },
          { header: 'مقدار پایان', numeric: true },
          { header: 'ارزش پایان', numeric: true },
        ]}
        rows={(rows ?? []).map((r) => [
          r.product_code, r.product_name, r.base_unit,
          formatNumber(r.opening_qty), formatNumber(r.opening_value),
          formatNumber(r.in_qty), formatNumber(r.in_value),
          formatNumber(r.out_qty), formatNumber(r.out_value),
          formatNumber(r.closing_qty), formatNumber(r.closing_value),
        ])}
        totals={[
          'جمع کل', '', '',
          formatNumber(totals.openingQty), formatNumber(totals.openingValue),
          formatNumber(totals.inQty), formatNumber(totals.inValue),
          formatNumber(totals.outQty), formatNumber(totals.outValue),
          formatNumber(totals.closingQty), formatNumber(totals.closingValue),
        ]}
      />
      {/* فیلترها */}
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4" data-no-print>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">از تاریخ</label>
            <JalaliDateInput value={fromDate} onChange={setFromDate} />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">تا تاریخ</label>
            <JalaliDateInput value={toDate} onChange={setToDate} />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">انبار</label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]"
            >
              <option value="">همه‌ی انبارها</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          <Button onClick={runReport} loading={loading} iconStart={<Search size={15} />}>
            {loading ? 'در حال محاسبه…' : 'نمایش گزارش'}
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {rows !== null && (
        <>
          <div className="flex justify-end" data-no-print>
            <PrintButton filename="goods-movement" />
          </div>

          {rows.length === 0 ? (
            <div className="text-center py-12 rounded-lg border border-dashed border-[var(--border-primary)]">
              <FileBarChart size={28} className="mx-auto text-[var(--text-tertiary)]" />
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                در این بازه هیچ گردشی برای کالاها ثبت نشده است
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-[var(--border-primary)] overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-3 py-2.5 text-start font-medium">کد</th>
                    <th className="px-3 py-2.5 text-start font-medium">کالا</th>
                    <th className="px-3 py-2.5 text-end font-medium">اول دوره</th>
                    <th className="px-3 py-2.5 text-end font-medium">ورود</th>
                    <th className="px-3 py-2.5 text-end font-medium">خروج</th>
                    <th className="px-3 py-2.5 text-end font-medium">پایان دوره</th>
                    <th className="px-3 py-2.5 text-end font-medium">ارزش پایان دوره</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.product_id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]">
                      <td className="px-3 py-2.5 text-[var(--text-tertiary)] tabular-nums">{r.product_code}</td>
                      <td className="px-3 py-2.5 text-[var(--text-primary)] font-medium">{r.product_name}</td>
                      <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-secondary)]">
                        {formatNumber(r.opening_qty)}
                        <span className="text-[var(--text-tertiary)] text-xs"> {r.base_unit}</span>
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums text-[var(--success)]">
                        {formatNumber(r.in_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums text-[var(--danger)]">
                        {formatNumber(r.out_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-primary)] font-medium">
                        {formatNumber(r.closing_qty)}
                        <span className="text-[var(--text-tertiary)] text-xs"> {r.base_unit}</span>
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-secondary)]">
                        {formatNumber(r.closing_value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-medium">
                    <td className="px-3 py-2.5" colSpan={3}>مجموع</td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-[var(--success)]">
                      {formatNumber(totals.inValue)}
                    </td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-[var(--danger)]">
                      {formatNumber(totals.outValue)}
                    </td>
                    <td className="px-3 py-2.5"></td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-primary)]">
                      {formatNumber(totals.closingValue)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(rows.length)} کالا — ستون‌های ورود/خروج تعدادی و مجموع‌های پایین ریالی هستند.
          </p>
        </>
      )}
    </div>
  );
}
