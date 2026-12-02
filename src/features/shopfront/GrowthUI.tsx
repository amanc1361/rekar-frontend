"use client";

// Presentation shared with the hosted storefront through scripts/sync-hosted-ui.mjs.
// Commercial rules and authorization remain in the Rekar API.
import { FormEvent, useEffect, useState,useRef } from "react";

export type GrowthRequest = { method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"; body?: unknown; query?: Record<string, string> };
export type GrowthAPI = <T>(resource: string, request?: GrowthRequest) => Promise<T>;
export type FilterOptions = { brands: string[]; attributes: { id: string; name: string; value: string }[] };
export type Feedback = { id: string; product_id: string; product_title: string; author: string; kind: string; rating: number | null; body: string; verified_buyer: boolean; status: string; reply: string; created_at: string };
export type ReturnLine = { variant_id: string; quantity: string };
export type ReturnableLine = { variant_id: string; item_name: string; remaining_returnable: string };
export type CloudState = { revision: number; reminder_consent: boolean; cart: { variant_id: string; product_id: string; title: string; image: string; price: string | null; available: string; quantity: string }[]; favorites: { id: string; code: string; title: string; short_desc: string; category: string; image: string; min_price: string | null; available: string; is_featured: boolean; variants: number }[] };
export type Quote = { subtotal: string; shipping_cost: string; discount_amount: string; total: string };
const messageOf = (error: unknown) => error instanceof Error ? error.message : "انجام درخواست ممکن نشد";
const number = (value: string | number) => Number(value).toLocaleString("fa-IR");

export function GrowthStyles() {
  return <style>{`.rg{color:inherit;line-height:1.9;min-width:0}.rg-box{border:1px solid var(--line,var(--border-secondary,#ddd));border-radius:16px;padding:1rem;margin-block:1rem}.rg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:.8rem}.rg label{display:grid;gap:.35rem;font-size:.9rem}.rg input,.rg select,.rg textarea{box-sizing:border-box;width:100%;max-width:100%;min-width:0;padding:.6rem;border:1px solid var(--line,var(--border-primary,#ccc));border-radius:8px;background:var(--surface,var(--bg-primary,#fff));color:inherit;font:inherit}.rg input[type=checkbox]{width:auto}.rg button{padding:.55rem .9rem;border:1px solid var(--line,var(--border-primary,#ccc));border-radius:8px;background:var(--accent,var(--shop-accent,#166534));color:var(--accent-ink,#fff);font:inherit;cursor:pointer}.rg button:disabled{opacity:.5;cursor:wait}.rg-row{display:flex;align-items:center;gap:.65rem;flex-wrap:wrap}.rg.rg-check,.rg .rg-check{display:flex;align-items:center;gap:.5rem}.rg-note{font-size:.85rem;opacity:.8}.rg-error{color:#b91c1c;white-space:pre-line}.rg-tabs{display:flex;flex-wrap:wrap;gap:.5rem}.rg-tabs button[aria-pressed=true]{outline:2px solid currentColor;outline-offset:2px}.rg h2,.rg h3{margin-block:.5rem}.rg ul{padding-inline-start:1.2rem}.rg a{text-decoration:underline}.rg-stat{padding:1rem;border-radius:12px;background:var(--soft,var(--bg-secondary,#f5f5f5))}.rg-stat strong{display:block;font-size:1.5rem}.rg-return-line{display:grid;grid-template-columns:1fr minmax(70px,100px);gap:.5rem;align-items:center}`}</style>;
}

export function AdvancedFilters({ filters, values, categoryName = "category_id", category = "", onApply }: { filters: FilterOptions; values: Record<string, string>; categoryName?: string; category?: string; onApply: (query: string) => void }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const params = new URLSearchParams();
    data.forEach((value, key) => { if (typeof value === "string" && value) params.append(key, value); });
    const attributes = params.getAll("attribute_values"); if (attributes.length) params.set("attribute_values", attributes.join(","));
    onApply(params.toString());
  };
  return <details className="rg rg-box"><summary>جست‌وجو، فیلتر و مرتب‌سازی کالاها</summary><form onSubmit={submit} key={JSON.stringify(values)}>
    {category && <input type="hidden" name={categoryName} value={category} />}
    <div className="rg-grid"><label>جست‌وجوی کالا<input name="q" defaultValue={values.q || ""} /></label><label>از قیمت (ریال)<input name="min_price" type="number" min="0" defaultValue={values.min_price || ""} /></label><label>تا قیمت (ریال)<input name="max_price" type="number" min="0" defaultValue={values.max_price || ""} /></label>
      <label>برند<select name="brand" defaultValue={values.brand || ""}><option value="">همه برندها</option>{filters.brands.map(brand => <option key={brand}>{brand}</option>)}</select></label>
      <label>مرتب‌سازی<select name="sort" defaultValue={values.sort || ""}><option value="">پیشنهاد فروشگاه</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="newest">جدیدترین</option></select></label></div>
    <label className="rg-check"><input type="checkbox" name="in_stock" value="true" defaultChecked={values.in_stock === "true"} />فقط کالاهای موجود</label>
    {filters.attributes.length > 0 && <details><summary>ویژگی‌های کالا</summary><div className="rg-grid">{filters.attributes.map(item => <label className="rg-check" key={item.id}><input name="attribute_values" value={item.id} type="checkbox" defaultChecked={(values.attribute_values || "").split(",").includes(item.id)} />{item.name}: {item.value}</label>)}</div></details>}
    <div className="rg-row"><button>اعمال فیلتر</button><button type="button" onClick={() => onApply("")}>پاک‌کردن فیلترها</button></div>
  </form></details>;
}

