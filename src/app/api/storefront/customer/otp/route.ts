import { customerSubdomain, customerUpstream, safeRequestBody } from "@/features/shopfront/customer-server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!customerSubdomain(request)) return NextResponse.json({ success: false, error: { message: "فروشگاه نامعتبر است" } }, { status: 400 });
  const body = await safeRequestBody(request, 4096);
  if (body === null) return NextResponse.json({ success: false, error: { message: "درخواست بیش از حد بزرگ است" } }, { status: 413 });
  return customerUpstream(request, "/otp", { method: "POST", body });
}
