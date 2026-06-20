import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getAdminMeAction } from '@/features/platform-admin/actions';
import { AdminShell } from './AdminShell';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await getAdminMeAction();
  if (me.status === 'error') {
    redirect('/platform-admin/login');
  }

  return <AdminShell adminName={me.data.full_name}>{children}</AdminShell>;
}
