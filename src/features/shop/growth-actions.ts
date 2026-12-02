"use server";
import { apiAuthed } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/api";
import type { GrowthRequest } from "@/features/shopfront/GrowthUI";
export async function growthAdminAction(tenantId: string, resource: string, options: GrowthRequest = {}) {
  const method = options.method || "GET";
  const simple: Record<string, string[]> = { settings: ["GET", "PUT"], coupons: ["GET", "POST"], feedback: ["GET"], stats: ["GET"], messages: ["GET"] };
  const permitted = simple[resource]?.includes(method) || /^feedback\/[0-9a-f-]{36}$/.test(resource) && method === "PUT" || /^messages\/[0-9a-f-]{36}\/retry$/.test(resource) && method === "POST";
  if (!permitted) return { status: "error" as const, message: "درخواست معتبر نیست" };
  try { const data = await apiAuthed(`/shop/growth/${resource}`, { tenantId,method, body: options.body, query: options.query }); return { status: "success" as const, data }; } catch (error) { return { status: "error" as const, message: getErrorMessage(error) }; }
}
export async function shipmentAction(tenantId: string, orderId: string, input: { carrier: string; tracking_code: string }) {
  try { const data = await apiAuthed(`/shop/orders/${encodeURIComponent(orderId)}/shipment`, { tenantId,method: "PUT", body: input }); return { status: "success" as const, data }; } catch (error) { return { status: "error" as const, message: getErrorMessage(error) }; }
}
export async function requestRefundAction(tenantId: string, id: string, reference: string) {
  try { const data = await apiAuthed(`/shop/return-requests/${encodeURIComponent(id)}/refund`, { tenantId,method: "POST", body: { reference } }); return { status: "success" as const, data }; } catch (error) { return { status: "error" as const, message: getErrorMessage(error) }; }
}
