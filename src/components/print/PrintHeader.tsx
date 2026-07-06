import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';

type PrintHeaderProps = {
  /** عنوان گزارش */
  title: string;
  /** نام شرکت */
  tenantName?: string;
  /** نام دوره مالی */
  fiscalYearName?: string;
  /** توضیحات دوره */
  period?: string;
  /** اطلاعات اضافی */
  meta?: string;
};

/**
 * PrintHeader — یک header مخفی که فقط هنگام print ظاهر می‌شود
 *
 * این کامپوننت در ابتدای صفحه print قرار می‌گیرد و header حرفه‌ای می‌سازد.
 * در حالت screen کاملاً نامرئی است.
 *
 * **استفاده** — کافی است یک بار در ابتدای محتوای گزارش گذاشته شود:
 * ```tsx
 * <div>
 *   <PrintHeader title="ترازآزمایشی" tenantName={tenant.name} fiscalYearName={fy.name} />
 *   <YourReportTable />
 * </div>
 * ```
 */
export function PrintHeader({
  title, tenantName, fiscalYearName, period, meta,
}: PrintHeaderProps) {
  const today = new Date();
  const todayJalali = formatIsoJalali(today.toISOString().slice(0, 10));
  const timeStr = `${toFa(today.getHours().toString().padStart(2, '0'))}:${toFa(today.getMinutes().toString().padStart(2, '0'))}`;

  return (
    <div className="print-header print-only">
      <div>
        {tenantName && (
          <div className="print-header__subtitle" style={{ fontSize: '11pt', fontWeight: 600 }}>
            {tenantName}
          </div>
        )}
        <h1 className="print-header__title">{title}</h1>
      </div>
      <div className="print-header__meta">
        {fiscalYearName && <div>دوره مالی: {fiscalYearName}</div>}
        {period && <div>{period}</div>}
        {meta && <div>{meta}</div>}
        <div>تاریخ چاپ: <span dir="ltr">{todayJalali}</span> — {timeStr}</div>
      </div>
    </div>
  );
}
