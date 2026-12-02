"use client";

import { FormEvent, useCallback, useEffect, useState,useMemo } from "react";
import type { CustomerProfile, CustomerReturnRequest, PublicOrder } from "./api";
import { fa } from "./format";

import {ShipmentTracking,ReturnLinePicker,type ReturnLine} from "./GrowthUI";
import {createGrowthAPI} from "./growth-client";
const statusLabel: Record<string, string> = { pending_payment: "در انتظار پرداخت", paid: "پرداخت‌شده", processing: "در حال آماده‌سازی", shipped: "ارسال‌شده", delivered: "تحویل‌شده", cancelled: "لغوشده", expired: "منقضی", returned: "مرجوع‌شده", refunded: "بازپرداخت‌شده" };
const returnLabel = { pending: "در انتظار بررسی", processing: "در حال اجرای مرجوعی", approved: "تأییدشده", rejected: "ردشده" } as const;
type Envelope<T> = { success: boolean; data?: T; error?: { message?: string } };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const body = await response.json().catch(() => null) as Envelope<T> | null;
  if (!response.ok || !body?.success || body.data === undefined) throw new Error(body?.error?.message || "ارتباط با فروشگاه ممکن نشد");
  return body.data;
}

export function CustomerAccount({ subdomain }: { subdomain: string }) {
  const api=useMemo(()=>createGrowthAPI(subdomain),[subdomain]);
 const [returnLines,setReturnLines]=useState<Record<string,ReturnLine[]>>({});
  const query = `?sub=${encodeURIComponent(subdomain)}`;
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [orders, setOrders] = useState<PublicOrder[] | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [returns, setReturns] = useState<CustomerReturnRequest[]>([]);
  const [reason, setReason] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      const [nextOrders, nextProfile, nextReturns] = await Promise.all([
        request<PublicOrder[]>(`/api/storefront/customer/orders${query}`),
        request<CustomerProfile>(`/api/storefront/customer/profile${query}`),
        request<CustomerReturnRequest[]>(`/api/storefront/customer/returns${query}`),
      ]);
      setOrders(nextOrders); setProfile(nextProfile); setReturns(nextReturns); return true;
    } catch { setOrders(null); setProfile(null); return false; }
  }, [query]);

  useEffect(() => { void load(); }, [load]);
  const send = async () => {
    setBusy("otp"); setMessage("");
    try { await request(`/api/storefront/customer/otp${query}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobile }) }); setSent(true); setMessage("کد تأیید ارسال شد."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "ارسال کد ممکن نشد"); }
    finally { setBusy(""); }
  };
  const login = async (event: FormEvent) => {
    event.preventDefault(); setBusy("login"); setMessage("");
    try { await request(`/api/storefront/customer/session${query}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobile, code }) }); await load();window.dispatchEvent(new CustomEvent("rekar-customer-session",{detail:true})); }
    catch (error) { setMessage(error instanceof Error ? error.message : "ورود ممکن نشد"); }
    finally { setBusy(""); }
  };
  const logout = async () => {
    setBusy("logout");
    try { await fetch(`/api/storefront/customer/session${query}`, { method: "DELETE" }); }
    finally { setOrders(null); setProfile(null); setReturns([]); setBusy("");window.dispatchEvent(new CustomEvent("rekar-customer-session",{detail:false})); }
  };
  const submitReturn = async (orderID: string) => {
    setBusy(orderID); setMessage("");
    try { await request(`/api/storefront/customer/returns${query}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: orderID, reason: reason[orderID] || "",lines:returnLines[orderID] || [] }) }); setReason((current) => ({ ...current, [orderID]: "" })); await load(); setMessage("درخواست مرجوعی ثبت شد."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "ثبت درخواست ممکن نشد"); }
    finally { setBusy(""); }
  };

  if (!orders) return <form onSubmit={login} className="mx-auto grid max-w-lg gap-4 rounded-3xl border border-current/10 bg-current/[.03] p-5 sm:p-7"><label className="grid gap-2 text-sm font-medium">شماره موبایل<input required inputMode="tel" dir="ltr" value={mobile} onChange={(event) => setMobile(event.target.value)} placeholder="09123456789" className="rounded-xl border border-current/15 bg-transparent px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--shop-accent)]" /></label><button type="button" disabled={Boolean(busy) || mobile.length < 11} onClick={send} className="rounded-xl border border-current/15 px-4 py-3 text-sm font-bold disabled:opacity-50">{sent ? "ارسال دوباره کد" : "دریافت کد ورود"}</button>{sent && <><label className="grid gap-2 text-sm font-medium">کد تأیید<input required inputMode="numeric" dir="ltr" value={code} onChange={(event) => setCode(event.target.value)} className="rounded-xl border border-current/15 bg-transparent px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--shop-accent)]" /></label><button disabled={Boolean(busy)} className="rounded-xl bg-[var(--shop-accent)] px-4 py-3 font-bold text-white disabled:opacity-50">ورود به حساب</button></>}{message && <p className="rounded-xl bg-current/5 p-3 text-sm">{message}</p>}</form>;

  return <div className="space-y-6"><header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-current/10 p-4"><div><strong>{profile?.customer_name || "مشتری فروشگاه"}</strong><p dir="ltr" className="mt-1 text-sm opacity-60">{profile?.mobile}</p></div><button type="button" onClick={logout} disabled={Boolean(busy)} className="rounded-xl border border-current/15 px-4 py-2 text-sm font-bold">خروج</button></header>{orders.length === 0 ? <p className="rounded-2xl border border-dashed border-current/20 p-10 text-center opacity-60">هنوز سفارشی ثبت نکرده‌اید.</p> : <div className="space-y-3">{orders.map((order) => { const existing = returns.find((item) => item.order_id === order.id); const eligible = !returns.some(item=>item.order_id===order.id && (item.status==="pending" || item.status==="processing" || item.status==="approved" && !item.lines?.length)) && (order.status === "shipped" || order.status === "delivered"); return <details key={order.id} className="rounded-2xl border border-current/10 p-4"><summary className="grid cursor-pointer gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-center"><strong>سفارش #{order.order_number.toLocaleString("fa-IR")}</strong><span className="text-sm opacity-65">{statusLabel[order.status] || order.status}</span><b>{fa(order.total)} ریال</b></summary><div className="mt-4 border-t border-current/10 pt-4"><ShipmentTracking order={order}/><p className="mb-3 text-sm opacity-60">{new Date(order.created_at).toLocaleDateString("fa-IR")} · {order.city}</p>{order.lines.map((line, index) => <div className="flex justify-between gap-3 border-t border-current/10 py-2 text-sm" key={`${line.variant_id}-${index}`}><span>{line.item_name} × {Number(line.quantity).toLocaleString("fa-IR")}</span><strong>{fa(line.line_total)} ریال</strong></div>)}{existing && <div className="mt-4 rounded-xl bg-current/5 p-3 text-sm"><strong>مرجوعی: {returnLabel[existing.status]}</strong><p className="mt-1 opacity-70">{existing.reason}</p>{existing.admin_note && <p className="mt-1">پاسخ فروشگاه: {existing.admin_note}</p>}</div>}{eligible && <div className="mt-4 grid gap-2"><ReturnLinePicker api={api} orderId={order.id} onChange={lines=>setReturnLines(current=>({...current,[order.id]:lines}))}/><textarea value={reason[order.id] || ""} onChange={(event) => setReason((current) => ({ ...current, [order.id]: event.target.value }))} placeholder="دلیل درخواست مرجوعی را بنویسید (حداقل ۱۰ نویسه)" className="min-h-24 rounded-xl border border-current/15 bg-transparent p-3 text-sm" /><button type="button" disabled={busy === order.id || !returnLines[order.id]?.length || (reason[order.id]?.trim().length || 0) < 10} onClick={() => submitReturn(order.id)} className="justify-self-start rounded-xl bg-[var(--shop-accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">ثبت درخواست مرجوعی</button></div>}</div></details>; })}</div>}{message && <p className="rounded-xl bg-current/5 p-3 text-sm">{message}</p>}</div>;
}
