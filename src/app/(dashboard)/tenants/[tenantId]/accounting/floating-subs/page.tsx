import { RouteBreadcrumbs } from "@/components/layout";
import {
  listDimensionTypesAction,
  listFloatingSubsAction,
} from "@/features/accounting/actions";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { FloatingSubsClient } from "./FloatingSubsClient";
import { Alert } from "@/components/ui";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "تفصیلی شناور" };
export default async function FloatingSubsPage({ params }: Props) {
  const { tenantId } = await params;
  const [dimResult, subsResult] = await Promise.all([
    listDimensionTypesAction(tenantId),
    listFloatingSubsAction(tenantId, {}),
  ]);
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        تفصیلی شناور{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        مشتریان، تأمین‌کنندگان، مراکز هزینه، پروژه‌ها و ...{" "}
      </p>{" "}
      {dimResult.status === "error" || subsResult.status === "error" ? (
        <Alert variant="danger">
          {" "}
          {dimResult.status === "error"
            ? dimResult.message
            : subsResult.status === "error"
              ? subsResult.message
              : ""}{" "}
        </Alert>
      ) : (
        <FloatingSubsClient
          tenantId={tenantId}
          initialTypes={dimResult.data}
          initialSubs={subsResult.data}
        />
      )}{" "}
    </AccountingPageContainer>
  );
}