export function ShipmentTracking({ order }: { order: { shipping_carrier?: string; shipping_tracking_code?: string; shipping_tracking_url?: string } }) {
  if (!order.shipping_tracking_code) return null;
  const carriers: Record<string, string> = { post: "پست", tipax: "تیپاکس", chapar: "چاپار", other: "سایر" };
  const url = order.shipping_tracking_url?.startsWith("https://") ? order.shipping_tracking_url : "";
  return <div className="rg rg-box"><strong>رهگیری مرسوله</strong><p>{carriers[order.shipping_carrier || ""] || "حمل سفارش"} — کد: <b dir="ltr">{order.shipping_tracking_code}</b></p>{url && <a href={url} target="_blank" rel="noopener noreferrer">مشاهده رهگیری مرسوله</a>}</div>;
}

export function ProductCommunity({ api, productId, available, loginURL }: { api: GrowthAPI; productId: string; available: boolean; loginURL: string }) {
  const [items, setItems] = useState<Feedback[]>([]); const [kind, setKind] = useState("review"); const [body, setBody] = useState(""); const [rating, setRating] = useState(5); const [consent, setConsent] = useState(false); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; api<Feedback[]>("feedback", { query: { product_id: productId } }).then(data => { if (active) setItems(data); }).catch(() => { if (active) setMessage("دریافت نظرات ممکن نشد."); }); return () => { active = false; }; }, [api, productId]);
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setMessage(""); try { await api("feedback", { method: "POST", body: { product_id: productId, kind, rating: kind === "review" ? rating : null, body } }); setBody(""); setMessage("ثبت شد؛ پس از بررسی فروشگاه نمایش داده می‌شود."); } catch (error) { setMessage(messageOf(error)); } finally { setBusy(false); } };
  const subscribe = async (value: boolean) => { setBusy(true); try { await api("stock", { method: "POST", body: { product_id: productId, consent: value } }); setMessage(value ? "درخواست اطلاع‌رسانی موجودشدن ثبت شد." : "درخواست اطلاع‌رسانی لغو شد."); } catch (error) { setMessage(messageOf(error)); } finally { setBusy(false); } };
  const reviews = items.filter(item => item.kind === "review" && item.rating);
  return <section className="rg rg-box"><h2>نظرات خریداران و پرسش‌وپاسخ</h2>{reviews.length > 0 && <p>میانگین نظرات نمایش‌داده‌شده: {number((reviews.reduce((sum, item) => sum + (item.rating || 0), 0) / reviews.length).toFixed(1))} از ۵</p>}
    {items.map(item => <article className="rg-box" key={item.id}><strong>{item.author}</strong> {item.verified_buyer && <small>خریدار تأییدشده</small>}{item.rating && <span> — امتیاز {number(item.rating)} از ۵</span>}<p style={{ whiteSpace: "pre-line" }}>{item.body}</p>{item.reply && <p>پاسخ فروشگاه: {item.reply}</p>}</article>)}
    <p className="rg-note">برای ثبت نظر یا پرسش، <a href={loginURL}>وارد حساب مشتری شوید</a>. امتیازدهی مخصوص خریداران این کالا است.</p>
    <form onSubmit={submit}><div className="rg-grid"><label>نوع نوشته<select value={kind} onChange={event => setKind(event.target.value)}><option value="review">نظر خریدار</option><option value="question">پرسش درباره کالا</option></select></label>{kind === "review" && <label>امتیاز<select value={rating} onChange={event => setRating(Number(event.target.value))}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{number(n)} از ۵</option>)}</select></label>}</div><label>متن<textarea minLength={5} maxLength={2000} required rows={3} value={body} onChange={event => setBody(event.target.value)} /></label><button disabled={busy}>ثبت برای بررسی</button></form>
    {!available && <div className="rg-box"><h3>خبرم کن موجود شد</h3><label className="rg-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />موافقم برای موجودشدن این کالا پیامک دریافت کنم.</label><div className="rg-row"><button type="button" disabled={busy || !consent} onClick={() => void subscribe(true)}>ثبت درخواست</button><button type="button" disabled={busy} onClick={() => void subscribe(false)}>لغو درخواست</button></div></div>}
    {message && <p role="status">{message}</p>}
  </section>;
}

