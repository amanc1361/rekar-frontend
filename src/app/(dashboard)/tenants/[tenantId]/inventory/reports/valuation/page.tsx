import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { Warehouse, TrendingUp } from "lucide-react";
import { valuationAction } from "@/features/inventory/actions";
import { Alert, Card, CardContent } from "@/components/ui";
import { ValuationExport } from './ValuationExport';
import { formatNumber, toFa } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "ارزش موجودی" };
export default async function ValuationReportPage({ params }: Props) {
  const { tenantId } = await params;
  // ارزش ریالی فقط برای کاربر با دسترسی حسابداری (سرور هم ۴۰۳ می‌دهد)
  if (!hasPermission(await loadPermissions(tenantId), 'acc:report:read')) {
    return <TenantModulePageContainer><Alert variant="warning">این گزارش فقط برای کاربران با دسترسی حسابداری است.</Alert></TenantModulePageContainer>;
  }
  const result = await valuationAction(tenantId);
  if (result.status === "error") {
    return (
      <TenantModulePageContainer>
        {" "}
        <Alert variant="danger">{result.message}</Alert>{" "}
      </TenantModulePageContainer>
    );
  }
  const totalValue = result.data.reduce(
    (sum, r) => sum + Number(r.total_value),
    0,
  );
  const totalItems = result.data.reduce((sum, r) => sum + r.item_count, 0);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <div className="flex items-start justify-between mt-1 mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-1">
            ارزش موجودی
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            ارزش‌گذاری به تفکیک انبار بر اساس قیمت تمام‌شده‌ی فعلی
          </p>
        </div>
        <ValuationExport rows={result.data} />
      </div>
      {/* Summary card */}{" "}
      <Card className="mb-6">
        {" "}
        <CardContent className="p-5">
          {" "}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {" "}
            <div>
              {" "}
              <p className="text-xs text-[var(--text-tertiary)]">
                ارزش کل موجودی
              </p>{" "}
              <p className="mt-1 text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {" "}
                {formatNumber(totalValue)}{" "}
              </p>{" "}
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                ریال
              </p>{" "}
            </div>{" "}
            <div>
              {" "}
              <p className="text-xs text-[var(--text-tertiary)]">
                تعداد ردیف
              </p>{" "}
              <p className="mt-1 text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {" "}
                {toFa(totalItems)}{" "}
              </p>{" "}
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                کالا × انبار
              </p>{" "}
            </div>{" "}
            <div>
              {" "}
              <p className="text-xs text-[var(--text-tertiary)]">انبار</p>{" "}
              <p className="mt-1 text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {" "}
                {toFa(result.data.length)}{" "}
              </p>{" "}
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                انبار فعال با موجودی
              </p>{" "}
            </div>{" "}
          </div>{" "}
        </CardContent>{" "}
      </Card>{" "}
      {result.data.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          {" "}
          <TrendingUp
            size={28}
            className="mx-auto text-[var(--text-tertiary)]"
          />{" "}
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            هنوز هیچ موجودی ثبت نشده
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
                <th className="px-3 py-2 text-start">انبار</th>{" "}
                <th className="px-3 py-2 text-end w-32">تعداد کالا</th>{" "}
                <th className="px-3 py-2 text-end w-40">مجموع تعداد</th>{" "}
                <th className="px-3 py-2 text-end w-44">ارزش کل (ریال)</th>{" "}
                <th className="px-3 py-2 text-end w-24">سهم</th>{" "}
              </tr>{" "}
            </thead>{" "}
            <tbody>
              {" "}
              {result.data
                .slice()
                .sort((a, b) => Number(b.total_value) - Number(a.total_value))
                .map((r) => {
                  const share =
                    totalValue > 0
                      ? (Number(r.total_value) / totalValue) * 100
                      : 0;
                  return (
                    <tr
                      key={r.warehouse_id}
                      className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                    >
                      {" "}
                      <td className="px-3 py-2">
                        {" "}
                        <div className="flex items-center gap-2">
                          {" "}
                          <Warehouse
                            size={14}
                            className="text-[var(--text-tertiary)]"
                          />{" "}
                          <Link
                            href={`/tenants/${tenantId}/inventory/stock?warehouse=${r.warehouse_id}`}
                            className="text-[var(--text-primary)] hover:underline"
                          >
                            {" "}
                            {r.warehouse_name}{" "}
                          </Link>{" "}
                        </div>{" "}
                      </td>{" "}
                      <td className="px-3 py-2 text-end tabular-nums">
                        {toFa(r.item_count)}
                      </td>{" "}
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                        {formatNumber(r.total_quantity)}
                      </td>{" "}
                      <td className="px-3 py-2 text-end tabular-nums font-medium">
                        {formatNumber(r.total_value)}
                      </td>{" "}
                      <td className="px-3 py-2 text-end tabular-nums text-xs text-[var(--text-tertiary)]">
                        {" "}
                        {share.toFixed(1)}٪{" "}
                      </td>{" "}
                    </tr>
                  );
                })}{" "}
            </tbody>{" "}
            <tfoot className="bg-[var(--bg-secondary)] font-medium">
              {" "}
              <tr>
                {" "}
                <td className="px-3 py-2 text-xs text-[var(--text-tertiary)]">
                  مجموع
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums">
                  {toFa(totalItems)}
                </td>{" "}
                <td></td>{" "}
                <td className="px-3 py-2 text-end tabular-nums">
                  {formatNumber(totalValue)}
                </td>{" "}
                <td className="px-3 py-2 text-end tabular-nums text-xs">
                  ۱۰۰٪
                </td>{" "}
              </tr>{" "}
            </tfoot>{" "}
          </table>{" "}
        </div>
      )}{" "}
    </TenantModulePageContainer>
  );
}
