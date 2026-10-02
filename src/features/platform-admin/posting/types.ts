// انواع API موتور ثبت سند حسابداری — بخش مدیر پلتفرم

export type PostingFieldType = 'amount' | 'detail';
export type PostingStatus = 'draft' | 'active' | 'inactive';
export type PostingSide = 'debit' | 'credit';
export type DetailSource = 'none' | 'fixed' | 'from_request';

export type PostingField = {
  id: string;
  key: string;
  field_type: PostingFieldType;
  title: string;
  description: string;
  is_active: boolean;
  /** در قرارداد یا قالبی استفاده شده؛ کلید و نوع تغییر نمی‌کنند */
  in_use: boolean;
};

export type PostingDocumentType = {
  id: string;
  code: string;
  title: string;
  description_template: string;
  status: PostingStatus;
  in_use: boolean;
  updated_at: string;
  /** گروه اسناد (انبار، فروشگاه، …)؛ خالی = بی‌گروه */
  group_code: string;
  group_title: string;
};

export type ContractField = {
  field_id: string;
  key: string;
  field_type: PostingFieldType;
  title: string;
  is_required: boolean;
  sequence: number;
};

export type TemplateLine = {
  id: string;
  sequence: number;
  title: string;
  amount_field_id: string;
  amount_key: string;
  posting_side: PostingSide;
  default_moen_code: string | null;
  default_moen_name: string;
  default_kol_code: string;
  default_kol_name: string;
  detail_source: DetailSource;
  default_tafsili_id: string | null;
  default_tafsili_code: string;
  default_tafsili_name: string;
  detail_field_id: string | null;
  detail_key: string;
  description_template: string;
  is_active: boolean;
  in_use: boolean;
};

export type TemplateLineInput = Omit<
  TemplateLine,
  'id' | 'amount_key' | 'default_moen_name' | 'default_kol_code' | 'default_kol_name' |
  'default_tafsili_code' | 'default_tafsili_name' | 'detail_key' | 'in_use'
>;

export type DocumentTypeDetail = {
  document_type: PostingDocumentType;
  contract: ContractField[];
  lines: TemplateLine[];
};

export type DefaultChart = {
  accounts: { Code: string; ParentCode: string | null; Level: number; Name: string }[];
  tafsilis: { ID: string; TypeID: number; MoenCode: string | null; Code: string; Name: string }[];
};

export type ValidationIssue = { line_id?: string; message: string };
