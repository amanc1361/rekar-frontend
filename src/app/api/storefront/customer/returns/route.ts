import { customerUpstream, safeRequestBody } from "@/features/shopfront/customer-server";
import { NextResponse } from "next/server";
export async function GET(request: Request) { return customerUpstream(request, "/account/return-requests", { session: true }); }
export async function POST(request: Request) {
  const body = await safeRequestBody(request);
  if (body === null) return NextResponse.json({ success: false, error: { message: "درخواست بیش از حد بزرگ است" } }, { status: 413 });
  return customerUpstream(request, "/account/return-requests", { method: "POST", body, session: true });
}
