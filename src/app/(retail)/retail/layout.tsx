import { SupportBanner } from '@/features/platform-admin/support/SupportBanner';
import { requireVerifiedUser } from '@/lib/auth/session';
import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';
import { AppInteractionProviders } from '@/components/layout/AppInteractionProviders';

export const metadata: Metadata = { title: 'ریکار فروشگاهی', robots: PRIVATE_ROBOTS };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireVerifiedUser();
  return <><SupportBanner name={user.full_name} userId={user.id} /><AppInteractionProviders />{children}</>;
}
