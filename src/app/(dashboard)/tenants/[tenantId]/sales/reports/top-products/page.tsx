import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { Package } from "lucide-react";
import { topProductsAction } from "@/features/sales/actions";
import { getActiveFiscalYearAction } from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { formatNumber, toFa } from "@/lib/utils";
import { TopProductsExport } from "./TopProductsExport";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "کالاهای پرفروش" };
export default async function TopProductsPage({ params }: Props) {
  const { tenantId } = await params;
  const activeFYResult = await getActiveFiscalYearAction(tenantId);
  const activeFY =
    activeFYResult.status === "success" ? activeFYResult.data : null;
  const result = activeFY
    ? await topProductsAction(tenantId, {
        fiscal_year_id: activeFY.id,
        limit: 50,
      })
    : { status: "success" as const, data: [] };
  if (result.status === "error")
    return <Alert variant="danger">{result.message}</Alert>;
  const rows = result.data;
  const grandRevenue = rows.reduce((sum, r) => sum + Number(r.revenue), 0);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        کالاهای پرفروش
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {activeFY ? `دوره مالی: ${activeFY.name}` : ""}
      </p>{" "}
      <div className="mb-4 flex justify-end">
        <TopProductsExport rows={rows} />
      </div>
      {rows.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          {" "}
          <Package
            size={28}
            className="mx-auto text-[var(--text-tertiary)]"
          />{" "}
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            داده‌ای برای نمایش وجود ندارد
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
                <th className="px-3 py-2 text-start w-12">رتبه</th>{" "}
                <th className="px-3 py-2 text-start w-20">کد</th>{" "}
                <th className="px-3 py-2 text-start">کالا</th>{" "}
                <th className="px-3 py-2 text-end w-28">تعداد فروش</th>{" "}
                <th className="px-3 py-2 text-end w-36">جمع درآمد</th>{" "}
                <th className="px-3 py-2 text-end w-20">سهم</th>{" "}
              </tr>{" "}
            </thead>{" "}
            <tbody>
              {" "}
              {rows.map((r, idx) => {
                const share =
                  grandRevenue > 0
                    ? (Number(r.revenue) / grandRevenue) * 100
                    : 0;
                return (
                  <tr
                    key={r.product_id}
                    className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                  >
                    {" "}
                    <td className="px-3 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">
                      {toFa(idx + 1)}
                    </td>{" "}
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                      {r.product_code}
                    </td>{" "}
                    <td className="px-3 py-2">
                      {" "}
                      <Link
                        href={`/tenants/${tenantId}/inventory/products/${r.product_id}`}
                        className="text-[var(--text-primary)] hover:underline"
                      >
                        {" "}
                        {r.product_name}{" "}
                      </Link>{" "}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums">
                      {formatNumber(r.quantity)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums font-medium">
                      {formatNumber(r.revenue)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-xs text-[var(--text-tertiary)]">
                      {share.toFixed(1)}٪
                    </td>{" "}
                  </tr>
                );
              })}{" "}
            </tbody>{" "}
          </table>{" "}
        </div>
      )}{" "}
    </TenantModulePageContainer>
  );
}
