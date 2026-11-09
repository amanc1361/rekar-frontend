/** سامانه مالیاتی ← سامانه مودیان مالیاتی — مطابق API backend */

export type SubmissionStatus = 'ready' | 'sending' | 'submitted' | 'accepted' | 'rejected' | 'send_error' | 'withdrawn';

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  ready: 'آماده‌ی ارسال', sending: 'در حال ارسال', submitted: 'ارسال‌شده', accepted: 'پذیرفته‌شده',
  rejected: 'رد شده', send_error: 'خطای ارسال', withdrawn: 'خارج از صف',
};
export const SOURCE_LABEL: Record<string, string> = { SALE_INVOICE: 'فروش', SALE_RETURN: 'برگشت از فروش' };

export type DocLine = { line_type: string; item_id: string; code: string; name: string; unit: string; quantity: string; unit_price: string; net: string; vat_rate: string; vat_amount: string };

export type Submission = {
  id: string; source_type: string; source_id: string; source_number: string; source_date: string; party_name: string;
  total_amount: string; tax_amount: string; status: SubmissionStatus;
  official_reference: string; official_tax_id: string; official_status: string; submitted_at: string | null; last_inquiry_at: string | null;
  last_response_code: string; last_response_message: string; retry_count: number;
  document?: { party: { code: string; name: string; legal_kind: string; national_id: string; economic_code: string; postal_code: string }; lines: DocLine[] };
  attempts?: { kind: string; attempted_at: string; result: string; response_code: string; response_message: string; tracking_reference: string }[];
};

export type BatchResult = { id: string; number: string; outcome: 'sent' | 'invalid' | 'failed' | 'skipped' | 'inquired'; status: string; messages: string[] | null };

export type MoadianSettings = {
  memory_id: string; economic_code: string; key_configured: boolean; key_fingerprint: string;
  certificate_configured: boolean; is_active: boolean; official_connection: string;
  updated_by: string | null; updated_at: string | null;
};

export type TestResult = { configuration_ok: boolean; official_ok: boolean; problems: string[] | null; official: string; tested_at: string };

export type SettingsAuditEntry = { id: string; user_id: string; action: string; changed_fields: string[]; key_fingerprint: string; created_at: string };
