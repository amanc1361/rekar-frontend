import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { TenantManagementPageContainer } from "@/components/layout";
import { Alert } from "@/components/ui";
import { getRoleAction, listPermissionsAction } from "@/features/rbac/actions";
import { getTenantAction } from "@/features/tenant/actions";
import { PermissionMatrix } from "@/features/rbac/components/PermissionMatrix";
import { RoleDetailHeader } from "./RoleDetailHeader";

export const metadata: Metadata = { title: "جزئیات نقش" };

type Props = {
  params: Promise<{ tenantId: string; roleId: string }>;
};

export default async function RoleDetailPage({ params }: Props) {
  const { tenantId, roleId } = await params;

  const [tenantResult, roleResult, permsResult] = await Promise.all([
    getTenantAction(tenantId),
    getRoleAction(tenantId, roleId),
    listPermissionsAction(tenantId),
  ]);

  if (tenantResult.status === "error") {
    return (
      <TenantManagementPageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantManagementPageContainer>
    );
  }
  if (roleResult.status === "error") {
    if (roleResult.message?.includes("not found")) notFound();
    return (
      <TenantManagementPageContainer>
        <Alert variant="danger">{roleResult.message}</Alert>
      </TenantManagementPageContainer>
    );
  }
  if (permsResult.status === "error") {
    return (
      <TenantManagementPageContainer>
        <Alert variant="danger">{permsResult.message}</Alert>
      </TenantManagementPageContainer>
    );
  }

  const role = roleResult.data;
  const isOwner = tenantResult.data.is_owner;
  const canEdit = isOwner && !role.is_system;
  const selectedCodes = role.permissions.map((p) => p.code);

  return (
    <TenantManagementPageContainer>
      <div className="space-y-6">
      <nav className="flex items-center gap-1 text-sm text-[var(--text-tertiary)]">
        <Link href="/tenants" className="hover:text-[var(--text-primary)]">
          شرکت‌ها
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <Link
          href={`/tenants/${tenantId}`}
          className="hover:text-[var(--text-primary)]"
        >
          {tenantResult.data.tenant.name}
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <Link
          href={`/tenants/${tenantId}/roles`}
          className="hover:text-[var(--text-primary)]"
        >
          نقش‌ها
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <span className="text-[var(--text-primary)]">{role.name}</span>
      </nav>

      <RoleDetailHeader tenantId={tenantId} role={role} canEdit={canEdit} />

      {isOwner || role.is_system ? (
        <PermissionMatrix
          tenantId={tenantId}
          roleId={role.id}
          isSystemRole={role.is_system || !isOwner}
          allPermissions={permsResult.data}
          initialSelectedCodes={selectedCodes}
        />
      ) : (
        <Alert variant="info">
          <p className="text-sm">
            فقط مالک شرکت می‌تواند دسترسی‌های نقش‌ها را تغییر دهد.
          </p>
        </Alert>
      )}
      </div>
    </TenantManagementPageContainer>
  );
}
