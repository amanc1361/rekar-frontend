import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { receivablesAgingAction } from "@/features/sales/actions";
import { Alert } from "@/components/ui";
import { formatNumber } from "@/lib/utils";
import { AgingExportButton } from "./AgingExportButton";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "تحلیل سنی دریافتنی‌ها" };
export default async function AgingPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await receivablesAgingAction(tenantId);
  if (result.status === "error")
    return <Alert variant="danger">{result.message}</Alert>;
  const rows = result.data;
  const totals = rows.reduce(
    (acc, r) => ({
      current: acc.current + Number(r.current),
      d1_30: acc.d1_30 + Number(r.overdue_1_30),
      d31_60: acc.d31_60 + Number(r.overdue_31_60),
      d61_90: acc.d61_90 + Number(r.overdue_61_90),
      d90_plus: acc.d90_plus + Number(r.overdue_90_plus),
      total: acc.total + Number(r.total),
    }),
    { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0, total: 0 },
  );
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        تحلیل سنی دریافتنی‌ها
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        وضعیت معوقات مشتریان بر اساس تعداد روزهای گذشته از مهلت پرداخت{" "}
      </p>{" "}
      <div className="mb-4 flex justify-end">
        <AgingExportButton rows={rows} />
      </div>
      {rows.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          {" "}
          <AlertCircle
            size={28}
            className="mx-auto text-[var(--text-tertiary)]"
          />{" "}
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            هیچ مانده‌ی دریافتنی موجود نیست
          </p>{" "}
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          {" "}
          <table className="w-full text-sm">
            {" "}
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              {" "}
              <tr className="border-b border-[var(--border-primary)]">
                {" "}
                <th className="px-3 py-2 text-start w-20">کد</th>{" "}
                <th className="px-3 py-2 text-start">مشتری</th>{" "}
                <th className="px-3 py-2 text-end w-28">جاری</th>{" "}
                <th className="px-3 py-2 text-end w-28">1–30 روز</th>{" "}
                <th className="px-3 py-2 text-end w-28">31–60 روز</th>{" "}
                <th className="px-3 py-2 text-end w-28">61–90 روز</th>{" "}
                <th className="px-3 py-2 text-end w-28">+90 روز</th>{" "}
                <th className="px-3 py-2 text-end w-32">جمع</th>{" "}
              </tr>{" "}
            </thead>{" "}
            <tbody>
              {" "}
              {rows.map((r) => (
                <tr
                  key={r.customer_id}
                  className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                >
                  {" "}
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    {r.customer_code}
                  </td>{" "}
                  <td className="px-3 py-2">
                    {" "}
                    <Link
                      href={`/tenants/${tenantId}/sales/customers/${r.customer_id}`}
                      className="text-[var(--text-primary)] hover:underline"
                    >
                      {" "}
                      {r.customer_name}{" "}
                    </Link>{" "}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums">
                    {Number(r.current) > 0 ? formatNumber(r.current) : "—"}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">
                    {Number(r.overdue_1_30) > 0
                      ? formatNumber(r.overdue_1_30)
                      : "—"}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">
                    {Number(r.overdue_31_60) > 0
                      ? formatNumber(r.overdue_31_60)
                      : "—"}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                    {Number(r.overdue_61_90) > 0
                      ? formatNumber(r.overdue_61_90)
                      : "—"}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                    {Number(r.overdue_90_plus) > 0
                      ? formatNumber(r.overdue_90_plus)
                      : "—"}
                  </td>{" "}
                  <td className="px-3 py-2 text-end tabular-nums font-medium">
                    {formatNumber(r.total)}
                  </td>{" "}
                </tr>
              ))}{" "}
            </tbody>{" "}
            <tfoot className="bg-[var(--bg-secondary)] font-medium">
              {" "}
              <tr>
                {" "}
                <td
                  colSpan={2}
                  className="px-3 py-2 text-xs text-[var(--text-tertiary)]"
                >
                  مجموع
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums">
                  {formatNumber(totals.current)}
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">
                  {formatNumber(totals.d1_30)}
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums text-[var(--warning)]">
                  {formatNumber(totals.d31_60)}
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                  {formatNumber(totals.d61_90)}
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                  {formatNumber(totals.d90_plus)}
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums">
                  {formatNumber(totals.total)}
                </td>{" "}
              </tr>{" "}
            </tfoot>{" "}
          </table>{" "}
        </div>
      )}{" "}
    </TenantModulePageContainer>
  );
}
