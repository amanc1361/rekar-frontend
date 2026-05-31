'use client';

import { useEffect, useState } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { chequeDirectionLabel, chequeStatusLabel } from '@/features/treasury/helpers';
import type { Cheque, BankAccount, Tenant } from '@/types/api';

type Props = {
  cheque: Cheque;
  bankAccount?: BankAccount | null;
  tenant?: Tenant | null;
};

const DASH = '—';

export function ChequeReceiptView({ cheque, bankAccount = null, tenant = null }: Props) {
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

  const isReceived = cheque.direction === 'received';
  const accentColor = isReceived ? '#15803d' : '#2451a8';
  const docTitle = isReceived ? 'رسید چک دریافتی' : 'مستندات چک صادره';

  // وضعیت اینکه آیا برگشتی شده — استمپ قرمز
  const isBounced = cheque.status === 'bounced';
  const isCancelled = cheque.status === 'cancelled';

  return (
    <>
      <style>{`
        @media screen {
          .chq-print-root { padding: 2rem; background: #f3f4f6; min-height: 100vh; }
          .chq-page-sheet { background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.08); margin: 0 auto; }
        }

        @media print {
          body * { visibility: hidden !important; }
          .chq-print-root, .chq-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .chq-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; }
        }

        .chq-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: ${accentColor}; --soft: #f7f9fc;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .chq-page-sheet {
          width: 210mm; height: 297mm; padding: 18mm 14mm 14mm;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
        }
        .chq-page-sheet:last-child { page-break-after: auto; break-after: auto; }

        .chq-head { grid-row: 1; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; padding-bottom: 16px; border-bottom: 2px solid var(--ink); }
        .chq-brand { display: flex; align-items: center; gap: 12px; }
        .chq-logo { width: 48px; height: 48px; border-radius: 12px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .chq-brand-name { font-size: 17px; font-weight: 800; }
        .chq-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .chq-title { text-align: center; }
        .chq-title h1 { font-size: 22px; font-weight: 800; margin: 0; line-height: 1.1; color: var(--accent); }
        .chq-title .sub { font-size: 11.5px; color: var(--ink2); margin-top: 4px; font-weight: 600; }
        .chq-status-pill { display: inline-block; margin-top: 6px; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: var(--soft); color: var(--ink2); }
        .chq-status-pill.success { background: #dcfce7; color: #15803d; }
        .chq-status-pill.warning { background: #fef3c7; color: #b45309; }
        .chq-status-pill.danger { background: #fee2e2; color: #991b1b; }
        .chq-status-pill.info { background: #dbeafe; color: #1e40af; }
        .chq-corner { text-align: left; direction: ltr; }
        .chq-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .chq-corner .val { font-size: 16px; font-weight: 900; color: var(--accent); line-height: 1; margin-top: 3px; font-family: monospace; }

        .chq-info { grid-row: 2; margin-top: 16px; }
        .chq-bank-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .chq-bank-cell { padding: 10px 14px; background: var(--soft); border-radius: 8px; border-right: 4px solid var(--accent); }
        .chq-bank-cell .role { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 5px; }
        .chq-bank-cell .name { font-size: 14px; font-weight: 800; color: var(--ink); }
        .chq-bank-cell .meta { font-size: 11px; color: var(--ink2); font-weight: 500; margin-top: 3px; }

        .chq-numbers { margin-top: 14px; display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
        .chq-num-cell { padding: 10px 14px; border-left: 1px solid var(--line); background: #fff; }
        .chq-num-cell:last-child { border-left: none; }
        .chq-num-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .chq-num-cell .v { font-size: 14px; font-weight: 800; color: var(--ink); font-family: monospace; direction: ltr; text-align: right; }
        .chq-num-cell .v.warn { color: #b04135; }

        .chq-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 16px; position: relative; }

        .chq-amount-box { padding: 18px 22px; background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}08 100%); border: 2px solid var(--accent); border-radius: 12px; }
        .chq-amount-box .lbl { font-size: 12px; color: var(--ink2); font-weight: 700; margin-bottom: 6px; }
        .chq-amount-box .value { font-size: 32px; font-weight: 900; color: var(--accent); line-height: 1; font-feature-settings: "tnum"; }
        .chq-amount-box .currency { font-size: 15px; font-weight: 700; color: var(--ink2); margin-right: 6px; }
        .chq-amount-words { margin-top: 10px; padding: 10px 14px; background: #fff; border: 1.5px dashed var(--ink2); border-radius: 8px; font-size: 13px; font-weight: 700; line-height: 1.6; color: var(--ink); }
        .chq-amount-words .k { color: var(--ink3); font-weight: 700; margin-left: 8px; font-size: 11px; }

        .chq-parties { margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .chq-party { padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; }
        .chq-party .role { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 5px; }
        .chq-party .name { font-size: 13px; font-weight: 800; color: var(--ink); }
        .chq-party .meta { font-size: 10.5px; color: var(--ink2); margin-top: 3px; direction: ltr; text-align: right; font-feature-settings: "tnum"; }

        .chq-narration { margin-top: 14px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; }
        .chq-narration .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .chq-narration .v { font-size: 12px; color: var(--ink); line-height: 1.7; min-height: 30px; }

        .chq-bounce { margin-top: 12px; padding: 10px 14px; background: #fee2e2; border: 1px solid #fca5a5; border-radius: 8px; }
        .chq-bounce .k { font-size: 11px; color: #991b1b; font-weight: 800; margin-bottom: 3px; }
        .chq-bounce .v { font-size: 12px; color: #7f1d1d; line-height: 1.6; }

        .chq-signatures { grid-row: 4; padding-top: 18px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; break-inside: avoid; page-break-inside: avoid; }
        .chq-sig { text-align: center; }
        .chq-sig .role { font-size: 11.5px; color: var(--ink2); font-weight: 700; margin-bottom: 55px; }
        .chq-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10.5px; color: var(--ink3); font-weight: 500; }

        .chq-foot-wrap { grid-row: 5; }
        .chq-foot { padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink3); font-weight: 500; }
        .chq-foot .left { display: flex; gap: 14px; }
        .chq-foot b { color: var(--ink2); font-weight: 700; }

        .stamp { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); font-size: 70px; font-weight: 900; padding: 18px 50px; border-radius: 12px; pointer-events: none; z-index: 10; opacity: 0.18; border: 6px solid currentColor; }
        .stamp.bounced { color: #991b1b; }
        .stamp.cancelled { color: #6b7280; }
      `}</style>

      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.history.back()}>
          بازگشت
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      <div className="chq-print-root">
        <div className="chq-page-sheet">
          {isBounced && <div className="stamp bounced">برگشتی</div>}
          {isCancelled && <div className="stamp cancelled">باطل</div>}

          <div className="chq-head">
            <div className="chq-brand">
              <div className="chq-logo">{tenantInitial}</div>
              <div>
                <div className="chq-brand-name">{tenantName}</div>
                <div className="chq-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="chq-title">
              <h1>{docTitle}</h1>
              <div className="sub">{chequeDirectionLabel(cheque.direction)}</div>
              <div className={`chq-status-pill ${
                cheque.status === 'cleared' || cheque.status === 'paid' ? 'success' :
                cheque.status === 'bounced' || cheque.status === 'cancelled' ? 'danger' :
                cheque.status === 'deposited' || cheque.status === 'issued' ? 'info' :
                'warning'
              }`}>{chequeStatusLabel(cheque.status)}</div>
            </div>
            <div className="chq-corner">
              <div className="lbl">شماره چک</div>
              <div className="val">{toFa(cheque.cheque_number)}</div>
            </div>
          </div>

          <div className="chq-info">
            <div className="chq-bank-row">
              <div className="chq-bank-cell">
                <div className="role">بانک صادرکننده</div>
                <div className="name">{cheque.bank_name || bankAccount?.bank_name || DASH}</div>
                <div className="meta">شعبه: {cheque.branch_name || DASH}</div>
              </div>
              <div className="chq-bank-cell">
                <div className="role">{isReceived ? 'سپرده‌گذاری به' : 'صادرشده از حساب'}</div>
                <div className="name">{bankAccount?.name || DASH}</div>
                <div className="meta">{bankAccount?.account_number ? `حساب: ${toFa(bankAccount.account_number)}` : DASH}</div>
              </div>
            </div>

            <div className="chq-numbers">
              <div className="chq-num-cell">
                <div className="k">شماره چک</div>
                <div className="v">{toFa(cheque.cheque_number || DASH)}</div>
              </div>
              <div className="chq-num-cell">
                <div className="k">سریال</div>
                <div className="v">{toFa(cheque.serial_number || DASH)}</div>
              </div>
              <div className="chq-num-cell">
                <div className="k">تاریخ سررسید</div>
                <div className="v warn">{formatIsoJalali(cheque.due_date, DASH)}</div>
              </div>
            </div>
          </div>

          <div className="chq-body">
            <div className="chq-amount-box">
              <div className="lbl">مبلغ چک</div>
              <div className="value">
                {formatNumber(cheque.amount)}
                <span className="currency">{cheque.currency_code || 'ریال'}</span>
              </div>
              <div className="chq-amount-words">
                <span className="k">به حروف:</span>
                <span>{amountToPersianWords(cheque.amount)} {!cheque.currency_code || cheque.currency_code === 'IRR' ? 'ریال' : cheque.currency_code}</span>
              </div>
            </div>

            <div className="chq-parties">
              <div className="chq-party">
                <div className="role">صادرکننده چک (پرداخت‌کننده)</div>
                <div className="name">{cheque.payer_name || DASH}</div>
                {cheque.payer_id_no && <div className="meta">کد ملی / شناسه: {toFa(cheque.payer_id_no)}</div>}
              </div>
              <div className="chq-party">
                <div className="role">در وجه (ذی‌نفع)</div>
                <div className="name">{cheque.payee_name || DASH}</div>
                <div className="meta">تاریخ صدور: {formatIsoJalali(cheque.issue_date, DASH)}</div>
              </div>
            </div>

            {cheque.description && (
              <div className="chq-narration">
                <div className="k">بابت:</div>
                <div className="v">{cheque.description}</div>
              </div>
            )}

            {isBounced && cheque.bounce_reason && (
              <div className="chq-bounce">
                <div className="k">⚠ علت برگشت چک:</div>
                <div className="v">{cheque.bounce_reason}</div>
              </div>
            )}
          </div>

          <div className="chq-signatures">
            <div className="chq-sig">
              <div className="role">{isReceived ? 'صادرکننده چک' : 'دریافت‌کننده چک'}</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="chq-sig">
              <div className="role">{isReceived ? 'دریافت‌کننده (شرکت)' : 'صادرکننده (شرکت)'}</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="chq-sig">
              <div className="role">مسئول مالی</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
          </div>

          <div className="chq-foot-wrap">
            <div className="chq-foot">
              <div className="left">
                <span><b>شماره چک:</b> {toFa(cheque.cheque_number)}</span>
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
