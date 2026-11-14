import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomerAccount } from "./CustomerAccount";

const json = (data: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } }));

afterEach(() => vi.unstubAllGlobals());

describe("CustomerAccount", () => {
  it("keeps customer traffic on the existing storefront API proxy", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/orders")) return json({ success: false, error: { message: "وارد نشده‌اید" } }, 401);
      if (url.includes("/otp")) return json({ success: true, data: { sent: true, expires_in: 600 } });
      return json({ success: false, error: { message: "unexpected" } }, 500);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<CustomerAccount subdomain="demo-shop" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/orders?sub=demo-shop"), expect.anything()));
    fireEvent.change(screen.getByLabelText("شماره موبایل"), { target: { value: "09123456789" } });
    fireEvent.click(screen.getByRole("button", { name: "دریافت کد ورود" }));
    await screen.findByText("کد تأیید ارسال شد.");
    expect(fetchMock).toHaveBeenCalledWith("/api/storefront/customer/otp?sub=demo-shop", expect.objectContaining({ method: "POST" }));
  });

  it("shows existing orders and eligible return action without rebuilding order logic", async () => {
    const order = { id: "order-1", order_number: 12, status: "delivered", customer_name: "مشتری", mobile: "09123456789", city: "تهران", address: "نشانی", shipping_name: "پست", shipping_cost: "0", subtotal: "1000", total: "1000", payment_method: "cod", paid_at: null, created_at: "2026-01-01T00:00:00Z", expires_at: null, lines: [{ variant_id: "v1", item_name: "کالا", quantity: "1", unit_price: "1000", line_total: "1000" }] };
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/orders")) return json({ success: true, data: [order] });
      if (url.includes("/profile")) return json({ success: true, data: { mobile: order.mobile, customer_name: order.customer_name, email: "", addresses: [] } });
      if (url.includes("/returns")) return json({ success: true, data: [] });
      return json({ success: false }, 500);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<CustomerAccount subdomain="demo-shop" />);
    expect(await screen.findByText("سفارش #۱۲")).toBeTruthy();
    fireEvent.click(screen.getByText("سفارش #۱۲"));
    expect(await screen.findByPlaceholderText(/دلیل درخواست مرجوعی/)).toBeTruthy();
  });
});
