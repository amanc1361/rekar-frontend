import type {
  BalanceSheetReport, PnLReport, BSItem, PnLItem, Tenant, User,
} from '@/types/api';

type Args = {
  balanceSheet: BalanceSheetReport;
  profitLoss: PnLReport;
  tenant: Tenant | null;
  user: User | null;
  fiscalYearName: string;
  printDateTime: string;
};

function formatN(v: string | number | null | undefined): string {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n) || n === 0) return '—';
  return new Intl.NumberFormat('fa-IR').format(n);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
}

function renderBSItems(items: BSItem[], depth = 0): string {
  const visible = items.filter((it) => Number(it.balance) !== 0 || it.children.length > 0);
  return visible
    .map((it) => {
      const padding = depth * 16;
      const isParent = it.children && it.children.length > 0;
      const cls = isParent ? 'parent' : 'leaf';
      return `
        <tr class="${cls}">
          <td style="padding-inline-start:${padding}px">${escapeHtml(it.account_code)} — ${escapeHtml(it.account_name)}</td>
          <td class="num">${formatN(it.balance)}</td>
        </tr>
        ${it.children ? renderBSItems(it.children, depth + 1) : ''}
      `;
    })
    .join('');
}

function renderPnLItems(items: PnLItem[], depth = 0): string {
  const visible = items.filter((it) => Number(it.amount) !== 0 || it.children.length > 0);
  return visible
    .map((it) => {
      const padding = depth * 16;
      const isParent = it.children && it.children.length > 0;
      const cls = isParent ? 'parent' : 'leaf';
      return `
        <tr class="${cls}">
          <td style="padding-inline-start:${padding}px">${escapeHtml(it.account_code)} — ${escapeHtml(it.account_name)}</td>
          <td class="num">${formatN(it.amount)}</td>
        </tr>
        ${it.children ? renderPnLItems(it.children, depth + 1) : ''}
      `;
    })
    .join('');
}

