import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';
import { AppInteractionProviders } from '@/components/layout/AppInteractionProviders';

export const metadata: Metadata = { robots: PRIVATE_ROBOTS };

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <><AppInteractionProviders />{children}</>;
}