export function CouponEntry({ onApply, onClear, discount }: { onApply: (code: string) => Promise<void>; onClear: () => void; discount?: string }) {
  const [code, setCode] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  const apply = async () => { setBusy(true); setMessage(""); try { await onApply(code.trim()); setMessage("کد اعمال شد؛ مبلغ هنگام ثبت سفارش دوباره کنترل می‌شود."); } catch (error) { setMessage(messageOf(error)); } finally { setBusy(false); } };
  return <section className="rg rg-box"><label>کد تخفیف<input value={code} onChange={event => setCode(event.target.value)} maxLength={64} dir="ltr" /></label><div className="rg-row"><button type="button" disabled={busy || !code.trim()} onClick={() => void apply()}>اعمال کد</button><button type="button" onClick={() => { setCode(""); setMessage(""); onClear(); }}>حذف کد</button></div>{discount && Number(discount) > 0 && <p>تخفیف: {number(discount)} ریال</p>}{message && <p role="status">{message}</p>}</section>;
}

export function ReturnLinePicker({ api, orderId, onChange }: { api: GrowthAPI; orderId: string; onChange: (lines: ReturnLine[]) => void }) {
  const [lines, setLines] = useState<ReturnableLine[]>([]); const [selected, setSelected] = useState<Record<string, string>>({}); const [message, setMessage] = useState("");
  useEffect(() => { let active = true; setLines([]); setSelected({}); setMessage(""); onChange([]); if (orderId) api<ReturnableLine[]>("returnable", { query: { order_id: orderId } }).then(data => { if (active) setLines(data.filter(line => Number(line.remaining_returnable) > 0)); }).catch(error => { if (active) setMessage(messageOf(error)); }); return () => { active = false; }; }, [api, orderId]); // onChange is only a parent state setter.
  const update = (id: string, quantity: string) => { const next = { ...selected, [id]: quantity }; setSelected(next); onChange(Object.entries(next).filter(([, qty]) => Number(qty) > 0).map(([variant_id, quantity]) => ({ variant_id, quantity }))); };
  return <div className="rg">{lines.map(line => <label className="rg-return-line" key={line.variant_id}><span>{line.item_name} — قابل برگشت: {number(line.remaining_returnable)}</span><input aria-label={`مقدار مرجوعی ${line.item_name}`} type="number" min="0" max={line.remaining_returnable} step="any" value={selected[line.variant_id] || "0"} onChange={event => update(line.variant_id, event.target.value)} /></label>)}{orderId && <p className="rg-note">فقط اقلام و تعداد موردنظر را انتخاب کنید.</p>}{message && <p role="status">{message}</p>}</div>;
}

