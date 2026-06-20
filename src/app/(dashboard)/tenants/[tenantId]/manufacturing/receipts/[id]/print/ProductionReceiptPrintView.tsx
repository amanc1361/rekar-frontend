'use client';

import { useEffect, useState } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { ProductionReceipt } from '@/features/manufacturing/types';
import type { Tenant } from '@/types/api';

type Props = {
  receipt: ProductionReceipt;
  tenant?: Tenant | null;
};

const DASH = '—';

const STATUS_LABEL: Record<string, { label: string; bg: string; color: string }> = {
  draft:     { label: 'پیش‌نویس',  bg: '#fef3c7', color: '#92400e' },
  posted:    { label: 'ثبت قطعی',   bg: '#dcfce7', color: '#15803d' },
  cancelled: { label: 'لغو شده',    bg: '#fee2e2', color: '#991b1b' },
};

export function ProductionReceiptPrintView({ receipt, tenant = null }: Props) {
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

  const status = STATUS_LABEL[receipt.status] || STATUS_LABEL.draft;
  const hasWastage = Number(receipt.wasted_quantity) > 0;
  const totalProduced = Number(receipt.quantity) + Number(receipt.wasted_quantity);

  return (
    <>
      <style>{`
        @media screen {
          .pr-print-root { padding: 2rem; background: #f3f4f6; min-height: 100vh; }
          .pr-page-sheet { background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.08); margin: 0 auto; }
        }

        @media print {
          body * { visibility: hidden !important; }
          .pr-print-root, .pr-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .pr-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; }
        }

        .pr-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: #15803d; --soft: #f7f9fc;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .pr-page-sheet {
          width: 210mm; height: 297mm; padding: 18mm 14mm 14mm;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
        }
        .pr-page-sheet:last-child { page-break-after: auto; break-after: auto; }

        .pr-head { grid-row: 1; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; padding-bottom: 16px; border-bottom: 2px solid var(--ink); }
        .pr-brand { display: flex; align-items: center; gap: 12px; }
        .pr-logo { width: 48px; height: 48px; border-radius: 12px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .pr-brand-name { font-size: 17px; font-weight: 800; }
        .pr-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .pr-title { text-align: center; }
        .pr-title h1 { font-size: 22px; font-weight: 800; margin: 0; line-height: 1.1; color: var(--accent); }
        .pr-title .sub { font-size: 11.5px; color: var(--ink2); margin-top: 4px; font-weight: 600; }
        .pr-status-pill { display: inline-block; margin-top: 5px; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${status.bg}; color: ${status.color}; }
        .pr-corner { text-align: left; direction: ltr; }
        .pr-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .pr-corner .val { font-size: 18px; font-weight: 900; color: var(--accent); line-height: 1; margin-top: 3px; font-family: monospace; }

        .pr-info { grid-row: 2; margin-top: 16px; }
        .pr-meta { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
        .pr-meta-cell { padding: 10px 14px; border-left: 1px solid var(--line); background: var(--soft); }
        .pr-meta-cell:last-child { border-left: none; }
        .pr-meta-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .pr-meta-cell .v { font-size: 13px; font-weight: 800; color: var(--ink); }

        .pr-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 16px; }

        .pr-product-card { padding: 16px 22px; background: linear-gradient(135deg, #15803d15 0%, #15803d08 100%); border: 2px solid var(--accent); border-radius: 12px; }
        .pr-product-card .lbl { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 5px; }
        .pr-product-card .name { font-size: 20px; font-weight: 900; color: var(--ink); margin-bottom: 4px; }
        .pr-product-card .code { font-size: 12px; color: var(--ink2); font-weight: 600; font-family: monospace; direction: ltr; text-align: right; }

        .pr-quantities { margin-top: 14px; display: grid; grid-template-columns: ${hasWastage ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)'}; gap: 12px; }
        .pr-qty-cell { padding: 14px 16px; border: 2px solid var(--line); border-radius: 10px; background: #fff; text-align: center; }
        .pr-qty-cell.produced { border-color: var(--accent); background: #f0fdf4; }
        .pr-qty-cell.wastage { border-color: #fca5a5; background: #fef2f2; }
        .pr-qty-cell.total { border-color: var(--ink2); background: #fff; }
        .pr-qty-cell .k { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 6px; }
        .pr-qty-cell .v { font-size: 24px; font-weight: 900; line-height: 1; font-feature-settings: "tnum"; }
        .pr-qty-cell.produced .v { color: var(--accent); }
        .pr-qty-cell.wastage .v { color: #b04135; }
        .pr-qty-cell.total .v { color: var(--ink); }

        .pr-cost { margin-top: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .pr-cost-cell { padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--soft); }
        .pr-cost-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .pr-cost-cell .v { font-size: 16px; font-weight: 800; color: var(--ink); font-feature-settings: "tnum"; }
        .pr-cost-cell .v.accent { color: var(--accent); font-size: 18px; }

        .pr-amount-words { margin-top: 12px; padding: 10px 14px; background: #fff; border: 1.5px dashed var(--ink2); border-radius: 8px; font-size: 12.5px; font-weight: 700; line-height: 1.6; color: var(--ink); }
        .pr-amount-words .k { color: var(--ink3); font-weight: 700; margin-left: 8px; font-size: 11px; }

        .pr-context { margin-top: 14px; padding: 12px 14px; background: var(--soft); border-right: 4px solid var(--accent); border-radius: 6px; }
        .pr-context .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .pr-context .v { font-size: 13px; font-weight: 700; color: var(--ink); }

        .pr-narration { margin-top: 12px; padding: 10px 14px; border: 1px solid var(--line); border-radius: 8px; }
        .pr-narration .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .pr-narration .v { font-size: 12px; color: var(--ink); line-height: 1.7; min-height: 24px; }

        .pr-signatures { grid-row: 4; padding-top: 18px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; break-inside: avoid; page-break-inside: avoid; }
        .pr-sig { text-align: center; }
        .pr-sig .role { font-size: 11.5px; color: var(--ink2); font-weight: 700; margin-bottom: 55px; }
        .pr-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10.5px; color: var(--ink3); font-weight: 500; }

        .pr-foot-wrap { grid-row: 5; }
        .pr-foot { padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink3); font-weight: 500; }
        .pr-foot .left { display: flex; gap: 14px; }
        .pr-foot b { color: var(--ink2); font-weight: 700; }
      `}</style>

      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.history.back()}>
          بازگشت
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      <div className="pr-print-root">
        <div className="pr-page-sheet">
          <div className="pr-head">
            <div className="pr-brand">
              <div className="pr-logo">{tenantInitial}</div>
              <div>
                <div className="pr-brand-name">{tenantName}</div>
                <div className="pr-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="pr-title">
              <h1>رسید محصول تولید</h1>
              <div className="sub">ورود به انبار محصول</div>
              <div className="pr-status-pill">{status.label}</div>
            </div>
            <div className="pr-corner">
              <div className="lbl">شماره رسید</div>
              <div className="val">{receipt.receipt_no}</div>
            </div>
          </div>

          <div className="pr-info">
            <div className="pr-meta">
              <div className="pr-meta-cell">
                <div className="k">تاریخ رسید</div>
                <div className="v">{formatIsoJalali(receipt.receipt_date, DASH)}</div>
              </div>
              <div className="pr-meta-cell">
                <div className="k">انبار ورود</div>
                <div className="v">{receipt.warehouse_name || DASH}</div>
              </div>
              <div className="pr-meta-cell">
                <div className="k">دستور تولید</div>
                <div className="v">{receipt.order_no || DASH}</div>
              </div>
            </div>
          </div>

          <div className="pr-body">
            <div className="pr-product-card">
              <div className="lbl">محصول تولیدشده</div>
              <div className="name">{receipt.product_name || DASH}</div>
              <div className="code">کد: {toFa(receipt.product_code) || DASH}</div>
            </div>

            <div className="pr-quantities">
              <div className="pr-qty-cell produced">
                <div className="k">مقدار تولید سالم</div>
                <div className="v">{formatNumber(receipt.quantity)}</div>
              </div>
              {hasWastage && (
                <div className="pr-qty-cell wastage">
                  <div className="k">ضایعات</div>
                  <div className="v">{formatNumber(receipt.wasted_quantity)}</div>
                </div>
              )}
              <div className="pr-qty-cell total">
                <div className="k">جمع کل تولید</div>
                <div className="v">{formatNumber(totalProduced)}</div>
              </div>
            </div>

            <div className="pr-cost">
              <div className="pr-cost-cell">
                <div className="k">قیمت تمام‌شده هر واحد</div>
                <div className="v">{Number(receipt.unit_cost) > 0 ? `${formatNumber(receipt.unit_cost)} ریال` : DASH}</div>
              </div>
              <div className="pr-cost-cell">
                <div className="k">ارزش کل تولید</div>
                <div className="v accent">{Number(receipt.total_cost) > 0 ? `${formatNumber(receipt.total_cost)} ریال` : DASH}</div>
              </div>
            </div>

            {Number(receipt.total_cost) > 0 && (
              <div className="pr-amount-words">
                <span className="k">ارزش کل به حروف:</span>
                <span>{amountToPersianWords(receipt.total_cost)} ریال</span>
              </div>
            )}

            <div className="pr-context">
              <div className="k">برای دستور تولید</div>
              <div className="v">{receipt.order_no}</div>
            </div>

            {receipt.notes && (
              <div className="pr-narration">
                <div className="k">یادداشت:</div>
                <div className="v">{receipt.notes}</div>
              </div>
            )}
          </div>

          <div className="pr-signatures">
            <div className="pr-sig">
              <div className="role">تحویل‌دهنده (مسئول تولید)</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="pr-sig">
              <div className="role">تحویل‌گیرنده (انباردار)</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
            <div className="pr-sig">
              <div className="role">مدیر کنترل کیفیت</div>
              <div className="line">امضاء و تاریخ</div>
            </div>
          </div>

          <div className="pr-foot-wrap">
            <div className="pr-foot">
              <div className="left">
                <span><b>شماره رسید:</b> {receipt.receipt_no}</span>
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
