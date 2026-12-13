/** سامانه مالیاتی ← سامانه مودیان مالیاتی — مطابق API backend */

export type SubmissionStatus = 'ready' | 'sending' | 'submitted' | 'accepted' | 'rejected' | 'send_error' | 'withdrawn';

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  ready: 'آماده‌ی ارسال', sending: 'در حال ارسال', submitted: 'ارسال‌شده', accepted: 'پذیرفته‌شده',
  rejected: 'رد شده', send_error: 'خطای ارسال', withdrawn: 'خارج از صف',
};
export const SOURCE_LABEL: Record<string, string> = { SALE_VOIDED: 'فروش ابطال‌شده', SALE_VOID_HISTORY: 'سابقه ابطال', SALE_VOID: 'ابطال', SALE_INVOICE: 'فروش', SALE_RETURN: 'برگشت از فروش' };

export type DocLine = { line_type: string; item_id: string; code: string; name: string; unit: string; quantity: string; unit_price: string; net: string; vat_rate: string; vat_amount: string };

export type Submission = {
  id: string; api_version: 'v1' | 'v2'; source_type: string; source_id: string; source_number: string; source_date: string; party_name: string;
  total_amount: string; tax_amount: string; status: SubmissionStatus;
  official_reference: string; official_uid: string; official_tax_id: string; official_status: string; submitted_at: string | null; last_inquiry_at: string | null;
  last_response_code: string; last_response_message: string; retry_count: number;
  invoice_type: number; invoice_pattern: number; invoice_subject: number;
  invoice_adapter: string; invoice_schema_version: number;
  send_rule: 'ordinary' | 'article9'; registered_at: string | null; article9_confirmed_by: string | null; article9_confirmed_at: string | null;
  official_errors: { code: string; message: string; type: string }[]; official_warnings: { code: string; message: string; type: string }[];
  workbench_data: { invoice_status?: string; article6_status?: string; error?: string; checked_at?: string };
  document?: { settlement_type: string; party: { code: string; name: string; legal_kind: string; national_id: string; economic_code: string; postal_code: string }; lines: DocLine[] };
  attempts?: { kind: string; attempted_at: string; result: string; response_code: string; response_message: string; tracking_reference: string }[];
};

export type BatchResult = { id: string; number: string; outcome: 'sent' | 'pending' | 'invalid' | 'failed' | 'skipped' | 'inquired'; status: string; messages: string[] | null };

export type MoadianSettings = {
  api_version: 'v1' | 'v2'; vat_called: boolean; memory_id: string; economic_code: string; key_configured: boolean; key_fingerprint: string;
  certificate_configured: boolean; is_active: boolean; official_connection: string;
  updated_by: string | null; updated_at: string | null;
  csr_defaults: { organization: string; national_id: string };
  key_material_available?: boolean;
  key_material_profile?: KeyMaterialInput;
};

export type KeyMaterialInput = {
  common_name: string; organization: string; organizational_unit: string; province: string; locality: string;
  national_id: string; email: string; save_private_key: boolean;
};

export type GeneratedKeyMaterial = {
  private_key_pem: string; public_key_pem: string; csr_pem: string; fingerprint: string;
  private_key_saved: boolean; settings?: MoadianSettings;
};

export type TestResult = { configuration_ok: boolean; official_ok: boolean; problems: string[] | null; official: string; tested_at: string };

export type SettingsAuditEntry = { id: string; user_id: string; action: string; changed_fields: string[]; key_fingerprint: string; created_at: string };

export type MoadianReport = { total: number; needs_action: number; pending_over_24_hours: number; amount: string; tax_amount: string;
  by_status: { status: SubmissionStatus; count: number; amount: string; tax_amount: string }[]; last_successful_inquiry: string | null };
export type WorkbenchStatus = { tax_id: string; invoice_status: string; article6_status: string; error: string };
export type TaxpayerResult = { name: string; status: string; national_id: string };
export type OfficialInquiry = { reference_number: string; uid: string; status: string; fiscal_id: string;
  errors: { code: string; message: string; type: string }[] | null; warnings: { code: string; message: string; type: string }[] | null };
export type MoadianPayment = { id: string; submission_id: string; tax_id: string; amount: string; payment_date: string; method: string;
  terminal_number: string; reference_number: string; request_status: string; response_code: string; response_message: string; created_at: string };
export type InvoiceCatalog = {
  types: { type: number; title: string; description: string; available: boolean }[];
  patterns: { pattern: number; key: string; title: string; owning_module: string; allowed_types: number[]; allowed_subjects: number[];
    adapter_available: boolean; available_types: number[]; available_subjects: number[] }[];
  subjects: { value: number; title: string }[];
};

export type OfficialCatalogItem = {
  code: string; description: string; vat_rate: string; taxable: boolean; taxable_label: string;
  run_date: number; expiration_date: number | null; identifier_type: string; pricing_description: string;
};
export type OfficialCatalogSearchResult = {
  items: OfficialCatalogItem[]; has_more: boolean; next_offset: number;
};
export type OfficialTaxUnit = { code: string; name: string; document_version: string; document_date: number; active: boolean };
export type CatalogImport = { id: string; source_file: string; source_sha256: string; source_timestamp: string | null; status: string; row_count: number; created_at: string; completed_at: string | null };
export type CatalogStatus = { current_rows: number; codes: number; last_import: CatalogImport | null };
