import { Suspense } from 'react';
import { AcceptInvitationClient } from './AcceptInvitationClient';
import { getInvitationInfo } from '@/features/invitations/actions';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ token: string }>;
};

export default async function AcceptInvitationPage({ params }: Props) {
  const { token } = await params;

  // pre-fetch اطلاعات دعوت‌نامه برای نمایش
  const info = await getInvitationInfo(token);

  return (
    <Suspense>
      <AcceptInvitationClient token={token} initialInfo={info} />
    </Suspense>
  );
}