export function emitGrowthEvent(type: "add_cart" | "checkout", productId?: string) {
  window.dispatchEvent(new CustomEvent("rekar-growth-analytics", { detail: { type, productId } }));
}
export function AnalyticsConsent({ api, pathname, productId }: { api: GrowthAPI; pathname: string; productId?: string }) {
  const [consent, setConsent] = useState(false);
  useEffect(() => { setConsent(localStorage.getItem("rekar-growth-analytics-consent") === "yes"); }, []);
  useEffect(() => {
    if (!consent) return;
    const track = (event_type: string, id?: string) => { let visitor = sessionStorage.getItem("rekar-growth-visitor"); if (!visitor) { visitor = crypto.randomUUID(); sessionStorage.setItem("rekar-growth-visitor", visitor); } void api("analytics", { method: "POST", body: { id: crypto.randomUUID(), visitor_id: visitor, event_type, product_id: id || null, consent: true } }).catch(() => {}); };
    track("view", productId);
    const listener = (event: Event) => { const detail = (event as CustomEvent<{ type: string; productId?: string }>).detail; if (detail) track(detail.type, detail.productId); };
    window.addEventListener("rekar-growth-analytics", listener); return () => window.removeEventListener("rekar-growth-analytics", listener);
  }, [api, pathname, productId, consent]);
  return <label className="rg rg-check rg-note"><input type="checkbox" checked={consent} onChange={event => { setConsent(event.target.checked); localStorage.setItem("rekar-growth-analytics-consent", event.target.checked ? "yes" : "no"); }} />با ثبت آمار بازدید بدون نام و شماره موبایل برای بهبود فروشگاه موافقم.</label>;
}

