'use client';

import { useEffect, useState } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  treasuryDirectionLabel, treasuryMethodLabel, accountTypeLabel,
} from '@/features/treasury/helpers';
import type {
  TreasuryTransaction, CashBox, BankAccount, LedgerAccount, Tenant,
} from '@/types/api';

type Props = {
  transaction: TreasuryTransaction;
  cashBoxes: CashBox[];
  bankAccounts: BankAccount[];
  counterpartyAccount?: LedgerAccount | null;
  tenant?: Tenant | null;
};

const DASH = '—';

export function TreasuryReceiptView({
  transaction, cashBoxes, bankAccounts, counterpartyAccount = null, tenant = null,
}: Props) {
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

  const isIn = transaction.direction === 'in';
  const accentColor = isIn ? '#15803d' : '#b04135';
  const docTitle = isIn ? 'رسید دریافت وجه' : 'فیش پرداخت وجه';

  const cashBox = transaction.cash_box_id
    ? cashBoxes.find((c) => c.id === transaction.cash_box_id)
    : null;
  const bankAccount = transaction.bank_account_id
    ? bankAccounts.find((b) => b.id === transaction.bank_account_id)
    : null;

  const sourceName = cashBox?.name || bankAccount?.name || DASH;
  const sourceMeta = bankAccount
    ? `${bankAccount.bank_name}${bankAccount.account_number ? ` · ${bankAccount.account_number}` : ''}`
    : cashBox
      ? `صندوق نقدی`
      : '';

  return (
    <>
      <style>{`
        @media screen {
          .treas-print-root { padding: 2rem; background: #f3f4f6; min-height: 100vh; }
          .treas-page-sheet { background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.08); margin: 0 auto; }
        }

        @media print {
          body * { visibility: hidden !important; }
          .treas-print-root, .treas-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .treas-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; }
        }

        .treas-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: ${accentColor}; --soft: #f7f9fc;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .treas-page-sheet {
          width: 210mm; height: 297mm; padding: 18mm 14mm 14mm;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
        }
        .treas-page-sheet:last-child { page-break-after: auto; break-after: auto; }

        .treas-head { grid-row: 1; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; padding-bottom: 16px; border-bottom: 2px solid var(--ink); }
        .treas-brand { display: flex; align-items: center; gap: 12px; }
        .treas-logo { width: 48px; height: 48px; border-radius: 12px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .treas-brand-name { font-size: 17px; font-weight: 800; }
        .treas-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .treas-title { text-align: center; }
        .treas-title h1 { font-size: 24px; font-weight: 800; margin: 0; line-height: 1.1; color: var(--accent); }
        .treas-title .sub { font-size: 11.5px; color: var(--ink2); margin-top: 4px; font-weight: 600; }
        .treas-corner { text-align: left; direction: ltr; }
        .treas-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .treas-corner .val { font-size: 22px; font-weight: 900; color: var(--accent); line-height: 1; margin-top: 3px; }

        .treas-info { grid-row: 2; margin-top: 18px; }
        .treas-meta { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
        .treas-meta-cell { padding: 10px 14px; border-left: 1px solid var(--line); background: var(--soft); }
        .treas-meta-cell:last-child { border-left: none; }
        .treas-meta-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .treas-meta-cell .v { font-size: 13.5px; font-weight: 800; color: var(--ink); }

        .treas-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 16px; }

        .treas-amount-box { padding: 18px 22px; background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}08 100%); border: 2px solid var(--accent); border-radius: 12px; }
        .treas-amount-box .lbl { font-size: 12px; color: var(--ink2); font-weight: 700; margin-bottom: 6px; }
        .treas-amount-box .value { font-size: 32px; font-weight: 900; color: var(--accent); line-height: 1; font-feature-settings: "tnum"; }
        .treas-amount-box .currency { font-size: 16px; font-weight: 700; color: var(--ink2); margin-right: 6px; }
        .treas-amount-words { margin-top: 10px; padding: 10px 14px; background: #fff; border: 1.5px dashed var(--ink2); border-radius: 8px; font-size: 13px; font-weight: 700; line-height: 1.6; color: var(--ink); }
        .treas-amount-words .k { color: var(--ink3); font-weight: 700; margin-left: 8px; font-size: 11px; }

        .treas-details { margin-top: 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .treas-detail-block { padding: 14px 16px; background: var(--soft); border-radius: 8px; border-right: 4px solid var(--accent); }
        .treas-detail-block .role { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 6px; }
        .treas-detail-block .name { font-size: 14px; font-weight: 800; color: var(--ink); margin-bottom: 4px; }
        .treas-detail-block .meta { font-size: 11px; color: var(--ink2); font-weight: 500; line-height: 1.6; direction: ltr; text-align: right; font-feature-settings: "tnum"; }

        .treas-narration { margin-top: 16px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; }
        .treas-narration .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .treas-narration .v { font-size: 12px; color: var(--ink); line-height: 1.7; min-height: 30px; }

        .treas-signatures { grid-row: 4; padding-top: 18px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 36px; break-inside: avoid; page-break-inside: avoid; }
        .treas-sig { text-align: center; }
        .treas-sig .role { font-size: 12px; color: var(--ink2); font-weight: 700; margin-bottom: 60px; }
        .treas-sig .line { border-top: 1px solid var(--ink2); padding-top: 8px; font-size: 11px; color: var(--ink3); font-weight: 500; }

        .treas-foot-wrap { grid-row: 5; }
        .treas-foot { padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink3); font-weight: 500; }
        .treas-foot .left { display: flex; gap: 14px; }
        .treas-foot b { color: var(--ink2); font-weight: 700; }

        .voided-stamp { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); font-size: 80px; font-weight: 900; color: rgba(176, 65, 53, 0.15); border: 6px solid rgba(176, 65, 53, 0.25); padding: 20px 60px; border-radius: 12px; pointer-events: none; z-index: 10; }
      `}</style>

      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.history.back()}>
          بازگشت
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      <div className="treas-print-root">
        <div className="treas-page-sheet" style={{ position: 'relative' }}>
          {transaction.is_voided && (
            <div className="voided-stamp">باطل شد</div>
          )}

          <div className="treas-head">
            <div className="treas-brand">
              <div className="treas-logo">{tenantInitial}</div>
              <div>
                <div className="treas-brand-name">{tenantName}</div>
                <div className="treas-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="treas-title">
              <h1>{docTitle}</h1>
              <div className="sub">{treasuryMethodLabel(transaction.method)}</div>
            </div>
            <div className="treas-corner">
              <div className="lbl">شماره سند</div>
              <div className="val">#{toFa(transaction.transaction_number)}</div>
            </div>
          </div>

          <div className="treas-info">
            <div className="treas-meta">
              <div className="treas-meta-cell">
                <div className="k">تاریخ</div>
                <div className="v">{formatIsoJalali(transaction.transaction_date, DASH)}</div>
              </div>
              <div className="treas-meta-cell">
                <div className="k">نوع تراکنش</div>
                <div className="v">{treasuryDirectionLabel(transaction.direction)} ({treasuryMethodLabel(transaction.method)})</div>
              </div>
              <div className="treas-meta-cell">
                <div className="k">مرجع/پیگیری</div>
                <div className="v">{transaction.reference || DASH}</div>
              </div>
            </div>
          </div>

          <div className="treas-body">
            <div className="treas-amount-box">
              <div className="lbl">مبلغ {treasuryDirectionLabel(transaction.direction)}</div>
              <div className="value">
                {formatNumber(transaction.amount)}
                <span className="currency">{transaction.currency_code || 'ریال'}</span>
              </div>
              <div className="treas-amount-words">
                <span className="k">به حروف:</span>
                <span>{amountToPersianWords(transaction.amount)} {transaction.currency_code === 'IRR' || !transaction.currency_code ? 'ریال' : transaction.currency_code}</span>
              </div>
            </div>

            <div className="treas-details">
              <div className="treas-detail-block">
                <div className="role">{isIn ? 'وجه دریافت‌شده به' : 'وجه پرداخت‌شده از'}</div>
                <div className="name">{sourceName}</div>
                <div className="meta">{accountTypeLabel(transaction.account_type)}{sourceMeta ? ` · ${sourceMeta}` : ''}</div>
              </div>
              <div className="treas-detail-block">
                <div className="role">{isIn ? 'دریافت‌شده از' : 'پرداخت‌شده به'}</div>
                <div className="name">{counterpartyAccount?.name || DASH}</div>
                <div className="meta">{counterpartyAccount?.code ? `کد: ${toFa(counterpartyAccount.code)}` : ''}</div>
              </div>
            </div>

            <div className="treas-narration">
              <div className="k">شرح:</div>
              <div className="v">{transaction.description || DASH}</div>
            </div>
          </div>

          <div className="treas-signatures">
            <div className="treas-sig">
              <div className="role">{isIn ? 'دریافت‌کننده وجه (صندوق‌دار)' : 'پرداخت‌کننده وجه (صندوق‌دار)'}</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="treas-sig">
              <div className="role">{isIn ? 'پرداخت‌کننده (طرف معامله)' : 'دریافت‌کننده (طرف معامله)'}</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
          </div>

          <div className="treas-foot-wrap">
            <div className="treas-foot">
              <div className="left">
                <span><b>شماره سند:</b> #{toFa(transaction.transaction_number)}</span>
                <span><b>چاپ:</b> {toFa(printedAt || DASH)}</span>
                {transaction.is_reconciled && <span><b>وضعیت:</b> مغایرت‌گیری شده</span>}
              </div>
              <div>صادرشده توسط سامانه ریکار</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
