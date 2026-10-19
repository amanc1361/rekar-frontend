import { SectionGuard } from '@/features/rbac/server/SectionGuard';

// دسترسی بخش بر اساس نقش کاربر (هم‌سو با منوی کناری و Backend)
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return <SectionGuard tenantId={tenantId} perm="tenant:settings:read|tenant:settings:update">{children}</SectionGuard>;
}
