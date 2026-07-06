'use client';

import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Tenant, User } from '@/types/api';
import type { CashFlowReport, CashFlowSection } from '@/features/accounting/api';

type Props = {
  report: CashFlowReport;
  tenant: Tenant | null;
  user: User | null;
  fiscalYearName: string;
  printDateTime: string;
};

export function CashFlowPrintView({ report, tenant, fiscalYearName, printDateTime }: Props) {
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficial = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');

  const methodLabel = report.method === 'indirect' ? 'روش غیرمستقیم' : 'روش مستقیم';

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .cf-print-root, .cf-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .cf-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; display: block !important; }
        }
        @media screen { .cf-print-root { display: none; } }

        .cf-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --soft: #f7f9fc; --accent: #0369a1;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .cf-sheet {
          width: 210mm; min-height: 297mm; height: 297mm; overflow: hidden; padding: 18mm 14mm 14mm;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          box-sizing: border-box;
        }

        .cf-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; padding-bottom: 14px; border-bottom: 2px solid var(--ink); }
        .cf-brand { display: flex; align-items: center; gap: 12px; }
        .cf-logo { width: 48px; height: 48px; border-radius: 12px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .cf-brand-name { font-size: 17px; font-weight: 800; }
        .cf-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .cf-title { text-align: center; }
        .cf-title h1 { font-size: 22px; font-weight: 900; margin: 0; line-height: 1.1; color: var(--accent); }
        .cf-title .method { display: inline-block; padding: 3px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #e0f2fe; color: var(--accent); margin-top: 6px; }
        .cf-corner { text-align: left; }
        .cf-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .cf-corner .val { font-size: 13px; font-weight: 700; line-height: 1.4; margin-top: 3px; }

        .cf-info { margin-top: 14px; }
        .cf-meta { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
        .cf-meta-cell { padding: 10px 12px; border-left: 1px solid var(--line); background: var(--soft); }
        .cf-meta-cell:last-child { border-left: none; }
        .cf-meta-cell .k { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .cf-meta-cell .v { font-size: 12.5px; font-weight: 800; color: var(--ink); font-feature-settings: "tnum"; }

        .cf-body { min-height: 0; padding-top: 14px; }

        .cf-section { margin-top: 14px; }
        .cf-section:first-child { margin-top: 0; }
        .cf-section-title {
          padding: 10px 14px; background: #e0f2fe; border-right: 4px solid var(--accent);
          font-weight: 800; font-size: 13px; color: var(--accent);
        }
        .cf-section table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .cf-section td { padding: 6px 14px; border-top: 1px solid var(--line); font-size: 11.5px; }
        .cf-section td.amount { text-align: end; font-feature-settings: "tnum"; }
        .cf-section td.negative { color: #991b1b; }
        .cf-section tr.subtotal td { background: var(--soft); font-weight: 800; }
        .cf-section .acc-code { font-family: monospace; font-size: 10px; color: var(--ink3); margin-left: 6px; }

        .cf-summary {
          margin-top: 16px; padding: 14px; border: 2px solid var(--ink); border-radius: 8px;
        }
        .cf-summary table { width: 100%; }
        .cf-summary td { padding: 6px 0; font-size: 12px; }
        .cf-summary td.amount { text-align: end; font-weight: 700; font-feature-settings: "tnum"; }
        .cf-summary tr.final td { border-top: 2px solid var(--ink); padding-top: 10px; font-size: 14px; font-weight: 900; }

        .cf-signatures { padding-top: 18px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; break-inside: avoid; page-break-inside: avoid; }
        .cf-sig { text-align: center; }
        .cf-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
        .cf-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10px; color: var(--ink3); }

        .cf-foot { padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; font-size: 9.5px; color: var(--ink3); }
        .cf-foot b { color: var(--ink2); }
      `}</style>

      <div className="cf-print-root">
        <div className="cf-sheet">
          {/* Row 1: Header */}
          <div className="cf-head">
            <div className="cf-brand">
              <div className="cf-logo">{tenantInitial}</div>
              <div>
                <div className="cf-brand-name">{tenantName}</div>
                <div className="cf-brand-sub">{tenantOfficial}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="cf-title">
              <h1>صورت جریان وجوه نقد</h1>
              <span className="method">{methodLabel}</span>
            </div>
            <div className="cf-corner">
              <div className="lbl">دوره مالی</div>
              <div className="val">{fiscalYearName}</div>
            </div>
          </div>

          {/* Row 2: Meta */}
          <div className="cf-info">
            <div className="cf-meta">
              <div className="cf-meta-cell">
                <div className="k">از تاریخ</div>
                <div className="v">{formatIsoJalali(report.from_date)}</div>
              </div>
              <div className="cf-meta-cell">
                <div className="k">تا تاریخ</div>
                <div className="v">{formatIsoJalali(report.to_date)}</div>
              </div>
              <div className="cf-meta-cell">
                <div className="k">وضعیت موازنه</div>
                <div className="v">{report.is_balanced ? '✓ موازنه است' : '⚠ نامتوازن'}</div>
              </div>
            </div>
          </div>

          {/* Row 3: Body */}
          <div className="cf-body">
            <SectionPrint section={report.operating} />
            <SectionPrint section={report.investing} />
            <SectionPrint section={report.financing} />

            <div className="cf-summary">
              <table>
                <tbody>
                  <tr>
                    <td>تغییر خالص وجه نقد</td>
                    <td className={`amount ${Number(report.net_cash_change) < 0 ? 'negative' : ''}`}>
                      {Number(report.net_cash_change) < 0
                        ? `(${formatNumber(Math.abs(Number(report.net_cash_change)).toString())})`
                        : formatNumber(report.net_cash_change)}
                    </td>
                  </tr>
                  <tr>
                    <td>موجودی وجه نقد در ابتدای دوره</td>
                    <td className="amount">{formatNumber(report.cash_at_beginning)}</td>
                  </tr>
                  <tr className="final">
                    <td>موجودی وجه نقد در پایان دوره</td>
                    <td className="amount">{formatNumber(report.cash_at_end)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Row 4: Signatures */}
          <div className="cf-signatures">
            <div className="cf-sig">
              <div className="role">تهیه‌کننده</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="cf-sig">
              <div className="role">حسابدار ارشد</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="cf-sig">
              <div className="role">مدیر مالی</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
          </div>

          {/* Row 5: Footer */}
          <div className="cf-foot">
            <div>
              <span><b>صورت جریان وجوه نقد</b> · {methodLabel}</span>
            </div>
            <div>
              <span><b>چاپ:</b> {toFa(printDateTime || '—')}</span>
            </div>
            <div>ریکار · نرم‌افزار جامع حسابداری</div>
          </div>
        </div>
      </div>
    </>
  );
}

function SectionPrint({ section }: { section: CashFlowSection | null }) {
  if (!section) return null;

  return (
    <div className="cf-section">
      <div className="cf-section-title">{section.title}</div>
      {section.lines.length === 0 ? (
        <div style={{ padding: '12px', fontSize: '11px', color: '#9ca3af', textAlign: 'center' }}>
          هیچ تراکنش در این بخش یافت نشد
        </div>
      ) : (
        <table>
          <tbody>
            {section.lines.map((line, i) => {
              const amount = Number(line.amount);
              const isNegative = amount < 0;
              return (
                <tr key={i} className={line.is_subtotal ? 'subtotal' : ''}>
                  <td>
                    {line.account_code && (
                      <span className="acc-code">{toFa(line.account_code)}</span>
                    )}
                    {line.label}
                  </td>
                  <td className={`amount ${isNegative ? 'negative' : ''}`}>
                    {isNegative
                      ? `(${formatNumber(Math.abs(amount).toString())})`
                      : formatNumber(line.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
