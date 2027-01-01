import { SupportBanner } from '@/features/platform-admin/support/SupportBanner';
import { requireUser } from '@/lib/auth/session';
import { DashboardShell } from '@/components/layout';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';
import { AppInteractionProviders } from '@/components/layout/AppInteractionProviders';

export const metadata: Metadata = { robots: PRIVATE_ROBOTS };

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (!user.is_verified) {
    redirect(`/verify-otp?phone=${encodeURIComponent(user.phone)}&from=dashboard`);
  }
  return <><SupportBanner name={user.full_name} userId={user.id} /><AppInteractionProviders /><DashboardShell user={user}>{children}</DashboardShell></>;
}
