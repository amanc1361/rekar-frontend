'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';

/** یک ردیف لیست کالاها: کالا × انبار */
export type ProductStockRow = {
  tax_item_code: string;
  variant_id: string;
  product_id: string;
  code: string;
  name: string;
  unit: string;
  category: string;
  stock: string;
  sale_price: string;
  barcode: string;
  /** null = کالا در هیچ انباری موجودی ندارد (حالت «همه‌ی انبارها») */
  warehouse_id: string | null;
  warehouse: string;
  location: string;
  is_active: boolean;
};

export async function listProductStockAction(
  tenantId: string,
  params: ListParams,
): Promise<ListPage<ProductStockRow> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<ProductStockRow[]>(`/inventory/products/stock-list?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}

export async function getProductLocationAction(tenantId: string, warehouseId: string, productId: string): Promise<ActionResult<string>> {
  try {
    const d = await apiAuthed<{ location: string }>('/inventory/product-locations', {
      tenantId, query: { warehouse_id: warehouseId, variant_id: productId },
    });
    return { status: 'success', data: d.location };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** موقعیت خالی = حذف موقعیت */
export async function setProductLocationAction(
  tenantId: string, warehouseId: string, productId: string, location: string,
): Promise<ActionResult<null>> {
  try {
    await apiAuthed('/inventory/product-locations', {
      tenantId, method: 'PUT', body: { warehouse_id: warehouseId, variant_id: productId, location },
    });
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** واحدهای استفاده‌شده در کالاهای شرکت — پیشنهاد در فرم کالا */
export async function listProductUnitsAction(tenantId: string): Promise<string[]> {
  try {
    return await apiAuthed<string[]>('/inventory/products/units', { tenantId });
  } catch {
    return [];
  }
}
