import { apiFetch } from '@/lib/api';
export type DemandSource = { source_type: 'sales_order' | 'shop_order'; source_order_id: string; source_line_id: string; product_id: string; variant_id: string | null; number: string; customer: string; status: string; quantity: string; delivered_quantity: string | null };
export type DemandAllocation = { source_type: DemandSource['source_type']; source_line_id: string; quantity: string };
export type DemandView = DemandAllocation & { id: string; snapshot: DemandSource; current: DemandSource | null; changed: boolean; produced_quantity: string; remaining_quantity: string };
export type Demands = { rows: DemandView[]; stock_planned_quantity: string; stock_produced_quantity: string; allocation_policy: string };
export const demandsApi = (accessToken: string, tenantId: string, order: string) => apiFetch<Demands>(`/manufacturing/orders/${order}/demands`, { accessToken, tenantId });
export const demandOptionsApi = (accessToken: string, tenantId: string, order: string, source: string, page: number) => apiFetch<{ data: DemandSource[]; total: number }>(`/manufacturing/orders/${order}/demand-options`, { accessToken, tenantId, query: { source_type: source, page: String(page) } });
export const saveDemandsApi = (accessToken: string, tenantId: string, order: string, rows: DemandAllocation[]) => apiFetch<{ saved: boolean }>(`/manufacturing/orders/${order}/demands`, { accessToken, tenantId, method: 'PUT', body: { rows } });
