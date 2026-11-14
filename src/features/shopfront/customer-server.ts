import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://rekar.runflare.run/api/v1").replace(/\/$/, "");

function normalizedSubdomain(value: string | null) {
  const subdomain = (value ?? "").trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{0,62}$/.test(subdomain) ? subdomain : "";
}

export function customerSessionCookie(subdomain: string) {
  return `rekar_shop_session_${subdomain}`;
}

export function customerSubdomain(request: Request) {
  return normalizedSubdomain(new URL(request.url).searchParams.get("sub"));
}

export async function customerUpstream(
  request: Request,
  path: string,
  options: { method?: string; body?: string; session?: boolean } = {},
) {
  const subdomain = customerSubdomain(request);
  if (!subdomain) return NextResponse.json({ success: false, error: { message: "فروشگاه نامعتبر است" } }, { status: 400 });
  const token = options.session ? (await cookies()).get(customerSessionCookie(subdomain))?.value : "";
  if (options.session && !token) return NextResponse.json({ success: false, error: { message: "وارد حساب مشتری نشده‌اید" } }, { status: 401 });
  try {
    const upstream = await fetch(`${API}/public/shop/${encodeURIComponent(subdomain)}${path}`, {
      method: options.method ?? request.method,
      headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(token ? { "X-Rekar-Customer-Session": token } : {}) },
      body: options.body,
      cache: "no-store",
    });
    return new NextResponse(await upstream.text(), { status: upstream.status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
  } catch {
    return NextResponse.json({ success: false, error: { message: "ارتباط با سرویس فروشگاه برقرار نشد" } }, { status: 502, headers: { "Cache-Control": "private, no-store" } });
  }
}

export async function safeRequestBody(request: Request, maxBytes = 8192) {
  const body = await request.text();
  return new TextEncoder().encode(body).byteLength <= maxBytes ? body : null;
}
