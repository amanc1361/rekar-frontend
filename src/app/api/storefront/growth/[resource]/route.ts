import { NextResponse } from "next/server";
import { customerUpstream, safeRequestBody } from "@/features/shopfront/customer-server";
const policy: Record<string, string[]> = { filters: ["GET"], feedback: ["GET", "POST"], stock: ["POST"], state: ["GET", "PUT"], quote: ["POST"], analytics: ["POST"], returnable: ["GET"] };
async function bridge(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!policy[resource]?.includes(request.method)) return NextResponse.json({ error: "مسیر معتبر نیست" }, { status: 404 });
  const query = new URLSearchParams(); const incoming = new URL(request.url).searchParams;
  for (const key of ["product_id", "order_id"]) { const value = incoming.get(key); if (value) query.set(key, value); }
  const body = request.method === "GET" ? undefined : await safeRequestBody(request, 64 * 1024);
  if (body === null) return NextResponse.json({ error: "درخواست بیش از حد بزرگ است" }, { status: 413 });
  return customerUpstream(request, `/growth/${resource}${query.size ? `?${query}` : ""}`, { body, session: ["stock", "state", "quote", "returnable"].includes(resource) || resource === "feedback" && request.method === "POST" });
}
export const GET = bridge; export const POST = bridge; export const PUT = bridge;