export function renderFinancialStatementsPrint(args: Args) {
  const { balanceSheet: bs, profitLoss: pnl, tenant, user, fiscalYearName, printDateTime } = args;

  const companyName = tenant?.legal_name || tenant?.name || 'شرکت';
  const nationalId = tenant?.national_id ?? '';
  const taxId = tenant?.tax_id ?? '';
  const logoTag = tenant?.logo_url
    ? `<img src="${escapeHtml(tenant.logo_url)}" alt="logo" class="logo" />`
    : '';

  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<title>صورت‌های مالی — ${escapeHtml(companyName)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: Tahoma, 'IRANSans', Arial, sans-serif;
    margin: 0; padding: 20mm 15mm;
    color: #111; background: #fff;
    direction: rtl;
  }
  .header {
    display: flex; align-items: flex-start; justify-content: space-between;
    border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 20px;
  }
  .header-info { flex: 1; }
  .header-info h1 { margin: 0 0 4px; font-size: 18px; font-weight: 700; }
  .header-info .meta { font-size: 11px; color: #555; line-height: 1.7; }
  .logo { max-height: 60px; max-width: 100px; object-fit: contain; }

  .doc-title {
    text-align: center; font-size: 14px; font-weight: 700;
    margin: 18px 0 4px; padding: 8px; background: #f5f5f5;
    border: 1px solid #ddd;
  }
  .doc-subtitle {
    text-align: center; font-size: 11px; color: #555; margin-bottom: 12px;
  }

  table {
    width: 100%; border-collapse: collapse; font-size: 11px;
    margin-bottom: 24px;
  }
  th, td {
    border: 1px solid #ccc; padding: 5px 8px; text-align: start;
  }
  th { background: #fafafa; font-weight: 700; }
  .num { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
  tr.parent td { font-weight: 600; background: #fafafa; }
  tr.total td { font-weight: 700; background: #eef; border-top: 2px solid #000; }
  tr.section-header td { background: #333; color: #fff; font-weight: 700; }

  .two-col {
    display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
  }
  .footer {
    margin-top: 32px; padding-top: 12px; border-top: 1px solid #ccc;
    font-size: 10px; color: #666;
    display: flex; justify-content: space-between;
  }
  .signatures {
    margin-top: 32px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 24px;
    text-align: center;
  }
  .sig-box {
    border-top: 1px solid #333; padding-top: 6px; font-size: 11px;
  }
  .imbalance { color: #c00; font-weight: 700; }
  @media print {
    body { padding: 15mm 10mm; }
    .doc-title { page-break-before: always; }
    .doc-title:first-of-type { page-break-before: auto; }
  }
</style>
</head>
<body>

<div class="header">
  <div class="header-info">
    <h1>${escapeHtml(companyName)}</h1>
    <div class="meta">
      ${nationalId ? `شناسه ملی: ${escapeHtml(nationalId)}` : ''}
      ${nationalId && taxId ? ' &nbsp;|&nbsp; ' : ''}
      ${taxId ? `شناسه مالیاتی: ${escapeHtml(taxId)}` : ''}
    </div>
    <div class="meta">دوره مالی: ${escapeHtml(fiscalYearName)}</div>
  </div>
  ${logoTag}
</div>

<!-- ─── ترازنامه ─── -->
<div class="doc-title">ترازنامه</div>
<div class="doc-subtitle">به تاریخ ${escapeHtml(bs.as_of_date)} &nbsp;|&nbsp; ارقام به ریال</div>

<div class="two-col">
  <table>
    <thead>
      <tr><th>دارایی‌ها</th><th class="num">مبلغ</th></tr>
    </thead>
    <tbody>
      ${renderBSItems(bs.assets)}
      <tr class="total"><td>جمع دارایی‌ها</td><td class="num">${formatN(bs.total_assets)}</td></tr>
    </tbody>
  </table>

  <table>
    <thead>
      <tr><th>بدهی‌ها و حقوق صاحبان سهام</th><th class="num">مبلغ</th></tr>
    </thead>
    <tbody>
      <tr class="section-header"><td colspan="2">بدهی‌ها</td></tr>
      ${renderBSItems(bs.liabilities)}
      <tr class="total"><td>جمع بدهی‌ها</td><td class="num">${formatN(bs.total_liabilities)}</td></tr>

      <tr class="section-header"><td colspan="2">حقوق صاحبان سهام</td></tr>
      ${renderBSItems(bs.equity)}
      ${Number(bs.net_income_of_period) !== 0 ? `
        <tr><td>سود (زیان) دوره جاری</td><td class="num">${formatN(bs.net_income_of_period)}</td></tr>
      ` : ''}
      <tr class="total"><td>جمع حقوق صاحبان سهام</td><td class="num">${formatN(bs.total_equity)}</td></tr>

      <tr class="total"><td>جمع بدهی‌ها و حقوق صاحبان سهام</td><td class="num">${formatN(Number(bs.total_liabilities) + Number(bs.total_equity))}</td></tr>
    </tbody>
  </table>
</div>

${!bs.is_balanced ? '<p class="imbalance">⚠ ترازنامه متوازن نیست — لطفاً اسناد را بررسی کنید.</p>' : ''}

<!-- ─── صورت سود و زیان ─── -->
<div class="doc-title">صورت سود و زیان</div>
<div class="doc-subtitle">برای دوره مالی از ${escapeHtml(pnl.from_date)} تا ${escapeHtml(pnl.to_date)} &nbsp;|&nbsp; ارقام به ریال</div>

<table>
  <thead>
    <tr><th>شرح</th><th class="num">مبلغ</th></tr>
  </thead>
  <tbody>
    <tr class="section-header"><td colspan="2">درآمدها</td></tr>
    ${renderPnLItems(pnl.revenues)}
    <tr class="total"><td>جمع درآمدها</td><td class="num">${formatN(pnl.total_revenue)}</td></tr>

    <tr class="section-header"><td colspan="2">هزینه‌ها</td></tr>
    ${renderPnLItems(pnl.expenses)}
    <tr class="total"><td>جمع هزینه‌ها</td><td class="num">${formatN(pnl.total_expense)}</td></tr>

    <tr class="total"><td>سود (زیان) خالص دوره</td><td class="num">${formatN(pnl.net_income)}</td></tr>
  </tbody>
</table>

<!-- ─── امضاها ─── -->
<div class="signatures">
  <div class="sig-box">مدیرعامل</div>
  <div class="sig-box">مدیر امور مالی</div>
  <div class="sig-box">حسابرس مستقل</div>
</div>

<div class="footer">
  <span>تهیه‌کننده: ${escapeHtml(user?.full_name ?? '')}</span>
  <span>تاریخ چاپ: ${escapeHtml(printDateTime)}</span>
</div>

<script>
  window.addEventListener('load', () => {
    setTimeout(() => window.print(), 300);
  });
</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    alert('لطفاً اجازه‌ی باز شدن popup را در مرورگر بدهید.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
