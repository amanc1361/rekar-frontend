import { notFound } from 'next/navigation';
import { getSlipAction } from '@/features/payroll/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { PrintButton } from './PrintButton';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = {
  title: 'چاپ فیش حقوقی',
  robots: { index: false, follow: false },
};

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

const STATUS_FA: Record<string, string> = {
  draft:     'پیش‌نویس',
  finalized: 'قطعی‌شده',
  paid:      'پرداخت‌شده',
  cancelled: 'لغو شده',
};

const PAYMENT_FA: Record<string, string> = {
  bank_transfer: 'حواله بانکی',
  cash:          'نقدی',
  cheque:        'چک',
};

export default async function SlipPrintPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [slipR, tenantR] = await Promise.all([
    getSlipAction(tenantId, id),
    getTenantAction(tenantId),
  ]);

  if (slipR.status === 'error') return notFound();

  const s = slipR.data;
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;
  const monthName = JALALI_MONTHS[s.period_month_jalali - 1];

  return (
    <div className="print-root" dir="rtl">
      <style dangerouslySetInnerHTML={{ __html: PRINT_STYLES }} />

      <div className="print-toolbar no-print">
        <PrintButton />
      </div>

      <div className="page">
        {/* Header — شرکت */}
        <header className="page-header">
          <div className="company-info">
            {tenant?.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tenant.logo_url} alt="logo" className="logo" />
            )}
            <div>
              <h1 className="company-name">{tenant?.legal_name || tenant?.name || 'شرکت'}</h1>
              <div className="company-meta">
                {tenant?.national_id && (
                  <span>شناسه ملی: <span className="num">{toFa(tenant.national_id)}</span></span>
                )}
                {tenant?.tax_id && (
                  <span>کد اقتصادی: <span className="num">{toFa(tenant.tax_id)}</span></span>
                )}
              </div>
            </div>
          </div>
          <div className="slip-meta">
            <div className="slip-title">فیش حقوقی</div>
            <div className="slip-no">شماره: <span className="num">{s.slip_no}</span></div>
            <div className="slip-period">دوره: {monthName} {toFa(s.period_year_jalali)}</div>
          </div>
        </header>

        {/* Employee info */}
        <section className="emp-info">
          <table className="info-table">
            <tbody>
              <tr>
                <th>نام و نام خانوادگی</th>
                <td>{s.employee_name}</td>
                <th>کد پرسنلی</th>
                <td className="num">{toFa(s.employee_personnel_code)}</td>
              </tr>
              <tr>
                <th>حکم استخدام</th>
                <td className="num">{s.contract_no}</td>
                <th>شماره شبا</th>
                <td className="num">{s.employee_bank_sheba ? toFa(s.employee_bank_sheba) : '—'}</td>
              </tr>
              <tr>
                <th>وضعیت فیش</th>
                <td colSpan={3}>
                  {STATUS_FA[s.status] || s.status}
                  {s.status === 'paid' && s.payment_date && (
                    <span className="paid-info">
                      {' '}— پرداخت در {formatDate(s.payment_date)}
                      {s.payment_method && ` به‌صورت ${PAYMENT_FA[s.payment_method]}`}
                      {s.payment_ref && <> (مرجع: <span className="num">{toFa(s.payment_ref)}</span>)</>}
                    </span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* روزها */}
        <section className="days">
          <h2 className="section-title">روزها و ساعات</h2>
          <table className="days-table">
            <thead>
              <tr>
                <th>کار</th>
                <th>استحقاقی</th>
                <th>استعلاجی</th>
                <th>بدون حقوق</th>
                <th>اضافه‌کار (ساعت)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="num">{toFa(s.working_days)}</td>
                <td className="num">{toFa(s.vacation_days)}</td>
                <td className="num">{toFa(s.sick_days)}</td>
                <td className="num">{toFa(s.unpaid_leave_days)}</td>
                <td className="num">{toFa(s.overtime_hours)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* دریافتی + کسورات */}
        <section className="amounts">
          <div className="amounts-grid">
            <div className="col">
              <h2 className="section-title">دریافتی‌ها</h2>
              <table className="amounts-table">
                <tbody>
                  <Row k="حقوق پایه" v={s.base_salary_actual} />
                  <Row k="حق مسکن" v={s.housing_allowance} />
                  <Row k="بن خواروبار" v={s.food_allowance} />
                  <Row k="حق اولاد" v={s.child_allowance} />
                  <Row k="ایاب و ذهاب" v={s.transportation_allowance} />
                  <Row k="اضافه‌کاری" v={s.overtime_amount} />
                  <Row k="پاداش" v={s.bonus} />
                </tbody>
                <tfoot>
                  <tr>
                    <th>جمع دریافتی</th>
                    <td className="num total">{formatNumber(s.total_earnings)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="col">
              <h2 className="section-title">کسورات</h2>
              <table className="amounts-table">
                <tbody>
                  <Row k="بیمه (سهم کارمند ۷٪)" v={s.insurance_employee_share} />
                  <Row k="مالیات بر حقوق" v={s.tax} />
                  <Row k="قسط وام" v={s.loan_deduction} />
                  <Row k="مساعده" v={s.advance_deduction} />
                  {s.other_deductions.map((d, i) => (
                    <Row key={i} k={d.title || 'کسر متفرقه'} v={d.amount} />
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th>جمع کسورات</th>
                    <td className="num total">{formatNumber(s.total_deductions)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>

        {/* خالص پرداختی */}
        <section className="net">
          <div className="net-row">
            <span className="net-label">خالص پرداختی</span>
            <span className="net-amount num">{formatNumber(s.net_payable)}</span>
            <span className="net-unit">ریال</span>
          </div>
        </section>

        {s.notes && (
          <section className="notes">
            <strong>یادداشت: </strong>{s.notes}
          </section>
        )}

        <div className="page-spacer" />

        {/* امضاها */}
        <footer className="signatures">
          <div className="signature">
            <div className="signature-line" />
            <span>دریافت‌کننده</span>
          </div>
          <div className="signature">
            <div className="signature-line" />
            <span>تأییدکننده / حسابدار</span>
          </div>
          <div className="signature">
            <div className="signature-line" />
            <span>مدیریت</span>
          </div>
        </footer>

        <div className="footer-meta">
          چاپ‌شده در {new Date().toLocaleDateString('fa-IR')}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <tr>
      <td>{k}</td>
      <td className="num">{formatNumber(v)}</td>
    </tr>
  );
}

const PRINT_STYLES = `
  @page { size: A4; margin: 0; }

  .print-root {
    background: white;
    color: #111;
    font-family: 'Vazirmatn', system-ui, -apple-system, sans-serif;
    min-height: 100vh;
    padding: 24px;
  }

  .print-toolbar {
    max-width: 800px;
    margin: 0 auto 16px;
    display: flex;
    justify-content: flex-end;
  }

  .page {
    max-width: 800px;
    margin: 0 auto;
    background: white;
    padding: 24px;
    border: 1px solid #ddd;
    box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    display: flex;
    flex-direction: column;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #222;
    padding-bottom: 12px;
    margin-bottom: 16px;
  }
  .company-info { display: flex; gap: 12px; align-items: center; }
  .logo { height: 56px; width: auto; object-fit: contain; }
  .company-name { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
  .company-meta { display: flex; gap: 12px; font-size: 11px; color: #555; flex-wrap: wrap; }
  .slip-meta { text-align: left; }
  .slip-title { font-size: 16px; font-weight: 700; }
  .slip-no, .slip-period { font-size: 12px; color: #444; margin-top: 4px; }

  .emp-info { margin-bottom: 14px; }
  .info-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .info-table th, .info-table td {
    border: 1px solid #ccc;
    padding: 5px 8px;
    text-align: right;
  }
  .info-table th {
    background: #f5f5f5;
    font-weight: 600;
    width: 18%;
  }
  .paid-info { color: #1a7a3a; }

  .section-title {
    font-size: 12px;
    font-weight: 700;
    margin: 0 0 6px;
    padding: 4px 8px;
    background: #f5f5f5;
    border-right: 3px solid #333;
  }

  .days { margin-bottom: 14px; }
  .days-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .days-table th, .days-table td {
    border: 1px solid #ccc;
    padding: 6px;
    text-align: center;
  }
  .days-table th { background: #f5f5f5; font-weight: 600; }

  .amounts { margin-bottom: 14px; }
  .amounts-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .amounts-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .amounts-table td, .amounts-table th {
    border: 1px solid #ddd;
    padding: 4px 8px;
  }
  .amounts-table td:first-child { text-align: right; }
  .amounts-table td:last-child { text-align: left; }
  .amounts-table tfoot th {
    background: #eee;
    font-weight: 700;
    text-align: right;
  }
  .amounts-table .total { font-weight: 700; }

  .net {
    margin-bottom: 18px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .net-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 12px 16px;
    background: #f0f8ff;
    border: 2px solid #1a4fa0;
    border-radius: 4px;
  }
  .net-label { font-size: 14px; font-weight: 700; }
  .net-amount { font-size: 20px; font-weight: 700; color: #1a4fa0; }
  .net-unit { font-size: 11px; color: #666; }

  .notes {
    font-size: 11px;
    padding: 8px;
    background: #fafafa;
    border-right: 3px solid #999;
    margin-bottom: 18px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* فاصله انعطاف‌پذیر — امضاها را به انتهای صفحه می‌چسباند */
  .page-spacer { flex: 1; min-height: 24px; }

  .signatures {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 30px;
    margin-top: 24px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .signature {
    text-align: center;
    font-size: 12px;
    color: #444;
  }
  .signature-line {
    border-top: 1px solid #333;
    margin-bottom: 6px;
    margin-top: 36px;
  }

  .footer-meta {
    margin-top: 16px;
    padding-top: 8px;
    border-top: 1px solid #ddd;
    text-align: center;
    font-size: 10px;
    color: #888;
    break-inside: avoid;
  }

  .num { font-variant-numeric: tabular-nums; }

  @media print {
    .print-root { padding: 0; }
    .page {
      border: none;
      box-shadow: none;
      max-width: none;
      width: 210mm;
      height: 297mm;
      padding: 14mm 12mm 12mm;
      margin: 0;
      box-sizing: border-box;
      overflow: hidden;
    }
    .no-print { display: none !important; }
    body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;
