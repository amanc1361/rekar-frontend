// app/api/_debug/env/route.ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    INTERNAL_GO_API_URL: process.env.INTERNAL_GO_API_URL || null,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || null,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || null,
    NEXTAUTH_URL_INTERNAL: process.env.NEXTAUTH_URL_INTERNAL || null,
    NEXTAUTH_COOKIE_DOMAIN: process.env.NEXTAUTH_COOKIE_DOMAIN || null,
    has_NEXTAUTH_SECRET: Boolean(process.env.NEXTAUTH_SECRET),
    NODE_ENV: process.env.NODE_ENV || null,
  });
}
