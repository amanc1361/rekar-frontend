import type { ReactNode } from 'react';
import { formatDateTime } from '@/lib/utils';

type MetadataItem = {
  label: string;
  value: ReactNode;
};

type Props = {
  tenantName?: string | null;
  tenantSubtitle?: string | null;
  reportTitle: string;
  periodText?: string;
  metadata?: MetadataItem[];
  children: ReactNode;
};

export function getTenantFirstLetter(name?: string | null): string {
  return Array.from((name ?? '').trim())[0] ?? '؟';
}

export function PrintableReportShell(props: Props) {
  return (
    <section className="print-report-root" dir="rtl" aria-label={props.reportTitle}>
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body * { visibility: hidden !important; }
          .print-report-root, .print-report-root * { visibility: visible !important; }
          .print-report-root { position: absolute !important; inset: 0 !important; width: 100% !important; margin: 0 !important; }
          .report-toolbar, .no-print, nav, aside, header { display: none !important; }
          .report-sheet { width: 190mm !important; min-height: 277mm !important; margin: 0 auto !important; box-shadow: none !important; border: 0 !important; page-break-after: always; }
          .report-sheet:last-child { page-break-after: auto; }
          .report-table tr { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>
      <div className="space-y-4 print:space-y-0">
        {props.children}
      </div>
    </section>
  );
}

export function ReportSheet({
  tenantName,
  tenantSubtitle,
  reportTitle,
  periodText,
  metadata = [],
  pageLabel,
  children,
}: Props & { pageLabel?: string }) {
  const safeTenantName = tenantName?.trim() || '—';

  return (
    <div className="report-sheet mx-auto max-w-[210mm] rounded-md border border-[var(--border-primary)] bg-white p-5 text-slate-900 shadow-sm print:rounded-none print:p-[12mm]">
      <div className="grid grid-cols-1 gap-4 border-b border-slate-200 pb-4 md:grid-cols-[1fr_auto_1fr] print:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-slate-900 text-lg font-black text-white">
            {getTenantFirstLetter(safeTenantName)}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{safeTenantName}</p>
            {tenantSubtitle && <p className="mt-0.5 text-xs text-slate-500">{tenantSubtitle}</p>}
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-extrabold text-slate-950 print:text-lg">{reportTitle}</h2>
          {periodText && <p className="mt-1 text-xs font-semibold text-slate-500">{periodText}</p>}
        </div>
        <div className="text-left text-xs text-slate-500">
          {pageLabel && <p className="font-semibold text-slate-700">{pageLabel}</p>}
          <p>تاریخ چاپ: {formatDateTime(new Date())}</p>
        </div>
      </div>
      {metadata.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-b border-slate-100 pb-3 text-xs text-slate-600">
          {metadata.map((item) => (
            <span key={item.label}>
              <b className="text-slate-900">{item.label}: </b>
              {item.value}
            </span>
          ))}
        </div>
      )}
      <div className="mt-4">{children}</div>
    </div>
  );
}
