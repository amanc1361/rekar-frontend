import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import {
  getPermissionMatrixAction,
} from '@/features/rbac/actions';
import { listPermissionsAction } from '@/features/rbac/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { PermissionMatrixView } from './PermissionMatrixView';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'ماتریس دسترسی‌ها' };

export default async function PermissionMatrixPage({ params }: Props) {
  const { tenantId } = await params;

  const [tenantResult, matrixResult, permsResult] = await Promise.all([
    getTenantAction(tenantId),
    getPermissionMatrixAction(tenantId),
    listPermissionsAction(),
  ]);

  if (tenantResult.status === 'error') {
    return <Alert variant="danger">{tenantResult.message}</Alert>;
  }

  return (
    <div className="max-w-[1400px] mx-auto py-6 px-4">
      <nav className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] mb-4">
        <Link href={`/tenants/${tenantId}`} className="hover:text-[var(--text-primary)]">
          {tenantResult.data.tenant.name}
        </Link>
        <ChevronRight size={12} className="rotate-180" />
        <span className="text-[var(--text-secondary)]">ماتریس دسترسی</span>
      </nav>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">ماتریس دسترسی‌ها</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          نمای کلی از همه کاربران و دسترسی‌هایشان — فیلتر کنید، جستجو کنید، مدیریت کنید
        </p>
      </div>

      {matrixResult.status === 'error' ? (
        <Alert variant="danger">{matrixResult.message}</Alert>
      ) : permsResult.status === 'error' ? (
        <Alert variant="danger">{permsResult.message}</Alert>
      ) : (
        <PermissionMatrixView
          tenantId={tenantId}
          matrix={matrixResult.data}
          permissions={permsResult.data}
        />
      )}
    </div>
  );
}
