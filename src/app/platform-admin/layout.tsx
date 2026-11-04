import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PRIVATE_ROBOTS } from '@/lib/seo';
import { AppInteractionProviders } from '@/components/layout/AppInteractionProviders';

export const metadata: Metadata = { robots: PRIVATE_ROBOTS };

export default function PlatformAdminLayout({ children }: { children: ReactNode }) {
  return <><AppInteractionProviders />{children}</>;
}
