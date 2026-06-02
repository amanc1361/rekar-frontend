'use client';

import { Printer, FileDown } from 'lucide-react';
import { Button } from '@/components/ui';
import { usePrint } from './usePrint';

type PrintButtonProps = {
  /** Optional document title for the PDF filename */
  filename?: string;
  /** Optional label override */
  label?: string;
  /** Show as 'pdf' style (with FileDown icon) or 'print' (with Printer icon) */
  variant?: 'print' | 'pdf' | 'ghost-pdf';
};

/**
 * PrintButton — دکمه قابل re-use برای چاپ/خروجی PDF
 *
 * Trigger می‌کند window.print() که در مرورگر کاربر "Save as PDF" را به‌عنوان
 * یکی از گزینه‌ها نمایش می‌دهد.
 */
export function PrintButton({
  filename, label, variant = 'pdf',
}: PrintButtonProps) {
  const print = usePrint({ documentTitle: filename });

  const defaultLabel = variant === 'print' ? 'چاپ' : 'خروجی PDF';
  const Icon = variant === 'print' ? Printer : FileDown;

  return (
    <Button
      variant={variant === 'ghost-pdf' ? 'ghost' : 'ghost'}
      onClick={print}
      iconStart={<Icon size={14} />}
      data-no-print
    >
      {label || defaultLabel}
    </Button>
  );
}
