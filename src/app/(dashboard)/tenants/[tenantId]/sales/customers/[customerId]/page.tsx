import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wallet, FileText, Edit, ScrollText } from "lucide-react";
import {
  getCustomerAction,
  getCustomerBalanceAction,
  listSalesDocsAction,
} from "@/features/sales/actions";
import { listAccountsAction } from "@/features/accounting/actions";
import { Alert, Badge, Button, Card, CardContent } from "@/components/ui";
import { formatNumber, toFa } from "@/lib/utils";
import { formatIsoJalali } from "@/lib/utils/jalali";
import { CustomerForm } from "../CustomerForm";
type Props = {
  params: Promise<{
    tenantId: string;
    customerId: string;
  }>;
};
export const metadata = { title: "مشتری" };
export default async function CustomerDetailPage({ params }: Props) {
  const { tenantId, customerId } = await params;
  const [customerResult, balanceResult, docsResult, accountsResult] =
    await Promise.all([
      getCustomerAction(tenantId, customerId),
      getCustomerBalanceAction(tenantId, customerId),
      listSalesDocsAction(tenantId, { customer_id: customerId }),
      listAccountsAction(tenantId, { postable: true, active: true }),
    ]);
  if (customerResult.status === "error") {
    if (customerResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{customerResult.message}</Alert>;
  }
  const balance =
    balanceResult.status === "success" ? balanceResult.data : null;
  const docs = docsResult.status === "success" ? docsResult.data : [];
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [customerId]: customerResult.data.name }}
      />{" "}
      <div className="flex items-center justify-between mt-1 mb-6">
        {" "}
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          {customerResult.data.name}
        </h1>{" "}
        <Link
          href={`/tenants/${tenantId}/sales/customers/${customerId}/statement`}
          className="inline-flex items-center gap-2 px-3 h-9 rounded-md border border-[var(--border-primary)] text-sm hover:border-[var(--text-primary)]"
        >
          {" "}
          <ScrollText size={14} /> صورتحساب{" "}
        </Link>{" "}
      </div>{" "}
      {/* Balance summary */}{" "}
      {balance && (
        <Card className="mb-6">
          {" "}
          <CardContent className="p-5">
            {" "}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {" "}
              <div>
                {" "}
                <p className="text-xs text-[var(--text-tertiary)]">
                  جمع فاکتورها
                </p>{" "}
                <p className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                  {formatNumber(balance.total_invoices)}
                </p>{" "}
              </div>{" "}
              <div>
                {" "}
                <p className="text-xs text-[var(--text-tertiary)]">
                  جمع دریافت‌ها
                </p>{" "}
                <p className="mt-1 text-xl font-bold text-[var(--success)] tabular-nums">
                  {formatNumber(balance.total_paid)}
                </p>{" "}
              </div>{" "}
              <div>
                {" "}
                <p className="text-xs text-[var(--text-tertiary)]">
                  مانده
                </p>{" "}
                <p
                  className={`mt-1 text-xl font-bold tabular-nums ${Number(balance.balance) > 0 ? "text-[var(--warning)]" : "text-[var(--text-primary)]"}`}
                >
                  {" "}
                  {formatNumber(balance.balance)}{" "}
                </p>{" "}
              </div>{" "}
            </div>{" "}
          </CardContent>{" "}
        </Card>
      )}{" "}
      <CustomerForm
        tenantId={tenantId}
        mode="edit"
        customer={customerResult.data}
        accounts={
          accountsResult.status === "success" ? accountsResult.data : []
        }
      />{" "}
      {/* Recent documents */}{" "}
      {docs.length > 0 && (
        <div className="mt-8">
          {" "}
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
            آخرین اسناد فروش
          </h2>{" "}
          <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
            {" "}
            <table className="w-full text-sm">
              {" "}
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                {" "}
                <tr className="border-b border-[var(--border-primary)]">
                  {" "}
                  <th className="px-3 py-2 text-start w-20">شماره</th>{" "}
                  <th className="px-3 py-2 text-start w-28">تاریخ</th>{" "}
                  <th className="px-3 py-2 text-start w-28">نوع</th>{" "}
                  <th className="px-3 py-2 text-end w-32">جمع</th>{" "}
                  <th className="px-3 py-2 text-end w-32">پرداخت‌شده</th>{" "}
                  <th className="px-3 py-2 w-24">وضعیت</th>{" "}
                </tr>{" "}
              </thead>{" "}
              <tbody>
                {" "}
                {docs.slice(0, 10).map((d) => (
                  <tr
                    key={d.id}
                    className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                  >
                    {" "}
                    <td className="px-3 py-2 font-mono text-xs tabular-nums">
                      {" "}
                      <Link
                        href={`/tenants/${tenantId}/sales/documents/${d.id}`}
                        className="text-[var(--text-primary)] hover:underline"
                      >
                        {" "}
                        #{toFa(d.document_number)}{" "}
                      </Link>{" "}
                    </td>{" "}
                    <td className="px-3 py-2 text-xs tabular-nums" dir="ltr">
                      {formatIsoJalali(d.document_date)}
                    </td>{" "}
                    <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">
                      {d.document_type === "invoice"
                        ? "فاکتور"
                        : d.document_type === "quote"
                          ? "پیش‌فاکتور"
                          : d.document_type === "order"
                            ? "سفارش"
                            : "برگشت"}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums">
                      {formatNumber(d.total_amount)}
                    </td>{" "}
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                      {Number(d.paid_amount) > 0
                        ? formatNumber(d.paid_amount)
                        : "—"}
                    </td>{" "}
                    <td className="px-3 py-2 text-xs">
                      {d.status === "voided" ? (
                        <Badge variant="danger">لغوشده</Badge>
                      ) : d.status === "confirmed" ? (
                        <Badge variant="success">تأیید</Badge>
                      ) : (
                        <Badge variant="default">{d.status}</Badge>
                      )}
                    </td>{" "}
                  </tr>
                ))}{" "}
              </tbody>{" "}
            </table>{" "}
          </div>{" "}
        </div>
      )}{" "}
    </TenantModulePageContainer>
  );
}
