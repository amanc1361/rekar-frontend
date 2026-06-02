import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPaymentAction,
  getCustomerAction,
  getSalesDocAction,
} from "@/features/sales/actions";
import { Alert } from "@/components/ui";
import { PaymentDetail } from "./PaymentDetail";
import { toFa } from "@/lib/utils";
type Props = {
  params: Promise<{
    tenantId: string;
    paymentId: string;
  }>;
};
export const metadata = { title: "جزئیات دریافت" };
export default async function PaymentDetailPage({ params }: Props) {
  const { tenantId, paymentId } = await params;
  const paymentResult = await getPaymentAction(tenantId, paymentId);
  if (paymentResult.status === "error") {
    if (paymentResult.message?.includes("not found")) notFound();
    return <Alert variant="danger">{paymentResult.message}</Alert>;
  }
  const p = paymentResult.data;
  const [customerResult, docResult] = await Promise.all([
    getCustomerAction(tenantId, p.customer_id),
    p.sales_document_id
      ? getSalesDocAction(tenantId, p.sales_document_id)
      : Promise.resolve({ status: "success" as const, data: null }),
  ]);
  return (
    <TenantModulePageContainer>
      {" "}
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [paymentId]: `دریافت #${toFa(p.payment_number)}` }}
      />{" "}
      <PaymentDetail
        tenantId={tenantId}
        payment={p}
        customer={
          customerResult.status === "success" ? customerResult.data : null
        }
        salesDoc={docResult.status === "success" ? docResult.data : null}
      />{" "}
    </TenantModulePageContainer>
  );
}
