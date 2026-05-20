import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { listWarehousesAction } from "@/features/inventory/actions";
import { Alert } from "@/components/ui";
import { WarehousesClient } from "./WarehousesClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "انبارها" };
export default async function WarehousesPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listWarehousesAction(tenantId);
  return (
    <div className="max-w-5xl mx-auto py-6 px-4">
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">
        انبارها
      </h1>{" "}
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <WarehousesClient tenantId={tenantId} initialList={result.data} />
      )}{" "}
    </div>
  );
}
