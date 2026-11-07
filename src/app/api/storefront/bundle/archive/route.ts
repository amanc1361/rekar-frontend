import { type NextRequest, NextResponse } from "next/server";
import { apiAuthedRaw } from "@/lib/auth/session";
import { ApiError } from "@/lib/api/errors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024;

function tenantID(req: NextRequest) {
  const value = req.nextUrl.searchParams.get("tenantId") ?? "";
  return UUID.test(value) ? value : "";
}

function errorResponse(error: unknown) {
  return NextResponse.json(
    {
      error:
        error instanceof ApiError
          ? error.message
          : "ارتباط با سرویس بسته فروشگاه ناموفق بود",
    },
    {
      status: error instanceof ApiError ? error.status : 502,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function GET(req: NextRequest) {
  const tenant = tenantID(req);
  if (!tenant)
    return NextResponse.json({ error: "شرکت نامعتبر است" }, { status: 400 });
  try {
    const upstream = await apiAuthedRaw("/shop/bundle/archive", tenant);
    if (!upstream.ok) {
      const body = await upstream.json().catch(() => null);
      return NextResponse.json(
        { error: body?.error?.message ?? "ساخت بسته کامل ناموفق بود" },
        { status: upstream.status },
      );
    }
    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition":
          upstream.headers.get("content-disposition") ??
          'attachment; filename="rekar-storefront.zip"',
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  const tenant = tenantID(req);
  const mode = req.nextUrl.searchParams.get("mode");
  if (!tenant || (mode !== "preview" && mode !== "import")) {
    return NextResponse.json({ error: "درخواست نامعتبر است" }, { status: 400 });
  }
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_ARCHIVE_BYTES)
    return NextResponse.json(
      { error: "حجم بسته حداکثر ۶۴ مگابایت است" },
      { status: 413 },
    );
  const body = await req.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_ARCHIVE_BYTES) {
    return NextResponse.json(
      { error: "حجم بسته حداکثر ۶۴ مگابایت است" },
      { status: 413 },
    );
  }
  try {
    const upstream = await apiAuthedRaw(
      `/shop/bundle/archive/${mode}`,
      tenant,
      {
        method: "POST",
        headers: { "Content-Type": "application/zip" },
        body,
      },
    );
    const responseBody = await upstream.text();
    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
