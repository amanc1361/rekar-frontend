'use client';

import { useEffect, useState } from 'react';
import { Printer, ArrowRight, ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { treasuryMethodLabel, accountTypeLabel } from '@/features/treasury/helpers';
import type { InternalTransfer, CashBox, BankAccount, Tenant } from '@/types/api';

type Props = {
  transfer: InternalTransfer;
  cashBoxes: CashBox[];
  bankAccounts: BankAccount[];
  tenant?: Tenant | null;
};

const DASH = '—';

export function TransferReceiptView({ transfer, cashBoxes, bankAccounts, tenant = null }: Props) {
  const [printedAt, setPrintedAt] = useState('');

  useEffect(() => {
    setPrintedAt(new Date().toLocaleDateString('fa-IR'));
    const t = setTimeout(() => window.print(), 300);
    return () => clearTimeout(t);
  }, []);

  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');

  const fromCash = transfer.from_cash_box_id
    ? cashBoxes.find((c) => c.id === transfer.from_cash_box_id) : null;
  const fromBank = transfer.from_bank_id
    ? bankAccounts.find((b) => b.id === transfer.from_bank_id) : null;
  const toCash = transfer.to_cash_box_id
    ? cashBoxes.find((c) => c.id === transfer.to_cash_box_id) : null;
  const toBank = transfer.to_bank_id
    ? bankAccounts.find((b) => b.id === transfer.to_bank_id) : null;

  const fromName = fromCash?.name || fromBank?.name || DASH;
  const fromMeta = fromBank
    ? `${fromBank.bank_name}${fromBank.account_number ? ` · ${toFa(fromBank.account_number)}` : ''}`
    : fromCash ? 'صندوق نقدی' : '';
  const toName = toCash?.name || toBank?.name || DASH;
  const toMeta = toBank
    ? `${toBank.bank_name}${toBank.account_number ? ` · ${toFa(toBank.account_number)}` : ''}`
    : toCash ? 'صندوق نقدی' : '';

  const hasFee = Number(transfer.fee) > 0;
  const grandTotal = Number(transfer.amount) + Number(transfer.fee);

  return (
    <>
      <style>{`
        @media screen {
          .tr-print-root { padding: 2rem; background: #f3f4f6; min-height: 100vh; }
          .tr-page-sheet { background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.08); margin: 0 auto; }
        }

        @media print {
          body * { visibility: hidden !important; }
          .tr-print-root, .tr-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .tr-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; }
        }

        .tr-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: #7c3aed; --soft: #f7f9fc;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .tr-page-sheet {
          width: 210mm; height: 297mm; padding: 18mm 14mm 14mm;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
          position: relative;
        }
        .tr-page-sheet:last-child { page-break-after: auto; break-after: auto; }

        .tr-head { grid-row: 1; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; padding-bottom: 16px; border-bottom: 2px solid var(--ink); }
        .tr-brand { display: flex; align-items: center; gap: 12px; }
        .tr-logo { width: 48px; height: 48px; border-radius: 12px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .tr-brand-name { font-size: 17px; font-weight: 800; }
        .tr-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .tr-title { text-align: center; }
        .tr-title h1 { font-size: 22px; font-weight: 800; margin: 0; line-height: 1.1; color: var(--accent); }
        .tr-title .sub { font-size: 11.5px; color: var(--ink2); margin-top: 4px; font-weight: 600; }
        .tr-corner { text-align: left; direction: ltr; }
        .tr-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .tr-corner .val { font-size: 22px; font-weight: 900; color: var(--accent); line-height: 1; margin-top: 3px; }

        .tr-info { grid-row: 2; margin-top: 16px; }
        .tr-meta { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
        .tr-meta-cell { padding: 10px 14px; border-left: 1px solid var(--line); background: var(--soft); }
        .tr-meta-cell:last-child { border-left: none; }
        .tr-meta-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .tr-meta-cell .v { font-size: 13px; font-weight: 800; color: var(--ink); }

        .tr-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 16px; }

        .tr-flow { display: grid; grid-template-columns: 1fr auto 1fr; gap: 14px; align-items: stretch; }
        .tr-endpoint { padding: 14px 16px; border-radius: 10px; border: 2px solid var(--line); background: #fff; }
        .tr-endpoint.from { border-color: #fecaca; background: #fef2f2; }
        .tr-endpoint.to { border-color: #bbf7d0; background: #f0fdf4; }
        .tr-endpoint .role { font-size: 11px; color: var(--ink3); font-weight: 700; margin-bottom: 5px; }
        .tr-endpoint .name { font-size: 14px; font-weight: 800; color: var(--ink); margin-bottom: 4px; }
        .tr-endpoint .meta { font-size: 10.5px; color: var(--ink2); font-weight: 500; line-height: 1.6; direction: ltr; text-align: right; font-feature-settings: "tnum"; }
        .tr-endpoint .meta .type { display: inline-block; padding: 1px 8px; border-radius: 4px; background: rgba(0,0,0,0.06); font-size: 9.5px; font-weight: 700; margin-bottom: 4px; }

        .tr-arrow { display: grid; place-items: center; padding: 0 8px; }
        .tr-arrow-icon { width: 48px; height: 48px; border-radius: 50%; background: var(--accent); color: #fff; display: grid; place-items: center; font-size: 24px; font-weight: 900; }

        .tr-amount-box { margin-top: 16px; padding: 16px 22px; background: linear-gradient(135deg, #7c3aed15 0%, #7c3aed08 100%); border: 2px solid var(--accent); border-radius: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
        .tr-amount-cell .k { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 5px; }
        .tr-amount-cell .v { font-size: 22px; font-weight: 900; color: var(--accent); line-height: 1; font-feature-settings: "tnum"; }
        .tr-amount-cell .v .currency { font-size: 13px; font-weight: 700; color: var(--ink2); margin-right: 5px; }
        .tr-amount-cell.with-fee .v { font-size: 24px; }

        .tr-amount-words { margin-top: 10px; padding: 10px 14px; background: #fff; border: 1.5px dashed var(--ink2); border-radius: 8px; font-size: 12.5px; font-weight: 700; line-height: 1.6; color: var(--ink); }
        .tr-amount-words .k { color: var(--ink3); font-weight: 700; margin-left: 8px; font-size: 11px; }

        .tr-narration { margin-top: 14px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; }
        .tr-narration .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .tr-narration .v { font-size: 12px; color: var(--ink); line-height: 1.7; min-height: 30px; }

        .tr-signatures { grid-row: 4; padding-top: 18px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 36px; break-inside: avoid; page-break-inside: avoid; }
        .tr-sig { text-align: center; }
        .tr-sig .role { font-size: 11.5px; color: var(--ink2); font-weight: 700; margin-bottom: 60px; }
        .tr-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10.5px; color: var(--ink3); font-weight: 500; }

        .tr-foot-wrap { grid-row: 5; }
        .tr-foot { padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink3); font-weight: 500; }
        .tr-foot .left { display: flex; gap: 14px; }
        .tr-foot b { color: var(--ink2); font-weight: 700; }

        .voided-stamp { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); font-size: 70px; font-weight: 900; color: rgba(176, 65, 53, 0.15); border: 6px solid rgba(176, 65, 53, 0.25); padding: 18px 50px; border-radius: 12px; pointer-events: none; z-index: 10; }
      `}</style>

      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.history.back()}>
          بازگشت
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      <div className="tr-print-root">
        <div className="tr-page-sheet">
          {transfer.is_voided && <div className="voided-stamp">باطل شد</div>}

          <div className="tr-head">
            <div className="tr-brand">
              <div className="tr-logo">{tenantInitial}</div>
              <div>
                <div className="tr-brand-name">{tenantName}</div>
                <div className="tr-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="tr-title">
              <h1>فیش انتقال داخلی</h1>
              <div className="sub">{treasuryMethodLabel(transfer.method)}</div>
            </div>
            <div className="tr-corner">
              <div className="lbl">شماره سند</div>
              <div className="val">#{toFa(transfer.transfer_number)}</div>
            </div>
          </div>

          <div className="tr-info">
            <div className="tr-meta">
              <div className="tr-meta-cell">
                <div className="k">تاریخ</div>
                <div className="v">{formatIsoJalali(transfer.transfer_date, DASH)}</div>
              </div>
              <div className="tr-meta-cell">
                <div className="k">روش انتقال</div>
                <div className="v">{treasuryMethodLabel(transfer.method)}</div>
              </div>
              <div className="tr-meta-cell">
                <div className="k">مرجع/پیگیری</div>
                <div className="v">{transfer.reference || DASH}</div>
              </div>
            </div>
          </div>

          <div className="tr-body">
            <div className="tr-flow">
              <div className="tr-endpoint from">
                <div className="role">از حساب (مبدأ)</div>
                <div className="name">{fromName}</div>
                <div className="meta">
                  <span className="type">{accountTypeLabel(transfer.from_type)}</span>
                  <br />
                  {fromMeta}
                </div>
              </div>
              <div className="tr-arrow">
                <div className="tr-arrow-icon">←</div>
              </div>
              <div className="tr-endpoint to">
                <div className="role">به حساب (مقصد)</div>
                <div className="name">{toName}</div>
                <div className="meta">
                  <span className="type">{accountTypeLabel(transfer.to_type)}</span>
                  <br />
                  {toMeta}
                </div>
              </div>
            </div>

            <div className="tr-amount-box">
              {hasFee ? (
                <>
                  <div className="tr-amount-cell">
                    <div className="k">مبلغ انتقالی</div>
                    <div className="v">{formatNumber(transfer.amount)}<span className="currency">ریال</span></div>
                  </div>
                  <div className="tr-amount-cell with-fee">
                    <div className="k">جمع کل با کارمزد</div>
                    <div className="v">{formatNumber(grandTotal)}<span className="currency">ریال</span></div>
                    <div style={{ fontSize: '10.5px', color: 'var(--ink2)', fontWeight: 600, marginTop: '4px' }}>
                      کارمزد: {formatNumber(transfer.fee)} ریال
                    </div>
                  </div>
                </>
              ) : (
                <div className="tr-amount-cell" style={{ gridColumn: 'span 2', textAlign: 'center' }}>
                  <div className="k">مبلغ انتقالی</div>
                  <div className="v" style={{ fontSize: '32px' }}>{formatNumber(transfer.amount)}<span className="currency">ریال</span></div>
                </div>
              )}
            </div>

            <div className="tr-amount-words">
              <span className="k">مبلغ انتقالی به حروف:</span>
              <span>{amountToPersianWords(transfer.amount)} ریال</span>
            </div>

            {transfer.description && (
              <div className="tr-narration">
                <div className="k">شرح:</div>
                <div className="v">{transfer.description}</div>
              </div>
            )}
          </div>

          <div className="tr-signatures">
            <div className="tr-sig">
              <div className="role">تنظیم‌کننده / صندوق‌دار</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="tr-sig">
              <div className="role">تأییدکننده / مدیر مالی</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
          </div>

          <div className="tr-foot-wrap">
            <div className="tr-foot">
              <div className="left">
                <span><b>شماره سند:</b> #{toFa(transfer.transfer_number)}</span>
                <span><b>چاپ:</b> {toFa(printedAt || DASH)}</span>
              </div>
              <div>صادرشده توسط سامانه ریکار</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
