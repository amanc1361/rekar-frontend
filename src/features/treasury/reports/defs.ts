import { CHEQUE_STATUS_LABEL, METHOD_LABEL, type Method } from '../core/types';

/** ستون گزارش جدولی (هم‌نام کلیدهای API) */
export type RCol = {
  key: string; header: string; kind?: 'text' | 'number' | 'date' | 'enum'; money?: boolean; date?: boolean; options?: { value: string; label: string }[];
  /** نمایش: وضعیت چک، روش‌ها، جهت */
  format?: 'status' | 'methods' | 'direction' | 'kind';
  /** پیوند ردیف به مدرک (کلید شناسه در ردیف و الگوی مسیر) */
  link?: { idKey: string; path: (row: Record<string, unknown>) => string };
  filterable?: boolean; sortable?: boolean;
};
/** فیلترهای غیرستونی گزارش */
export type RFilter = 'party' | 'account' | 'source_account' | 'dest_account' | 'method_receipt' | 'method_payment' | 'direction' | 'preset' | 'bank';
export type ReportDef = { key: string; title: string; description: string; cols: RCol[]; filters: RFilter[]; defaultSort: string; dir?: 'asc' | 'desc'; totals: { key: string; label: string }[] };

const opt = (m: Record<string, string>, keys?: string[]) => (keys ?? Object.keys(m)).map((value) => ({ value, label: m[value] }));
const rcvStatus = opt(CHEQUE_STATUS_LABEL, ['on_hand', 'deposited', 'collected', 'bounced', 'spent', 'cancelled']);
const issStatus = opt(CHEQUE_STATUS_LABEL, ['issued', 'cleared', 'bounced', 'cancelled']);
const allStatus = opt(CHEQUE_STATUS_LABEL);
const docStatus = [{ value: 'posted', label: 'ثبت‌شده' }, { value: 'cancelled', label: 'ابطال‌شده' }];
const dirOpt = [{ value: 'received', label: 'دریافتی' }, { value: 'issued', label: 'صادره' }];
const kindOpt = [{ value: 'bank', label: 'حساب بانکی' }, { value: 'cash', label: 'صندوق' }, { value: 'petty', label: 'تنخواه' }];
const chequeLink = { idKey: 'id', path: (r: Record<string, unknown>) => `cheques/${r.direction ?? ''}/${r.id}` };
const voucherLink = (kind: string, idKey = 'voucher_id') => ({ idKey, path: (r: Record<string, unknown>) => `vouchers/${kind}/${r[idKey]}` });

export const methodsText = (m: string) => m.split(',').filter(Boolean).map((x) => METHOD_LABEL[x as Method] ?? x).join('، ');

