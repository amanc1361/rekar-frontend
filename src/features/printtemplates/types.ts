// قالب چاپ بلوکی — محتوای JSON قالب (نسخه‌دار). صفحه‌بندی، انتقال جمع‌ها و جای بلوک‌ها همیشه با موتور چاپ است؛
// قالب فقط «چه چیزی، با چه برچسب و ظاهری» را تعیین می‌کند.

export type DocType = 'sale' | 'purchase' | 'proforma' | 'sale_return' | 'purchase_return';
export type Paper = 'a4' | 'a5' | 'receipt';

export type BottomBlockId = 'words' | 'meta' | 'description' | 'balance' | 'bank' | 'terms' | 'thanks';
export type BottomBlock = { id: BottomBlockId; visible: boolean; text?: string };

export type TemplateColumn = { key: string; label: string; visible: boolean; width: number };

export type TemplateConfig = {
  version: 1;
  theme: { accent: string; headBg: string; fontScale: number; grid: 'full' | 'rows'; zebra: boolean; variant?: 'standard' | 'tax-official' };
  header: { showLogo: boolean; showCompanyName: boolean; title: string };
  parties: {
    visible: boolean; showBuyer: boolean; showSeller: boolean; layout: 'side' | 'stack';
    fields: { code: boolean; nationalId: boolean; economicCode: boolean; phone: boolean; postalCode: boolean; address: boolean };
  };
  topText: { visible: boolean; text: string };
  items: { columns: TemplateColumn[]; carry: boolean; fillRows: boolean; totalRow: boolean };
  bottom: BottomBlock[];
  totals: { visible: boolean; hidden: string[] };
  signatures: { visible: boolean; labels: string[]; stamp: string; signature: string };
  footerNote: string;
  /** فیلدهای اختصاصی سند (مثل شماره بارنامه): بالا زیر طرفین، پایین فاکتور یا پنهان */
  custom: { position: 'top' | 'bottom' | 'hidden' };
  receipt: { showLogo: boolean; headerText: string; footerText: string; showDiscount: boolean; showParty: boolean; showWords: boolean };
};

export type PrintTemplate = {
  id: string; doc_type: DocType; paper: Paper; name: string; config: TemplateConfig; is_default: boolean; updated_at: string;
};

export const DOC_TYPES: { key: DocType; label: string }[] = [
  { key: 'sale', label: 'فاکتور فروش' },
  { key: 'proforma', label: 'پیش‌فاکتور' },
  { key: 'purchase', label: 'فاکتور خرید' },
  { key: 'sale_return', label: 'برگشت از فروش' },
  { key: 'purchase_return', label: 'برگشت از خرید' },
];
export const PAPERS: { key: Paper; label: string }[] = [
  { key: 'a4', label: 'A4' }, { key: 'a5', label: 'A5' }, { key: 'receipt', label: 'فیش ۸ سانتی' },
];

export const BOTTOM_LABELS: Record<BottomBlockId, string> = {
  words: 'مبلغ به حروف',
  meta: 'شرایط پرداخت و اطلاعات تکمیلی',
  description: 'توضیحات فاکتور',
  balance: 'مانده‌ی حساب مشتری',
  bank: 'اطلاعات حساب بانکی',
  terms: 'شرایط و مقررات فروش',
  thanks: 'متن پایانی (تشکر)',
};
/** بلوک‌هایی که متن آن‌ها را کاربر می‌نویسد */
export const TEXT_BLOCKS: BottomBlockId[] = ['bank', 'terms', 'thanks'];

export type VariantAttributeChoice = { id: string; name: string; sample_values: string[] };
export type VariantAttributeValue = { attribute_id: string; attribute_name: string; value_id: string; value: string };
