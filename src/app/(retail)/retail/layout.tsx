import { requireVerifiedUser } from '@/lib/auth/session';

export const metadata = { title: 'ریکار فروشگاهی', robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireVerifiedUser();
  return children;
}
