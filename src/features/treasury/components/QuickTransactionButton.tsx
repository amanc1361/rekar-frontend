'use client';

import { useState } from 'react';
import { Zap } from 'lucide-react';
import { Button } from '@/components/ui';
import { QuickTransactionDialog } from './QuickTransactionDialog';

type Props = {
  tenantId: string;
  fiscalYearId: string;
};

/**
 * QuickTransactionButton — دکمه‌ی «ثبت سریع» که دیالوگ دریافت/پرداخت را باز می‌کند
 */
export function QuickTransactionButton({ tenantId, fiscalYearId }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" iconStart={<Zap size={16} />} onClick={() => setOpen(true)}>
        ثبت سریع دریافت/پرداخت
      </Button>
      {open && (
        <QuickTransactionDialog
          tenantId={tenantId}
          fiscalYearId={fiscalYearId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
