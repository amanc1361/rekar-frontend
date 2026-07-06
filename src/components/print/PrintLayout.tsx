import type { ReactNode } from 'react';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';

type PrintLayoutProps = {
  /** Report title (shown at top in print) */
  title: string;
  /** Optional subtitle / description */
  subtitle?: string;
  /** Tenant / company name */
  tenantName?: string;
  /** Period description: "تا ۱۴۰۳/۱۲/۲۹" or "از ۱۴۰۳/۰۱/۰۱ تا ۱۴۰۳/۱۲/۲۹" */
  period?: string;
  /** Fiscal year name */
  fiscalYearName?: string;
  /** Additional meta line */
  meta?: string;
  /** Children — the actual report content */
  children: ReactNode;
};

/**
 * PrintLayout — wrapper مشترک برای همه گزارشات
 *
 * - در حالت screen: فقط children را render می‌کند (transparent wrapper)
 * - در حالت print: header حرفه‌ای با title، tenant name، تاریخ، logo اضافه می‌کند
 *
 * **استفاده**:
 * ```tsx
 * <PrintLayout title="ترازآزمایشی" tenantName={tenant.name} period="تا ۱۴۰۴/۰۲/۳۱">
 *   <YourReportContent />
 * </PrintLayout>
 * ```
 */
export function PrintLayout({
  title, subtitle, tenantName, period, fiscalYearName, meta, children,
}: PrintLayoutProps) {
  const today = new Date();
  const todayJalali = formatIsoJalali(today.toISOString().slice(0, 10));
  const timeStr = `${toFa(today.getHours().toString().padStart(2, '0'))}:${toFa(today.getMinutes().toString().padStart(2, '0'))}`;

  return (
    <div className="print-area">
      {/* Print header — only visible when printing */}
      <div className="print-header print-only">
        <div>
          {tenantName && (
            <div className="print-header__subtitle" style={{ fontSize: '11pt', fontWeight: 600 }}>
              {tenantName}
            </div>
          )}
          <h1 className="print-header__title">{title}</h1>
          {subtitle && <div className="print-header__subtitle">{subtitle}</div>}
        </div>
        <div className="print-header__meta">
          {fiscalYearName && <div>دوره مالی: {fiscalYearName}</div>}
          {period && <div>{period}</div>}
          {meta && <div>{meta}</div>}
          <div>تاریخ چاپ: <span dir="ltr">{todayJalali}</span> — {timeStr}</div>
        </div>
      </div>

      {/* Actual content */}
      {children}

      {/* Print footer */}
      <div className="print-footer print-only">
        تولید شده توسط سامانه حسابداری ریکار
      </div>
    </div>
  );
}
