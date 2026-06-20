'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui';
import { usePrint } from './usePrint';

type PrintButtonProps = {
  /** Optional document title for the print dialog */
  filename?: string;
  /** Optional label override */
  label?: string;
  /** Only the real print variant renders a button. PDF variants are intentionally hidden. */
  variant?: 'print' | 'pdf' | 'ghost-pdf';
};

/**
 * PrintButton — دکمه قابل استفاده مجدد برای چاپ.
 * PDF export buttons are intentionally disabled project-wide.
 */
export function PrintButton({
  filename, label, variant = 'pdf',
}: PrintButtonProps) {
  const print = usePrint({ documentTitle: filename });

  if (variant !== 'print') return null;

  return (
    <Button
      variant="ghost"
      onClick={print}
      iconStart={<Printer size={14} />}
      data-no-print
    >
      {label || 'چاپ'}
    </Button>
  );
}