type GrowthSettings = { order_notifications: boolean; stock_notifications: boolean; cart_reminders: boolean; analytics_enabled: boolean; reminder_hours: number; enabled_since?: string };
type Coupon = { id: string; code: string; title: string; kind: string; value: string; minimum_subtotal: string; maximum_discount: string | null; starts_at: string; ends_at: string | null; usage_limit: number | null; per_customer_limit: number; is_active: boolean };
type MessageJob = { id: string; kind: string; status: string; attempts: number; last_error: string; created_at: string };
export function GrowthAdmin({ api }: { api: GrowthAPI }) {
  const [tab, setTab] = useState("stats"); const [settings, setSettings] = useState<GrowthSettings | null>(null); const [coupons, setCoupons] = useState<Coupon[]>([]); const [feedback, setFeedback] = useState<Feedback[]>([]); const [jobs, setJobs] = useState<MessageJob[]>([]); const [stats, setStats] = useState<Record<string, string | number>>({}); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const [reply, setReply] = useState<Record<string, string>>({}); const [editing, setEditing] = useState<Coupon | null>(null);
  const load = async () => { if (tab === "settings") setSettings(await api<GrowthSettings>("settings")); if (tab === "coupons") setCoupons(await api<Coupon[]>("coupons")); if (tab === "feedback") setFeedback(await api<Feedback[]>("feedback")); if (tab === "messages") setJobs(await api<MessageJob[]>("messages")); if (tab === "stats") setStats(await api<Record<string, string | number>>("stats")); };
  useEffect(() => { setMessage(""); void load().catch(error => setMessage(messageOf(error))); }, [api, tab]);
  const act = async (fn: () => Promise<unknown>) => { setBusy(true); setMessage(""); try { await fn(); await load(); setMessage("ذخیره شد."); } catch (error) { setMessage(messageOf(error)); } finally { setBusy(false); } };
  const saveCoupon = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const f = new FormData(event.currentTarget); const input = { id: editing?.id, code: String(f.get("code")), title: String(f.get("title")), kind: String(f.get("kind")), value: String(f.get("value")), minimum_subtotal: String(f.get("minimum_subtotal") || "0"), maximum_discount: f.get("maximum_discount") ? String(f.get("maximum_discount")) : null, starts_at: f.get("starts_at") ? new Date(String(f.get("starts_at"))).toISOString() : new Date().toISOString(), ends_at: f.get("ends_at") ? new Date(String(f.get("ends_at"))).toISOString() : null, usage_limit: f.get("usage_limit") ? Number(f.get("usage_limit")) : null, per_customer_limit: Number(f.get("per_customer_limit") || 1), is_active: f.get("is_active") === "on" }; void act(async () => { await api("coupons", { method: "POST", body: input }); setEditing(null); }); };
  const labels: Record<string, string> = { visitors: "بازدیدکنندگان دارای رضایت", add_to_cart: "افزودن به سبد", checkouts: "شروع تسویه‌حساب", orders: "سفارش‌های ثبت‌شده", fulfilled_orders: "سفارش‌های دارای فاکتور", net_sales: "خالص مبلغ سفارش‌ها (ریال)", failed_messages: "پیام‌های ناموفق" };
  const kinds: Record<string, string> = { order: "سفارش", return: "مرجوعی", stock: "موجودشدن", cart: "یادآوری سبد" };
  const statusLabels: Record<string, string> = { pending: "در انتظار", approved: "تأییدشده", rejected: "ردشده", sending: "در حال ارسال", sent: "ارسال‌شده", failed: "ناموفق", cancelled: "لغوشده" };
  return <section className="rg"><GrowthStyles /><h1>رشد و ارتباط با مشتریان فروشگاه</h1><nav className="rg-tabs" aria-label="بخش‌های مدیریت فروشگاه">{[["stats", "آمار فروشگاه"], ["settings", "اعلان‌ها و رضایت"], ["coupons", "کدهای تخفیف"], ["feedback", "نظرات و پرسش‌ها"], ["messages", "گزارش پیامک"]].map(([value, label]) => <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}</nav>{message && <p role="status">{message}</p>}
    {tab === "stats" && <><p className="rg-note">بازه ۳۰ روز اخیر؛ آمار بازدید فقط پس از رضایت مشتری ثبت می‌شود. سفارش و فروش از اسناد واقعی ریکار خوانده می‌شوند.</p><div className="rg-grid">{Object.entries(labels).map(([key, label]) => <div className="rg-stat" key={key}><span>{label}</span><strong>{number(stats[key] || 0)}</strong></div>)}</div></>}
    {tab === "settings" && settings && <form className="rg-box" onSubmit={event => { event.preventDefault(); void act(() => api("settings", { method: "PUT", body: settings })); }}>{([["order_notifications", "پیامک وضعیت سفارش و نتیجه مرجوعی"], ["stock_notifications", "پیامک موجودشدن برای مشتریان درخواست‌کننده"], ["cart_reminders", "یادآوری سبد فقط برای مشتریان دارای رضایت"], ["analytics_enabled", "ثبت آمار بازدید با رضایت مشتری"]] as const).map(([key, label]) => <label key={key} className="rg-check"><input type="checkbox" checked={settings[key]} onChange={event => setSettings({ ...settings, [key]: event.target.checked })} />{label}</label>)}<label>فاصله یادآوری سبد (ساعت)<input type="number" min="1" max="168" value={settings.reminder_hours} onChange={event => setSettings({ ...settings, reminder_hours: Number(event.target.value) })} /></label><p className="rg-note">ارسال از تنظیمات پیام‌رسانی همین شرکت استفاده می‌کند. روشن‌کردن اعلان سفارش، پیامک‌های تاریخی قبل از زمان فعال‌سازی را ارسال نمی‌کند.</p><button disabled={busy}>ذخیره تنظیمات</button></form>}
    {tab === "coupons" && <><form className="rg-box" key={editing?.id || "new"} onSubmit={saveCoupon}><h2>{editing ? "ویرایش کد تخفیف" : "ساخت کد تخفیف"}</h2><div className="rg-grid"><label>کد<input name="code" required minLength={2} maxLength={50} defaultValue={editing?.code} dir="ltr" /></label><label>عنوان<input name="title" required maxLength={100} defaultValue={editing?.title} /></label><label>نوع تخفیف<select name="kind" defaultValue={editing?.kind || "percent"}><option value="percent">درصدی</option><option value="fixed">مبلغ ثابت (ریال)</option></select></label><label>مقدار<input name="value" type="number" min="1" required defaultValue={editing?.value} /></label><label>حداقل خرید (ریال)<input name="minimum_subtotal" type="number" min="0" defaultValue={editing?.minimum_subtotal || "0"} /></label><label>سقف مبلغ تخفیف (ریال)<input name="maximum_discount" type="number" min="1" defaultValue={editing?.maximum_discount || ""} /></label><label>شروع اعتبار<input name="starts_at" type="datetime-local" defaultValue={editing?.starts_at ? new Date(new Date(editing.starts_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0,16) : ""}/></label><label>پایان اعتبار<input name="ends_at" type="datetime-local" defaultValue={editing?.ends_at ? new Date(new Date(editing.ends_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""} /></label><label>سقف کل مصرف<input name="usage_limit" type="number" min="1" defaultValue={editing?.usage_limit || ""} /></label><label>سقف مصرف هر مشتری<input name="per_customer_limit" type="number" min="1" defaultValue={editing?.per_customer_limit || 1} required /></label></div><label className="rg-check"><input name="is_active" type="checkbox" defaultChecked={editing?.is_active ?? true} />فعال</label><div className="rg-row"><button disabled={busy}>ذخیره کد</button>{editing && <button type="button" onClick={() => setEditing(null)}>ساخت کد جدید</button>}</div></form>{coupons.map(c => <article className="rg-box" key={c.id}><strong dir="ltr">{c.code}</strong> — {c.title} — {c.is_active ? "فعال" : "غیرفعال"}<p>{c.kind === "percent" ? `${number(c.value)} درصد` : `${number(c.value)} ریال`}؛ سقف هر مشتری: {number(c.per_customer_limit)}{c.ends_at && `؛ تا ${new Date(c.ends_at).toLocaleString("fa-IR")}`}</p><button type="button" onClick={() => setEditing(c)}>ویرایش</button></article>)}</>}
    {tab === "feedback" && feedback.map(item => <article className="rg-box" key={item.id}><strong>{item.product_title}</strong> — {item.kind === "review" ? "نظر خریدار" : "پرسش"} — {statusLabels[item.status]}<p>{item.author}{item.rating && `؛ امتیاز ${number(item.rating)} از ۵`} — {new Date(item.created_at).toLocaleString("fa-IR")}</p><p style={{ whiteSpace: "pre-line" }}>{item.body}</p><label>پاسخ فروشگاه<textarea rows={2} maxLength={2000} value={reply[item.id] ?? item.reply} onChange={event => setReply({ ...reply, [item.id]: event.target.value })} /></label><div className="rg-row">{[["approved", "تأیید و نمایش"], ["rejected", "رد و عدم نمایش"], ["pending", "بازگشت به بررسی"]].map(([status, label]) => <button key={status} disabled={busy} onClick={() => void act(() => api(`feedback/${item.id}`, { method: "PUT", body: { status, reply: reply[item.id] ?? item.reply } }))}>{label}</button>)}</div></article>)}
    {tab === "messages" && jobs.map(job => <article className="rg-box" key={job.id}><strong>{kinds[job.kind] || job.kind}</strong> — {statusLabels[job.status]} — {new Date(job.created_at).toLocaleString("fa-IR")}<p>{job.last_error}</p>{job.status === "failed" && <button disabled={busy} onClick={() => void act(() => api(`messages/${job.id}/retry`, { method: "POST", body: {} }))}>تلاش مجدد</button>}</article>)}
  </section>;
}

export function ShipmentEditor({ order, onSave }: { order: { shipping_carrier?: string; shipping_tracking_code?: string }; onSave: (value: { carrier: string; tracking_code: string }) => Promise<void> }) {
  const [carrier, setCarrier] = useState(order.shipping_carrier || "post"); const [code, setCode] = useState(order.shipping_tracking_code || ""); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  return <form className="rg rg-box" onSubmit={event => { event.preventDefault(); setBusy(true); void onSave({ carrier, tracking_code: code }).then(() => setMessage("رهگیری ذخیره شد.")).catch(error => setMessage(messageOf(error))).finally(() => setBusy(false)); }}><h2>اطلاعات مرسوله</h2><label>شرکت حمل<select value={carrier} onChange={event => setCarrier(event.target.value)}><option value="post">پست</option><option value="tipax">تیپاکس</option><option value="chapar">چاپار</option><option value="other">سایر</option></select></label><label>کد رهگیری<input value={code} onChange={event => setCode(event.target.value)} maxLength={100} dir="ltr" /></label><button disabled={busy}>ذخیره رهگیری</button>{message && <p role="status">{message}</p>}</form>;
}

export type CloudSnapshot = { cart: { variant_id: string; quantity: string }[]; favorites: string[];reminder_consent?:boolean };
const snapshotKey = (snapshot: CloudSnapshot) => JSON.stringify({ cart: [...snapshot.cart].sort((a, b) => a.variant_id.localeCompare(b.variant_id)), favorites: [...snapshot.favorites].sort(),reminder_consent: snapshot.reminder_consent || false });
export function CloudSynchronizer({ api, ready, snapshot, onRestore }: { api: GrowthAPI; ready: boolean; snapshot: CloudSnapshot; onRestore: (state: CloudState) => void }) {
  const [authenticated,setAuthenticated]=useState(false);const [consent,setConsent]=useState(false);const [message,setMessage]=useState("");
  const [sync,setSync]=useState<{revision:number;key:string}|null>(null);const [refresh,setRefresh]=useState(0);const [retry,setRetry]=useState(0);
  const alive=useRef(true);const epoch=useRef(0);const saving=useRef(false);
  const key=snapshotKey({...snapshot,reminder_consent:consent});
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;epoch.current++}},[]);
  useEffect(()=>{
    if(!ready)return;const generation=++epoch.current;
    api<CloudState>("state").then(async state=>{
      if(!alive.current||generation!==epoch.current)return;
      if(!state.cart.length&&!state.favorites.length&&(snapshot.cart.length||snapshot.favorites.length)&&state.revision===1)state=await api<CloudState>("state",{method:"PUT",body:{...snapshot,revision:state.revision}});
      if(!alive.current||generation!==epoch.current)return;
      onRestore(state);setConsent(state.reminder_consent);setAuthenticated(true);
      setSync({revision:state.revision,key:snapshotKey({cart:state.cart.map(line=>({variant_id:line.variant_id,quantity:line.quantity})),favorites:state.favorites.map(product=>product.id),reminder_consent:state.reminder_consent})});
    }).catch(()=>{if(alive.current&&generation===epoch.current){setAuthenticated(false);setSync(null)}});
  },[api,ready,refresh]);
  useEffect(()=>{
    const session=(event:Event)=>{epoch.current++;if((event as CustomEvent<boolean>).detail===false){setAuthenticated(false);setSync(null);setConsent(false);onRestore({cart:[],favorites:[],revision:0,reminder_consent:false})}else setRefresh(value=>value+1)};
    window.addEventListener("rekar-customer-session",session);return()=>window.removeEventListener("rekar-customer-session",session);
  },[onRestore]);
  useEffect(()=>{
    if(!authenticated||!sync||sync.key===key)return;
    const timeout=window.setTimeout(()=>{
      if(saving.current)return;saving.current=true;const generation=epoch.current;
      void api<CloudState>("state",{method:"PUT",body:{...snapshot,reminder_consent:consent,revision:sync.revision}}).then(state=>{
        if(alive.current&&generation===epoch.current){setSync({revision:state.revision,key});setMessage("")}
      }).catch(error=>{
        if(!alive.current||generation!==epoch.current)return;
        setMessage(messageOf(error));
        if((error as {status?:number}).status===409)setRefresh(value=>value+1);
        if((error as {status?:number}).status===401){epoch.current++;setAuthenticated(false);setSync(null)}
      }).finally(()=>{saving.current=false});
    },800);
    // Do not discard an acknowledgement merely because the user edited the cart
    // while its previous revision was in flight. The next revision is queued.
    return()=>clearTimeout(timeout);
  },[api,authenticated,key,sync,retry]);
  useEffect(()=>{
    const focus=()=>{if(saving.current)return;if(authenticated&&sync&&sync.key!==key)setRetry(value=>value+1);else setRefresh(value=>value+1)};
    window.addEventListener("focus",focus);const timer=authenticated?window.setInterval(focus,30000):null;
    return()=>{window.removeEventListener("focus",focus);if(timer)clearInterval(timer)};
  },[authenticated,key,sync]);
  if(!authenticated)return null;
  return <div className="rg rg-note"><label className="rg-check"><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/>موافقم برای ادامه سبد خرید نیمه‌تمام پیامک یادآوری دریافت کنم.</label>{message&&<p role="status">{message}<button type="button" onClick={()=>setRetry(value=>value+1)}>تلاش دوباره همگام‌سازی</button></p>}</div>;
}
