import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { Calendar, TrendingUp } from "lucide-react";
import { salesByPeriodAction } from "@/features/sales/actions";
import { getActiveFiscalYearAction } from "@/features/accounting/actions";
import { Alert, Card, CardContent } from "@/components/ui";
import { formatNumber, toFa } from "@/lib/utils";
import { ByPeriodExport } from "./ByPeriodExport";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "فروش ماهیانه" };
export default async function SalesByPeriodPage({ params }: Props) {
  const { tenantId } = await params;
  const activeFYResult = await getActiveFiscalYearAction(tenantId);
  const activeFY =
    activeFYResult.status === "success" ? activeFYResult.data : null;
  const result = activeFY
    ? await salesByPeriodAction(tenantId, { fiscal_year_id: activeFY.id })
    : { status: "success" as const, data: [] };
  if (result.status === "error") {
    return <Alert variant="danger">{result.message}</Alert>;
  }
  const rows = result.data;
  const grandTotal = rows.reduce((sum, r) => sum + Number(r.total), 0);
  const grandPaid = rows.reduce((sum, r) => sum + Number(r.paid_amount), 0);
  const grandCount = rows.reduce((sum, r) => sum + r.invoice_count, 0);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        فروش ماهیانه
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {activeFY ? `دوره مالی: ${activeFY.name}` : "دوره مالی فعالی موجود نیست"}
      </p>{" "}
      {activeFY && rows.length > 0 && (
        <div className="mb-4 flex justify-end">
          <ByPeriodExport rows={rows} />
        </div>
      )}
      {!activeFY ? (
        <Alert variant="warning">یک دوره مالی فعال داشته باشید.</Alert>
      ) : rows.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          {" "}
          <Calendar
            size={28}
            className="mx-auto text-[var(--text-tertiary)]"
          />{" "}
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            داده‌ای برای نمایش وجود ندارد
          </p>{" "}
        </div>
      ) : (
        <>
          {" "}
          {/* Summary */}{" "}
          <Card className="mb-6">
            {" "}
            <CardContent className="p-5">
              {" "}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {" "}
                <div>
                  {" "}
                  <p className="text-xs text-[var(--text-tertiary)]">
                    جمع فاکتورها
                  </p>{" "}
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {toFa(grandCount)}
                  </p>{" "}
                </div>{" "}
                <div>
                  {" "}
                  <p className="text-xs text-[var(--text-tertiary)]">
                    جمع فروش
                  </p>{" "}
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {formatNumber(grandTotal)}
                  </p>{" "}
                </div>{" "}
                <div>
                  {" "}
                  <p className="text-xs text-[var(--text-tertiary)]">
                    دریافت‌شده
                  </p>{" "}
                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--success)]">
                    {formatNumber(grandPaid)}
                  </p>{" "}
                </div>{" "}
                <div>
                  {" "}
                  <p className="text-xs text-[var(--text-tertiary)]">
                    مانده
                  </p>{" "}
                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--warning)]">
                    {formatNumber(grandTotal - grandPaid)}
                  </p>{" "}
                </div>{" "}
              </div>{" "}
            </CardContent>{" "}
          </Card>{" "}
          <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
            {" "}
            <table className="w-full text-sm">
              {" "}
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                {" "}
                <tr className="border-b border-[var(--border-primary)]">
                  {" "}
                  <th className="px-3 py-2 text-start w-24">ماه</th>{" "}
                  <th className="px-3 py-2 text-end w-20">تعداد</th>{" "}
                  <th className="px-3 py-2 text-end w-32">جمع قبل تخفیف</th>{" "}
                  <th className="px-3 py-2 text-end w-28">تخفیف</th>{" "}
                  <th className="px-3 py-2 text-end w-28">مالیات</th>{" "}
                  <th className="px-3 py-2 text-end w-32">جمع کل</th>{" "}
                  <th className="px-3 py-2 text-end w-32">دریافت‌شده</th>{" "}
                  <th className="px-3 py-2 text-end w-32">مانده</th>{" "}
                </tr>{" "}
              </thead>{" "}
              <tbody>
                {" "}
                {rows.map((r) => (
                  <tr
                    key={r.period}
                    className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                  >
                    {" "}
                    <td
                      className="px-3 py-2 font-mono text-xs tabular-nums"
                      dir="ltr"
                    >
                      {r.period}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums">
                      {toFa(r.invoice_count)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums">
                      {formatNumber(r.subtotal)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                      -{formatNumber(r.discount)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                      {formatNumber(r.tax)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums font-medium">
                      {formatNumber(r.total)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">
                      {formatNumber(r.paid_amount)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums">
                      {formatNumber(r.balance)}
                    </td>{" "}
                  </tr>
                ))}{" "}
              </tbody>{" "}
              <tfoot className="bg-[var(--bg-secondary)] font-medium">
                {" "}
                <tr>
                  {" "}
                  <td className="px-3 py-2 text-xs text-[var(--text-tertiary)]">
                    مجموع
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums">
                    {toFa(grandCount)}
                  </td>{" "}
                  <td colSpan={3}></td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums">
                    {formatNumber(grandTotal)}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums">
                    {formatNumber(grandPaid)}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums">
                    {formatNumber(grandTotal - grandPaid)}
                  </td>{" "}
                </tr>{" "}
              </tfoot>{" "}
            </table>{" "}
          </div>{" "}
        </>
      )}{" "}
    </TenantModulePageContainer>
  );
}
