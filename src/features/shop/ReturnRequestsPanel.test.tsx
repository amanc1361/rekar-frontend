import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReturnRequestsPanel } from "./ReturnRequestsPanel";
import { returnRequestsAction } from "./actions";

vi.mock("./actions", () => ({ returnRequestsAction: vi.fn(), reviewReturnRequestAction: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("ReturnRequestsPanel", () => {
  it("loads status history and links each request to its existing order", async () => {
    vi.mocked(returnRequestsAction)
      .mockResolvedValueOnce({ status: "success", data: [] })
      .mockResolvedValueOnce({ status: "success", data: [{ id: "r1", order_id: "o1", order_number: 12, reason: "کالای دریافت‌شده آسیب دیده است", status: "approved", admin_note: "تأیید شد", reviewed_at: "2026-11-15T08:00:00Z", created_at: "2026-11-14T08:00:00Z" }] });
    render(<ReturnRequestsPanel tenantId="tenant-1" />);
    await waitFor(() => expect(returnRequestsAction).toHaveBeenCalledWith("tenant-1", "pending"));
    fireEvent.click(screen.getByRole("button", { name: "تأییدشده" }));
    expect(await screen.findByText("تأیید شد")).toBeTruthy();
    expect(returnRequestsAction).toHaveBeenLastCalledWith("tenant-1", "approved");
    expect(screen.getByRole("link", { name: "سفارش #۱۲" }).getAttribute("href")).toBe("/tenants/tenant-1/storefront/orders/o1");
    expect(screen.queryByRole("button", { name: "تأیید و اجرای مرجوعی" })).toBeNull();
  });
});
