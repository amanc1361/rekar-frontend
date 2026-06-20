import type { Metadata } from 'next';
import { PROFILE_COPY } from '@/constants/app';
import { DashboardPageContainer } from '@/components/layout';
import { requireUser } from '@/lib/auth/session';
import { ProfileClient } from './ProfileClient';

export const metadata: Metadata = { title: PROFILE_COPY.title };

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <DashboardPageContainer>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{PROFILE_COPY.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {PROFILE_COPY.description}
          </p>
        </div>

        <ProfileClient user={user} />
      </div>
    </DashboardPageContainer>
  );
}
