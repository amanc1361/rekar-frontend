/**
 * انواع کاتالوگ کالا — مطابق API کاتالوگ backend.
 *
 *   Product   هویت کالا
 *   Variant   واحد واقعی قابل خرید، فروش و نگهداری؛ کالای ساده یک گونه‌ی
 *             پیش‌فرض دارد، کالای متغیر چند گونه از ترکیب ویژگی‌ها
 *
 * واحدها همیشه «واحد از فهرست شرکت» (unit_id) هستند. مبالغ و مقادیر رشته‌ی
 * دهدهی؛ تاریخ‌ها YYYY-MM-DD.
 */

export type StructureType = 'simple' | 'variable';
export type TrackingType = 'none' | 'batch' | 'serial';
export type UnitGroup = 'count' | 'weight' | 'volume' | 'length' | 'area' | 'other';

export type CatalogUnit = { id: string; name: string; group: UnitGroup; is_active: boolean };

export type TaxProfile = { id: string; title: string; rate: string; is_default: boolean; is_active: boolean };

export type PriceList = {
  id: string; code: string; title: string; currency_code: string;
  base_price_list_id: string | null; price_multiplier: string | null; price_offset: string | null;
  is_default: boolean; is_active: boolean;
};

export type AttributeValue = { id: string; code: string; value: string; sort_order: number; is_active: boolean };
export type Attribute = { id: string; code: string; name: string; is_active: boolean; values: AttributeValue[] };

export type VariantValue = { attribute_id: string; value_id: string };

export type SpecificationDefinition = {
  id: string;
  label: string;
  kind: 'text' | 'number' | 'select' | 'boolean' | 'date';
  scope: 'product' | 'variant' | 'receipt';
  unit: string;
  required: boolean;
  options: string[];
};
export type SpecificationValues = Record<string, string>;

export type BarcodeInput = { barcode: string; unit_id: string | null; is_primary: boolean };
export type PriceInput = {
  price_list_id: string; unit_id: string | null; price: string;
  start_date: string | null; end_date: string | null; is_active: boolean;
};

export type VariantInput = {
  id?: string | null;
  sku: string | null;
  is_active: boolean;
  values: VariantValue[];
  barcodes: BarcodeInput[];
  prices: PriceInput[];
  specification_values?: SpecificationValues;
};

export type ProductUnitInput = { unit_id: string; conversion_factor: string; is_active: boolean };

export type ParametricPricing = { mode: 'per_unit' | 'per_area' | 'per_length'; unit_label: string };

/** یک ساختار برای تعریف و ویرایش کالا */
export type SaveProductRequest = {
  code: string;
  name: string;
  description: string;
  category_id: string | null;
  product_type: string;
  base_unit_id: string;
  structure_type: StructureType;
  tracking_type: TrackingType;
  reorder_point: string;
  tax_profile_id: string | null;
  is_active: boolean;
  units: ProductUnitInput[];
  parametric: ParametricPricing | null;
  // کالای ساده
  sku: string | null;
  barcodes: BarcodeInput[];
  prices: PriceInput[];
  // کالای متغیر
  attribute_ids: string[];
  variants: VariantInput[];
  specification_definitions: SpecificationDefinition[];
  specification_values: SpecificationValues;
};

export type ProductUnit = { id: string; unit_id: string; unit_name: string; conversion_factor: string; is_base: boolean; is_active: boolean };

export type VariantDetail = {
  id: string; sku: string | null; is_default: boolean; is_active: boolean; label: string; has_transactions: boolean;
  values: VariantValue[];
  barcodes: (BarcodeInput & { id: string; is_active: boolean })[];
  prices: (PriceInput & { id: string })[];
  specification_values: SpecificationValues;
};

export type ProductImage = {
  id: string; variant_id: string | null; thumb_url: string; card_url: string; large_url: string;
  alt_text: string; sort_order: number; is_primary: boolean;
};

export type ProductDetail = {
  id: string; code: string; name: string; description: string; category_id: string | null;
  product_type: string; base_unit_id: string; base_unit_name: string;
  structure_type: StructureType; tracking_type: TrackingType; reorder_point: string;
  tax_profile_id: string | null; is_active: boolean;
  /** گردش انبار دارد: واحد اصلی و ساختار قفل‌اند */
  has_transactions: boolean;
  units: ProductUnit[];
  attributes: Attribute[];
  variants: VariantDetail[];
  images: ProductImage[];
  parametric: ParametricPricing | null;
  specification_definitions?: SpecificationDefinition[];
  specification_values?: SpecificationValues;
  created_at: string; updated_at: string;
};

export type ProductListRow = {
  id: string; code: string; name: string; category: string; product_type: string;
  structure_type: StructureType; base_unit: string; tracking_type: TrackingType;
  reorder_point: string; variant_count: number; primary_image: string; is_active: boolean;
};

/** قلم قابل نگهداری برای انتخابگرها (اسناد، گزارش‌ها) */
export type VariantInfo = {
  variant_id: string; product_id: string; code: string; name: string; label: string;
  display_name: string; base_unit: string; product_type: string; tracking_type: TrackingType; is_active: boolean;
};
