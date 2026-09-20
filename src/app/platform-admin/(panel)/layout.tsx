import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getAdminMeAction } from '@/features/platform-admin/actions';
import { AdminShell } from './AdminShell';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await getAdminMeAction();
  if (me.status === 'error') {
    redirect('/platform-admin/login');
  }

  // BUILD_ID در زمان ساخت ایمیج ست می‌شود (workflow آن را برابر SHA کامیت
  // می‌گذارد) تا بشود فهمید کدام نسخه روی سرور بالاست.
  return (
    <AdminShell adminName={me.data.full_name} buildId={process.env.BUILD_ID ?? 'dev'}>
      {children}
    </AdminShell>
  );
}
