/** طرف حساب (ماژول Store) — مطابق API backend */

export type PartyType = 'buyer_seller' | 'marketer' | 'employee';

/** وضعیت قبلی: بی‌حساب، بدهکار (طرف حساب به شرکت بدهکار است)، بستانکار (شرکت به او بدهکار است) */
export type OpeningStatus = 'none' | 'debtor' | 'creditor';
export const OPENING_LABEL: Record<OpeningStatus, string> = { none: 'بی‌حساب', debtor: 'بدهکار', creditor: 'بستانکار' };
export type LegalKind = 'individual' | 'legal';

export const PARTY_TYPE_LABEL: Record<PartyType, string> = {
  buyer_seller: 'خریدار / فروشنده',
  marketer: 'بازاریاب',
  employee: 'کارکن',
};
export const PARTY_TYPES = Object.keys(PARTY_TYPE_LABEL) as PartyType[];

export type Party = {
  id: string; code: string; name: string; party_type: PartyType; legal_kind: LegalKind;
  national_id: string; economic_code: string; mobile: string; phone: string; email: string;
  country_id: number | null; country_name: string; province_id: number | null; province_name: string;
  city_id: number | null; city_name: string; address: string; postal_code: string;
  send_activity_by_sms: boolean; send_activity_by_email: boolean;
  accounting_detail_id: string; accounting_detail_code: string;
  is_active: boolean; description: string; created_at: string;
  opening_status: OpeningStatus; opening_amount: string; opening_voucher_id: string | null;
};

/** code: پیشنهاد خودکار (بیشترین کد + ۱)، قابل ویرایش؛ خالی = خودکار در سرور */
export type PartyInput = Omit<Party, 'id' | 'country_name' | 'province_name' | 'city_name' | 'accounting_detail_id' | 'accounting_detail_code' | 'created_at' | 'opening_voucher_id'> & {
  /** دوره مالی فعال؛ سند مانده‌ی قبلی به تاریخ آغاز آن ثبت می‌شود */
  fiscal_year_id?: string;
};

export type GeoItem = { id: number; name: string };
