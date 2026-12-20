import { apiFetch } from '@/lib/api';
export type OrderOutput = { id: string; variant_id: string; product_id?: string; name?: string; code?: string; unit?: string; role: 'main' | 'joint' | 'byproduct'; planned_quantity: string; weight: string; sales_value?: string; finishing_cost?: string; direct_amount?: string; credit_per_unit?: string; received_quantity?: string; allocated_cost?: string };
export type OutputPlan = { method: 'quantity' | 'sales_value' | 'nrv' | 'weighted' | 'direct'; rows: OrderOutput[] };
export const outputPlanApi = (accessToken: string, tenantId: string, order: string) => apiFetch<OutputPlan>(`/manufacturing/orders/${order}/output-plan`, { accessToken, tenantId });
export const saveOutputPlanApi = (accessToken: string, tenantId: string, order: string, body: OutputPlan) => apiFetch<{ saved: boolean }>(`/manufacturing/orders/${order}/output-plan`, { accessToken, tenantId, method: 'PUT', body });
