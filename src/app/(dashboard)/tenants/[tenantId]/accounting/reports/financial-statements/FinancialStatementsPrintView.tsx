'use client';

import { Fragment } from 'react';
import { Card, CardContent } from '@/components/ui';
import type {
  BalanceSheetReport, PnLReport, BSItem, PnLItem, Tenant, User,
} from '@/types/api';
import { formatNumber } from '@/lib/utils';

type Props = {
  balanceSheet: BalanceSheetReport;
  profitLoss: PnLReport;
  tenant: Tenant | null;
  user: User | null;
  fiscalYearName: string;
  printDateTime: string;
};

function n(v: string | number | null | undefined): string {
  const num = Number(v ?? 0);
  if (!Number.isFinite(num) || num === 0) return '—';
  return formatNumber(num);
}

function BSRows({ items, depth = 0 }: { items: BSItem[]; depth?: number }) {
  const visible = items.filter((it) => Number(it.balance) !== 0 || it.children.length > 0);
  return (
    <>
      {visible.map((it) => {
        const isParent = it.children && it.children.length > 0;
        return (
          <Fragment key={`${it.account_code}-${depth}`}>
            <tr className={isParent ? 'font-semibold bg-[var(--bg-secondary)]' : ''}>
              <td className="px-2 py-1.5 border border-[var(--border-secondary)]" style={{ paddingInlineStart: depth * 16 + 8 }}>
                <span className="text-[var(--text-tertiary)] tabular-nums ms-1">{it.account_code}</span>
                {it.account_name}
              </td>
              <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-secondary)]">
                {n(it.balance)}
              </td>
            </tr>
            {it.children && <BSRows items={it.children} depth={depth + 1} />}
          </Fragment>
        );
      })}
    </>
  );
}

function PnLRows({ items, depth = 0 }: { items: PnLItem[]; depth?: number }) {
  const visible = items.filter((it) => Number(it.amount) !== 0 || it.children.length > 0);
  return (
    <>
      {visible.map((it) => {
        const isParent = it.children && it.children.length > 0;
        return (
          <Fragment key={`${it.account_code}-${depth}`}>
            <tr className={isParent ? 'font-semibold bg-[var(--bg-secondary)]' : ''}>
              <td className="px-2 py-1.5 border border-[var(--border-secondary)]" style={{ paddingInlineStart: depth * 16 + 8 }}>
                <span className="text-[var(--text-tertiary)] tabular-nums ms-1">{it.account_code}</span>
                {it.account_name}
              </td>
              <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-secondary)]">
                {n(it.amount)}
              </td>
            </tr>
            {it.children && <PnLRows items={it.children} depth={depth + 1} />}
          </Fragment>
        );
      })}
    </>
  );
}

