'use client';

import { FileSpreadsheet, Printer } from 'lucide-react';
import { Button } from '@/components/ui';

type Props = {
  onExport: () => void;
  exportDisabled?: boolean;
};

export function ReportToolbar({ onExport, exportDisabled }: Props) {
  return (
    <div className="report-toolbar print:hidden rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 flex items-center justify-end gap-2">
      <Button variant="outline" iconStart={<Printer size={14} />} onClick={() => window.print()}>
        چاپ گزارش
      </Button>
      <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={onExport} disabled={exportDisabled}>
        خروجی اکسل
      </Button>
    </div>
  );
}
