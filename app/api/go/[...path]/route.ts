import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BACKEND_TIMEOUT_MS = Number(process.env.BACKEND_PROXY_TIMEOUT_MS || 20_000);

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "origin",
  "proxy-authenticate",
  "proxy-authorization",
  "referer",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function apiBase() {
  const base =
    process.env.INTERNAL_GO_API_URL?.trim() ||
    (process.env.NODE_ENV !== "production" ? "http://127.0.0.1:8080/api/go" : "");
  if (!base) {
    throw new Error("INTERNAL_GO_API_URL is not configured");
  }
  return base.replace(/\/+$/, "");
}

function backendPath(pathParts: string[]) {
  const path = pathParts.join("/");

  if (path === "admin/dollar-settings") {
    return "user/admin/dollar-settings";
  }

  return path;
}

function proxyHeaders(request: NextRequest) {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  headers.set("x-forwarded-host", request.headers.get("host") || "");
  headers.set("x-forwarded-proto", request.nextUrl.protocol.replace(":", ""));
  return headers;
}

function networkErrorDetails(error: unknown) {
  if (!(error instanceof Error)) {
    return { message: "Backend request failed" };
  }

  const cause = error.cause as
    | { code?: string; message?: string; hostname?: string; syscall?: string }
    | undefined;

  return {
    message: cause?.message || error.message,
    code: cause?.code,
    hostname: cause?.hostname,
    syscall: cause?.syscall,
  };
}

async function proxy(request: NextRequest, context: RouteContext) {
  let target: URL;

  try {
    const params = await context.params;
    const path = backendPath(params.path || [])
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    target = new URL(`${apiBase()}/${path}`);
    target.search = request.nextUrl.search;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid backend API configuration";
    console.error("[api/go] configuration error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  let response: Response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);
  const body = hasBody ? Buffer.from(await request.arrayBuffer()) : undefined;

  try {
    response = await fetch(target, {
      method,
      headers: proxyHeaders(request),
      body,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    const detail = networkErrorDetails(error);
    console.error("[api/go] backend request failed:", {
      target: target.toString(),
      timedOut,
      ...detail,
    });
    return NextResponse.json(
      {
        error: timedOut ? "Backend request timed out" : "Backend request failed",
        detail: detail.message,
        code: detail.code,
        hostname: detail.hostname,
      },
      { status: timedOut ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    console.error("[api/go] backend returned non-2xx:", {
      target: target.toString(),
      status: response.status,
      statusText: response.statusText,
    });
  }

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
