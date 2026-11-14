import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrderTrack } from "./OrderTrack";
import { trackOrder } from "./api";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("./api", () => ({ trackOrder: vi.fn() }));

afterEach(() => { sessionStorage.clear(); vi.clearAllMocks(); });

describe("OrderTrack privacy", () => {
  it("tries the HttpOnly account session first and submits a fallback mobile outside the URL", async () => {
    vi.mocked(trackOrder).mockResolvedValue({ status: "error", message: "یافت نشد" });
    render(<OrderTrack sub="demo" number="42" />);

    await waitFor(() => expect(trackOrder).toHaveBeenCalledWith("demo", "42", ""));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByLabelText("موبایل ثبت‌شده در سفارش"), { target: { value: "09123456789" } });
    fireEvent.click(screen.getByRole("button", { name: "نمایش سفارش" }));
    await waitFor(() => expect(trackOrder).toHaveBeenLastCalledWith("demo", "42", "09123456789"));
    expect((await screen.findByRole("alert")).textContent).toContain("یافت نشد");
  });
});
