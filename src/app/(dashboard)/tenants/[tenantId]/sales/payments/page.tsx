import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listPaymentsAction,
  listCustomersAction,
} from "@/features/sales/actions";
import {
  listFiscalYearsAction,
  getActiveFiscalYearAction,
} from "@/features/accounting/actions";
import { Alert } from "@/components/ui";
import { F2ShortcutLinkButton } from "@/components/keyboard/F2ShortcutLinkButton";
import { PaymentsClient } from "./PaymentsClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "دریافت‌ها" };
export default async function PaymentsPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, activeFYResult, customersResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    listCustomersAction(tenantId, { active: true }),
  ]);
  const activeFY =
    activeFYResult.status === "success" ? activeFYResult.data : null;
  const fiscalYears = fyResult.status === "success" ? fyResult.data : [];
  const paymentsResult = activeFY
    ? await listPaymentsAction(tenantId, { fiscal_year_id: activeFY.id })
    : { status: "success" as const, data: [] };
  return (
    <TenantModulePageContainer>
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            دریافت‌ها
          </h1>{" "}
        </div>{" "}
        <F2ShortcutLinkButton href={`/tenants/${tenantId}/sales/payments/new`}>
          ثبت دریافت
        </F2ShortcutLinkButton>{" "}
      </div>{" "}
      {!activeFY ? (
        <Alert variant="warning">ابتدا یک دوره مالی فعال داشته باشید.</Alert>
      ) : paymentsResult.status === "error" ? (
        <Alert variant="danger">{paymentsResult.message}</Alert>
      ) : (
        <PaymentsClient
          tenantId={tenantId}
          initialList={paymentsResult.data}
          customers={
            customersResult.status === "success" ? customersResult.data : []
          }
          fiscalYears={fiscalYears}
          initialFyId={activeFY.id}
        />
      )}{" "}
    </TenantModulePageContainer>
  );
}
