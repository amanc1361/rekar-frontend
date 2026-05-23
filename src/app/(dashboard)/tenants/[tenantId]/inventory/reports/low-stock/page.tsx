import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { TrendingDown, Package } from "lucide-react";
import { lowStockAction } from "@/features/inventory/actions";
import { Alert, Badge } from "@/components/ui";
import { formatNumber } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "هشدار کمبود موجودی" };
export default async function LowStockPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await lowStockAction(tenantId);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-2">
        هشدار کمبود موجودی
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        کالاهایی که موجودی آن‌ها به زیر حداقل تعریف‌شده رسیده است{" "}
      </p>{" "}
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : result.data.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          {" "}
          <Package
            size={28}
            className="mx-auto text-[var(--text-tertiary)]"
          />{" "}
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {" "}
            هیچ کالایی زیر حداقل موجودی نیست — همه چیز روبه‌راه است 👍{" "}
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
                <th className="px-3 py-2 text-start w-24">کد</th>{" "}
                <th className="px-3 py-2 text-start">کالا</th>{" "}
                <th className="px-3 py-2 text-start">انبار</th>{" "}
                <th className="px-3 py-2 text-end w-32">موجودی فعلی</th>{" "}
                <th className="px-3 py-2 text-end w-28">حداقل</th>{" "}
                <th className="px-3 py-2 text-end w-28">کمبود</th>{" "}
              </tr>{" "}
            </thead>{" "}
            <tbody>
              {" "}
              {result.data.map((s) => {
                const qty = Number(s.quantity);
                const min = Number(s.min_stock_level);
                const shortage = min - qty;
                return (
                  <tr
                    key={`${s.product_id}-${s.warehouse_id}`}
                    className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                  >
                    {" "}
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                      {s.product_code}
                    </td>{" "}
                    <td className="px-3 py-2">
                      {" "}
                      <Link
                        href={`/tenants/${tenantId}/inventory/reports/kardex?product=${s.product_id}`}
                        className="text-[var(--text-primary)] hover:underline"
                      >
                        {" "}
                        {s.product_name}{" "}
                      </Link>{" "}
                    </td>{" "}
                    <td className="px-3 py-2 text-[var(--text-secondary)]">
                      {s.warehouse_name}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)] font-medium">
                      {" "}
                      {formatNumber(qty)}{" "}
                      <span className="text-xs text-[var(--text-tertiary)]">
                        {s.base_unit}
                      </span>{" "}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                      {formatNumber(min)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums">
                      {" "}
                      <Badge variant="warning">
                        {formatNumber(shortage)}
                      </Badge>{" "}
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
