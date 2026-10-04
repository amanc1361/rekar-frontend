import { notFound } from 'next/navigation';
import { getSlipAction } from '@/features/payroll/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { PayslipPrintView } from './PayslipPrintView';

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
  finalized: 'دائم‌شده',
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
  return <PayslipPrintView slip={s} tenant={tenant} />;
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