export const REPORTS: ReportDef[] = [
  { key: 'cheques-received', title: 'صورت چک‌های وارده طی دوره', description: 'چک‌های دریافتی بازه با محل فعلی هر چک', defaultSort: 'received_date', filters: ['party'],
    totals: [{ key: 'amount', label: 'جمع مبلغ (بدون ابطال‌شده‌ها)' }],
    cols: [
      { key: 'received_date', header: 'تاریخ دریافت', kind: 'date', date: true },
      { key: 'cheque_number', header: 'شماره چک', kind: 'text', link: { idKey: 'id', path: (r) => `cheques/received/${r.id}` } },
      { key: 'sayad_id', header: 'صیادی', kind: 'text' }, { key: 'drawer_name', header: 'صادرکننده', kind: 'text' },
      { key: 'party_name', header: 'دریافت از', kind: 'text' }, { key: 'bank_name', header: 'بانک', kind: 'text' }, { key: 'branch_name', header: 'شعبه', filterable: false, sortable: false },
      { key: 'amount', header: 'مبلغ', kind: 'number', money: true }, { key: 'due_date', header: 'سررسید', kind: 'date', date: true },
      { key: 'status', header: 'وضعیت', kind: 'enum', options: rcvStatus, format: 'status' }, { key: 'location', header: 'محل فعلی', filterable: false, sortable: false },
      { key: 'description', header: 'توضیحات', filterable: false, sortable: false }] },
  { key: 'cheques-issued', title: 'صورت چک‌های صادره طی دوره', description: 'چک‌های صادره با تاریخ وصول', defaultSort: 'issue_date', filters: ['party', 'account'],
    totals: [{ key: 'amount', label: 'جمع مبلغ (بدون ابطال‌شده‌ها)' }],
    cols: [
      { key: 'issue_date', header: 'تاریخ صدور', kind: 'date', date: true },
      { key: 'cheque_number', header: 'شماره چک', kind: 'text', link: { idKey: 'id', path: (r) => `cheques/issued/${r.id}` } },
      { key: 'party_name', header: 'گیرنده', kind: 'text' }, { key: 'bank_name', header: 'بانک', kind: 'text' }, { key: 'account_title', header: 'حساب بانکی', filterable: false, sortable: false },
      { key: 'amount', header: 'مبلغ', kind: 'number', money: true }, { key: 'due_date', header: 'سررسید', kind: 'date', date: true },
      { key: 'status', header: 'وضعیت', kind: 'enum', options: issStatus, format: 'status' }, { key: 'cleared_date', header: 'تاریخ وصول', date: true, filterable: false, sortable: false },
      { key: 'description', header: 'توضیحات', filterable: false, sortable: false }] },
  { key: 'transfers-in', title: 'صورت حواله‌های بانکی وارده', description: 'دریافت‌های حواله‌ی بانکی', defaultSort: 'date', filters: ['party', 'account'],
    totals: [{ key: 'amount', label: 'جمع (قبض‌های ثبت‌شده)' }],
    cols: [
      { key: 'date', header: 'تاریخ', kind: 'date', date: true },
      { key: 'voucher_number', header: 'شماره قبض', kind: 'number', link: voucherLink('receipt') },
      { key: 'party_name', header: 'طرف حساب', kind: 'text' }, { key: 'account_title', header: 'حساب مقصد', kind: 'text' }, { key: 'bank_name', header: 'بانک', kind: 'text' },
      { key: 'amount', header: 'مبلغ', kind: 'number', money: true }, { key: 'reference', header: 'شماره پیگیری', kind: 'text' },
      { key: 'description', header: 'توضیحات', filterable: false, sortable: false }, { key: 'user_name', header: 'کاربر', kind: 'text' },
      { key: 'status', header: 'وضعیت قبض', kind: 'enum', options: docStatus, format: 'status' }] },
  { key: 'transfers', title: 'صورت انتقال وجه داخلی', description: 'انتقال‌ها بین حساب‌های نقدی شرکت', defaultSort: 'transfer_date', filters: ['source_account', 'dest_account'],
    totals: [{ key: 'amount', label: 'جمع مبلغ' }, { key: 'fee', label: 'جمع کارمزد' }],
    cols: [
      { key: 'transfer_date', header: 'تاریخ', kind: 'date', date: true },
      { key: 'transfer_number', header: 'شماره انتقال', kind: 'number', link: { idKey: 'id', path: (r) => `internal-transfers/${r.id}` } },
      { key: 'source_kind', header: 'نوع مبدأ', kind: 'enum', options: kindOpt }, { key: 'source_title', header: 'حساب مبدأ', filterable: false, sortable: false },
      { key: 'dest_kind', header: 'نوع مقصد', kind: 'enum', options: kindOpt }, { key: 'dest_title', header: 'حساب مقصد', filterable: false, sortable: false },
      { key: 'amount', header: 'مبلغ', kind: 'number', money: true }, { key: 'fee', header: 'کارمزد', money: true, filterable: false, sortable: false },
      { key: 'reference', header: 'شماره پیگیری', kind: 'text' }, { key: 'description', header: 'توضیحات', filterable: false, sortable: false },
      { key: 'user_name', header: 'کاربر', kind: 'text' }, { key: 'status', header: 'وضعیت', kind: 'enum', options: docStatus, format: 'status' }] },
  ...(['receipts', 'payments'] as const).map((k): ReportDef => ({
    key: k, title: k === 'receipts' ? 'صورت قبض‌های دریافت طی دوره' : 'صورت قبض‌های پرداخت طی دوره', description: 'قبض‌ها با خلاصه‌ی روش‌ها، حساب‌ها و چک‌ها',
    defaultSort: 'voucher_date', filters: ['party', 'account', k === 'receipts' ? 'method_receipt' : 'method_payment', 'bank'],
    totals: [{ key: 'posted_count', label: 'تعداد ثبت‌شده' }, { key: 'amount', label: 'جمع مبلغ (ثبت‌شده)' }],
    cols: [
      { key: 'voucher_date', header: 'تاریخ', kind: 'date', date: true },
      { key: 'voucher_number', header: 'شماره قبض', kind: 'number', link: voucherLink(k === 'receipts' ? 'receipt' : 'payment', 'id') },
      { key: 'party_name', header: 'طرف حساب', kind: 'text' }, { key: 'total_amount', header: 'مبلغ کل', kind: 'number', money: true },
      { key: 'methods', header: 'روش‌ها', format: 'methods', filterable: false, sortable: false }, { key: 'accounts', header: 'حساب‌ها', filterable: false, sortable: false },
      { key: 'cheque_count', header: 'تعداد چک', filterable: false, sortable: false }, { key: 'cheque_amount', header: 'مبلغ چک', money: true, filterable: false, sortable: false },
      { key: 'description', header: 'توضیحات', filterable: false, sortable: false }, { key: 'user_name', header: 'کاربر', kind: 'text' },
      { key: 'status', header: 'وضعیت', kind: 'enum', options: docStatus, format: 'status' }],
  })),
  { key: 'cheques-due', title: 'گزارش چک‌های سررسید', description: 'چک‌های در جریان بر اساس سررسید؛ پیامک یادآوری برای دریافتی‌ها', defaultSort: 'due_date', dir: 'asc',
    filters: ['preset', 'direction', 'party'], totals: [{ key: 'received_amount', label: 'جمع دریافتی' }, { key: 'issued_amount', label: 'جمع صادره' }],
    cols: [
      { key: 'direction', header: 'نوع', kind: 'enum', options: dirOpt, format: 'direction' },
      { key: 'cheque_number', header: 'شماره چک', kind: 'text', link: chequeLink }, { key: 'party_name', header: 'طرف حساب', kind: 'text' },
      { key: 'counterparty', header: 'صادرکننده / گیرنده', filterable: false, sortable: false }, { key: 'bank_name', header: 'بانک', kind: 'text' },
      { key: 'amount', header: 'مبلغ', kind: 'number', money: true }, { key: 'due_date', header: 'سررسید', kind: 'date', date: true },
      { key: 'days', header: 'روز تا سررسید', filterable: false, sortable: false }, { key: 'status', header: 'وضعیت', kind: 'enum', options: allStatus, format: 'status' }] },
  { key: 'cheques-bounced', title: 'گزارش چک‌های برگشتی', description: 'چک‌های برگشت‌خورده با تاریخ و علت برگشت', defaultSort: 'bounce_date', filters: ['direction', 'party'],
    totals: [{ key: 'amount', label: 'جمع مبلغ' }],
    cols: [
      { key: 'direction', header: 'نوع', kind: 'enum', options: dirOpt, format: 'direction' },
      { key: 'cheque_number', header: 'شماره', filterable: false, sortable: false, link: chequeLink }, { key: 'party_name', header: 'طرف حساب', kind: 'text' },
      { key: 'bank_name', header: 'بانک', kind: 'text' }, { key: 'amount', header: 'مبلغ', kind: 'number', money: true },
      { key: 'due_date', header: 'سررسید', kind: 'date', date: true }, { key: 'bounce_date', header: 'تاریخ برگشت', kind: 'date', date: true },
      { key: 'reason', header: 'علت برگشت', filterable: false, sortable: false }, { key: 'status', header: 'وضعیت فعلی', format: 'status', filterable: false, sortable: false },
      { key: 'description', header: 'توضیحات', filterable: false, sortable: false }] },
  { key: 'cheques-status', title: 'گزارش وضعیت چک‌ها', description: 'وضعیت جاری همه‌ی چک‌ها (همان ماشین حالت چک)', defaultSort: 'due_date', filters: ['direction', 'party'],
    totals: [{ key: 'amount', label: 'جمع مبلغ' }],
    cols: [
      { key: 'direction', header: 'نوع', kind: 'enum', options: dirOpt, format: 'direction' },
      { key: 'cheque_number', header: 'شماره چک', kind: 'text', link: chequeLink }, { key: 'party_name', header: 'طرف حساب', kind: 'text' },
      { key: 'counterparty', header: 'صادرکننده / گیرنده', filterable: false, sortable: false }, { key: 'bank_name', header: 'بانک', kind: 'text' },
      { key: 'amount', header: 'مبلغ', kind: 'number', money: true }, { key: 'due_date', header: 'سررسید', kind: 'date', date: true },
      { key: 'status', header: 'وضعیت', kind: 'enum', options: allStatus, format: 'status' }, { key: 'location', header: 'محل فعلی', filterable: false, sortable: false }] },
];

/** فهرست منوی گزارش‌ها (جدولی + دفتر + تطبیق) */
export const REPORT_MENU: { key: string; title: string; description: string; href?: string }[] = [
  ...REPORTS.map((r) => ({ key: r.key, title: r.title, description: r.description })),
  { key: 'cash-account-turnover', title: 'گردش حساب‌های نقدی', description: 'مانده‌ی اول دوره، گردش و مانده‌ی جاری از دفتر حسابداری' },
  { key: 'party-turnover', title: 'گزارش گردش حساب شخص', description: 'گردش تفصیلی شخص در دفتر حسابداری — همه‌ی ماژول‌ها و اسناد دستی' },
  { key: 'liquidity', title: 'گزارش وضعیت نقدینگی', description: 'مانده‌ی بانک‌ها، صندوق‌ها و تنخواه‌ها در تاریخ دلخواه' },
  { key: 'reconciliation', title: 'گزارش تطبیق بانکی و مغایرت‌ها', description: 'از صفحه‌ی هر تطبیق (خلاصه، تطبیق‌شده‌ها، مغایرت‌ها)', href: 'reconciliation' },
];