export function FinancialStatementsPrintView({
  balanceSheet: bs, profitLoss: pnl, tenant, fiscalYearName,
}: Props) {
  const companyName = tenant?.legal_name || tenant?.name || '';
  const totalLiabEquity = Number(bs.total_liabilities) + Number(bs.total_equity);

  return (
    <Card>
      <CardContent className="p-6 space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-[var(--border-primary)]">
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{companyName}</h2>
            <div className="text-xs text-[var(--text-tertiary)] mt-1 space-y-0.5">
              {tenant?.national_id && <div>شناسه ملی: {tenant.national_id}</div>}
              {tenant?.tax_id && <div>شناسه مالیاتی: {tenant.tax_id}</div>}
              <div>دوره مالی: {fiscalYearName}</div>
            </div>
          </div>
          {tenant?.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tenant.logo_url} alt="logo" className="h-14 max-w-[80px] object-contain" />
          )}
        </div>

        {/* ─── ترازنامه ─── */}
        <section>
          <h3 className="text-center font-bold py-2 bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            ترازنامه
          </h3>
          <p className="text-center text-xs text-[var(--text-tertiary)] my-2">
            به تاریخ {bs.as_of_date} | ارقام به ریال
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* دارایی‌ها */}
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="px-2 py-1.5 text-start border border-[var(--border-secondary)] bg-[var(--bg-secondary)]">دارایی‌ها</th>
                  <th className="px-2 py-1.5 text-end border border-[var(--border-secondary)] bg-[var(--bg-secondary)] w-32">مبلغ</th>
                </tr>
              </thead>
              <tbody>
                <BSRows items={bs.assets} />
                <tr className="font-bold bg-[var(--brand-primary)]/5">
                  <td className="px-2 py-2 border border-[var(--border-primary)]">جمع دارایی‌ها</td>
                  <td className="px-2 py-2 text-end tabular-nums border border-[var(--border-primary)]">
                    {n(bs.total_assets)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* بدهی‌ها و حقوق صاحبان سهام */}
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="px-2 py-1.5 text-start border border-[var(--border-secondary)] bg-[var(--bg-secondary)]">بدهی‌ها و حقوق صاحبان سهام</th>
                  <th className="px-2 py-1.5 text-end border border-[var(--border-secondary)] bg-[var(--bg-secondary)] w-32">مبلغ</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-[var(--text-primary)] text-[var(--bg-primary)] font-bold">
                  <td colSpan={2} className="px-2 py-1.5">بدهی‌ها</td>
                </tr>
                <BSRows items={bs.liabilities} />
                <tr className="font-bold bg-[var(--brand-primary)]/5">
                  <td className="px-2 py-1.5 border border-[var(--border-primary)]">جمع بدهی‌ها</td>
                  <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-primary)]">
                    {n(bs.total_liabilities)}
                  </td>
                </tr>

                <tr className="bg-[var(--text-primary)] text-[var(--bg-primary)] font-bold">
                  <td colSpan={2} className="px-2 py-1.5">حقوق صاحبان سهام</td>
                </tr>
                <BSRows items={bs.equity} />
                {Number(bs.net_income_of_period) !== 0 && (
                  <tr>
                    <td className="px-2 py-1.5 border border-[var(--border-secondary)]">
                      سود (زیان) دوره جاری
                    </td>
                    <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-secondary)]">
                      {n(bs.net_income_of_period)}
                    </td>
                  </tr>
                )}
                <tr className="font-bold bg-[var(--brand-primary)]/5">
                  <td className="px-2 py-1.5 border border-[var(--border-primary)]">جمع حقوق صاحبان سهام</td>
                  <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-primary)]">
                    {n(bs.total_equity)}
                  </td>
                </tr>

                <tr className="font-bold bg-[var(--brand-primary)]/10">
                  <td className="px-2 py-2 border border-[var(--border-primary)]">
                    جمع بدهی‌ها و حقوق صاحبان سهام
                  </td>
                  <td className="px-2 py-2 text-end tabular-nums border border-[var(--border-primary)]">
                    {n(totalLiabEquity)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {!bs.is_balanced && (
            <p className="mt-3 text-sm text-[var(--brand-danger)] font-semibold">
              ⚠ ترازنامه متوازن نیست — لطفاً اسناد را بررسی کنید.
            </p>
          )}
        </section>

        {/* ─── صورت سود و زیان ─── */}
        <section>
          <h3 className="text-center font-bold py-2 bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            صورت سود و زیان
          </h3>
          <p className="text-center text-xs text-[var(--text-tertiary)] my-2">
            برای دوره مالی از {pnl.from_date} تا {pnl.to_date} | ارقام به ریال
          </p>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="px-2 py-1.5 text-start border border-[var(--border-secondary)] bg-[var(--bg-secondary)]">شرح</th>
                <th className="px-2 py-1.5 text-end border border-[var(--border-secondary)] bg-[var(--bg-secondary)] w-40">مبلغ</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[var(--text-primary)] text-[var(--bg-primary)] font-bold">
                <td colSpan={2} className="px-2 py-1.5">درآمدها</td>
              </tr>
              <PnLRows items={pnl.revenues} />
              <tr className="font-bold bg-[var(--brand-primary)]/5">
                <td className="px-2 py-1.5 border border-[var(--border-primary)]">جمع درآمدها</td>
                <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-primary)]">
                  {n(pnl.total_revenue)}
                </td>
              </tr>

              <tr className="bg-[var(--text-primary)] text-[var(--bg-primary)] font-bold">
                <td colSpan={2} className="px-2 py-1.5">هزینه‌ها</td>
              </tr>
              <PnLRows items={pnl.expenses} />
              <tr className="font-bold bg-[var(--brand-primary)]/5">
                <td className="px-2 py-1.5 border border-[var(--border-primary)]">جمع هزینه‌ها</td>
                <td className="px-2 py-1.5 text-end tabular-nums border border-[var(--border-primary)]">
                  {n(pnl.total_expense)}
                </td>
              </tr>

              <tr className="font-bold bg-[var(--brand-success)]/10">
                <td className="px-2 py-2 border border-[var(--border-primary)]">
                  سود (زیان) خالص دوره
                </td>
                <td className="px-2 py-2 text-end tabular-nums border border-[var(--border-primary)]">
                  {n(pnl.net_income)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </CardContent>
    </Card>
  );
}
