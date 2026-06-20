'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { Button, Alert } from '@/components/ui';
import { inquireSubmissionAction } from '@/features/moadian/actions';

type Props = { tenantId: string; submissionId: string };

export function InquireButton({ tenantId, submissionId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    setError(null);
    startTransition(async () => {
      const r = await inquireSubmissionAction(tenantId, submissionId);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      {error && <Alert variant="danger">{error}</Alert>}
      <Button iconStart={<RefreshCw size={14} />} onClick={onClick} loading={pending}>
        استعلام از سامانه
      </Button>
    </div>
  );
}
