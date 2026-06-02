import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { DashboardPageContainer } from '@/components/layout';
import { CreateTenantForm } from '@/features/tenant/components';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';

export const metadata: Metadata = { title: 'شرکت جدید' };

export default function NewTenantPage() {
  return (
    <DashboardPageContainer>
      <div className="w-full max-w-2xl">
      <nav className="flex items-center gap-1 text-sm text-[var(--text-tertiary)] mb-4">
        <Link href="/tenants" className="hover:text-[var(--text-primary)]">شرکت‌ها</Link>
        <ChevronRight size={14} className="rotate-180" />
        <span className="text-[var(--text-primary)]">شرکت جدید</span>
      </nav>

      <Card>
        <CardHeader>
          <CardTitle>ساخت شرکت جدید</CardTitle>
          <CardDescription>
            اطلاعات شرکت خود را وارد کنید. می‌توانید بعداً همه را ویرایش کنید.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateTenantForm />
        </CardContent>
      </Card>
      </div>
    </DashboardPageContainer>
  );
}
