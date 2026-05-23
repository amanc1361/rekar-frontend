import { requireUser } from '@/lib/auth/session';
import { DashboardShell } from '@/components/layout';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (!user.is_verified) {
    redirect(`/verify-otp?phone=${encodeURIComponent(user.phone)}&from=dashboard`);
  }
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
