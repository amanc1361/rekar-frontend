import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listCustomersAction } from "@/features/sales/actions";
import { Alert, Button } from "@/components/ui";
import { CustomersClient } from "./CustomersClient";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "مشتریان" };
export default async function CustomersPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listCustomersAction(tenantId);
  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      {" "}
      <div className="flex items-center justify-between mb-6">
        {" "}
        <div>
          {" "}
          <RouteBreadcrumbs tenantId={tenantId} />{" "}
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
            مشتریان
          </h1>{" "}
        </div>{" "}
        <Link href={`/tenants/${tenantId}/sales/customers/new`}>
          {" "}
          <Button variant="primary" iconStart={<Plus size={14} />}>
            مشتری جدید
          </Button>{" "}
        </Link>{" "}
      </div>{" "}
      {result.status === "error" ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <CustomersClient tenantId={tenantId} initialList={result.data} />
      )}{" "}
    </div>
  );
}
