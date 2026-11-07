import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const mocks = vi.hoisted(() => ({ raw: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ apiAuthedRaw: mocks.raw }));

const tenant = "0859d30d-55ef-4df2-9b73-776c7a471089";

beforeEach(() => vi.clearAllMocks());

it("streams the authenticated complete archive with private headers", async () => {
  mocks.raw.mockResolvedValue(
    new Response("zip-content", {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="store.zip"',
      },
    }),
  );
  const response = await GET(
    new NextRequest(
      `https://rekar.ir/api/storefront/bundle/archive?tenantId=${tenant}`,
    ),
  );
  expect(mocks.raw).toHaveBeenCalledWith("/shop/bundle/archive", tenant);
  expect(await response.text()).toBe("zip-content");
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
});

it("forwards ZIP preview bytes without exposing the access token", async () => {
  mocks.raw.mockResolvedValue(
    new Response(JSON.stringify({ data: { safe_to_import: true } }), {
      headers: { "Content-Type": "application/json" },
    }),
  );
  const response = await POST(
    new NextRequest(
      `https://rekar.ir/api/storefront/bundle/archive?tenantId=${tenant}&mode=preview`,
      {
        method: "POST",
        headers: { "Content-Type": "application/zip" },
        body: new Uint8Array([1, 2, 3]),
      },
    ),
  );
  expect(response.status).toBe(200);
  expect(mocks.raw).toHaveBeenCalledWith(
    "/shop/bundle/archive/preview",
    tenant,
    expect.objectContaining({ method: "POST" }),
  );
});

it("rejects invalid tenants and modes before proxying", async () => {
  expect(
    (
      await GET(
        new NextRequest(
          "https://rekar.ir/api/storefront/bundle/archive?tenantId=bad",
        ),
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await POST(
        new NextRequest(
          `https://rekar.ir/api/storefront/bundle/archive?tenantId=${tenant}&mode=delete`,
          { method: "POST", body: "x" },
        ),
      )
    ).status,
  ).toBe(400);
  expect(mocks.raw).not.toHaveBeenCalled();
});
