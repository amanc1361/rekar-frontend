// گزارش‌های حسابداری انبار — انواع پاسخ API (همه‌ی مقادیر از Backend؛ Frontend فقط نمایش می‌دهد)

export type Method = 'weighted-average' | 'fifo';
export type Kind = 'stock-card' | 'kardex';

export const REPORTS: { key: string; kind: Kind; method: Method; title: string; description: string }[] = [
  { key: 'wa-stock-card', kind: 'stock-card', method: 'weighted-average', title: 'کارت حسابداری موجودی کالا (میانگین موزون)',
    description: 'اول دوره، ورود، خروج و پایان دوره‌ی هر کالا با فی و مبلغ به روش میانگین موزون متحرک' },
  { key: 'wa-kardex', kind: 'kardex', method: 'weighted-average', title: 'گردش مقدار و کاردکس کالاها (میانگین موزون)',
    description: 'ریزگردش هر حرکت انبار با مانده‌ی مقداری و ریالی پس از هر حرکت' },
  { key: 'fifo-stock-card', kind: 'stock-card', method: 'fifo', title: 'کارت حسابداری موجودی کالا (FIFO)',
    description: 'ارزش‌گذاری اولین صادره از اولین وارده؛ لایه‌های بهای مانده با جزئیات' },
  { key: 'fifo-kardex', kind: 'kardex', method: 'fifo', title: 'گردش مقدار و کاردکس کالاها (FIFO)',
    description: 'ریزگردش با بهای خروج از لایه‌های FIFO؛ لایه‌های مصرف‌شده‌ی هر خروج' },
];

export type Option = { id: string; name: string };

export type Filters = {
  from: string; to: string; warehouse_id: string; variant_id: string; category_id: string; type_id: string;
  q: string; product_type: string; tracking_type: string;
};

export type CardRow = {
  variant_id: string; code: string; name: string; variant_label: string; unit: string;
  opening_qty: string; opening_unit_cost: string; opening_amount: string;
  in_qty: string; in_unit_cost: string; in_amount: string;
  out_qty: string; out_unit_cost: string; out_amount: string;
  ending_qty: string; ending_unit_cost: string; ending_amount: string;
};
export type CardTotals = { count: number; opening_amount: string; in_amount: string; out_amount: string; ending_amount: string };

export type KardexRow = {
  movement_id: string; date: string; transaction_id: string; transaction_number: number; operation: string; operation_code: string;
  warehouse_id: string; warehouse_name: string; batch_number?: string; variant_id: string; code: string; name: string; variant_label: string; unit: string;
  in_qty: string; in_unit_cost: string; in_amount: string; out_qty: string; out_unit_cost: string; out_amount: string;
  balance_qty: string; balance_unit_cost: string; balance_amount: string; fifo_layers: number;
};
export type KardexOpening = { variant_id: string; qty: string; amount: string; unit_cost: string };
export type KardexTotals = { rows: number; in_amount: string; out_amount: string; opening_amount: string; ending_amount: string };

export type Piece = {
  layer_date: string; source_transaction_id: string; source_number: number; source_type: string; warehouse_name: string;
  original_qty: string; consumed_qty: string; remaining_after: string; unit_cost: string; amount: string; deficit: boolean;
};
export type Layer = {
  warehouse_name: string; layer_date: string; source_transaction_id: string; source_number: number; source_type: string;
  original_qty: string; consumed_qty: string; remaining_qty: string; unit_cost: string; remaining_value: string;
};
