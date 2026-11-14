import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { customerSessionCookie, customerSubdomain, customerUpstream, safeRequestBody } from "@/features/shopfront/customer-server";

export async function POST(request: Request) {
  const subdomain = customerSubdomain(request);
  if (!subdomain) return NextResponse.json({ success: false, error: { message: "فروشگاه نامعتبر است" } }, { status: 400 });
  const body = await safeRequestBody(request, 4096);
  if (body === null) return NextResponse.json({ success: false, error: { message: "درخواست بیش از حد بزرگ است" } }, { status: 413 });
  const upstream = await customerUpstream(request, "/account/session", { method: "POST", body });
  const payload = await upstream.clone().json().catch(() => null) as { data?: { session_token?: string; expires_at?: string } } | null;
  const token = payload?.data?.session_token;
  if (upstream.ok && token) {
    (await cookies()).set(customerSessionCookie(subdomain), token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: payload?.data?.expires_at ? new Date(payload.data.expires_at) : undefined });
    return NextResponse.json({ success: true, data: { authenticated: true } }, { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
  }
  return upstream;
}

export async function DELETE(request: Request) {
  const subdomain = customerSubdomain(request);
  if (!subdomain) return NextResponse.json({ success: false, error: { message: "فروشگاه نامعتبر است" } }, { status: 400 });
  const upstream = await customerUpstream(request, "/account/session", { method: "DELETE", session: true });
  (await cookies()).delete(customerSessionCookie(subdomain));
  return upstream;
}
