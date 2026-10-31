'use client';

import { useRetailWorkspace, useStorePath } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { Alert, Button, FormField, Input, SearchableSelect } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { citiesAction, countriesAction, createPartyAction, deletePartyAction, nextPartyCodeAction, provincesAction, updatePartyAction } from './actions';
import type { GeoItem, OpeningStatus, Party, PartyInput, PartyType } from './types';
import { OPENING_LABEL, PARTY_TYPE_LABEL, PARTY_TYPES } from './types';
import Link from 'next/link';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import type { FiscalYearAccounting } from '@/types/api';

const empty: PartyInput = {
  code: '', name: '', party_type: 'buyer_seller', legal_kind: 'individual', national_id: '', economic_code: '',
  mobile: '', phone: '', email: '', country_id: null, province_id: null, city_id: null, address: '', postal_code: '',
  send_activity_by_sms: false, send_activity_by_email: false, is_active: true, description: '',
  opening_status: 'none', opening_amount: '',
};
const mobileRe = /^(\+98|0098|98|0)?9\d{9}$/;
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const latin = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[\s-]/g, '');
const toOptions = (xs: GeoItem[]) => xs.map((x) => ({ id: String(x.id), name: x.name }));

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
      <h2 className="font-semibold">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

/**
 * فرم طرف حساب. backend منبع حقیقت قواعد است؛ اینجا همان قواعد برای تجربه‌ی
 * کاربری زودتر نشان داده می‌شوند. Enter فرم را ارسال نمی‌کند.
 */
export function PartyForm({ tenantId, existing, fiscalYear }: { tenantId: string; existing?: Party; fiscalYear: FiscalYearAccounting | null }) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const { can } = usePermissions();
  const router = useRouter();
  const [f, setF] = useState<PartyInput>(existing
    ? { ...empty, ...existing, opening_amount: existing.opening_status === 'none' ? '' : existing.opening_amount }
    : empty);
  const [countries, setCountries] = useState<GeoItem[]>([]);
  const [provinces, setProvinces] = useState<GeoItem[]>([]);
  const [cities, setCities] = useState<GeoItem[]>([]);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoRetry, setGeoRetry] = useState(0);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof PartyInput>(k: K, v: PartyInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const base = storePath(`parties`);
  const buyerSeller = f.party_type === 'buyer_seller';

  useEffect(() => {
    if (!existing) nextPartyCodeAction(tenantId).then((r) => r.status === 'success' && setF((p) => (p.code ? p : { ...p, code: r.data.code })));
  }, [tenantId, existing]);
  useEffect(() => {
    let current = true;
    setGeoError(null);
    setLoadingCountries(true);
    countriesAction().then((r) => {
      if (!current) return;
      if (r.status === 'error') setGeoError(r.message);
      else {
        setCountries(r.data);
        if (!existing) {
          const iran = r.data.find((c) => c.name === 'ایران');
          if (iran) setF((p) => p.country_id ? p : { ...p, country_id: iran.id });
        }
      }
      setLoadingCountries(false);
    }).catch(() => {
      if (!current) return;
      setGeoError('دریافت فهرست کشورها ناموفق بود؛ دوباره تلاش کنید.');
      setLoadingCountries(false);
    });
    return () => { current = false; };
  }, [existing, geoRetry]);
  useEffect(() => {
    let current = true;
    setProvinces([]);
    setLoadingProvinces(!!f.country_id);
    if (f.country_id) provincesAction(f.country_id).then((r) => {
      if (!current) return;
      if (r.status === 'error') setGeoError(r.message);
      else setProvinces(r.data);
      setLoadingProvinces(false);
    }).catch(() => {
      if (!current) return;
      setGeoError('دریافت فهرست استان‌ها ناموفق بود؛ دوباره تلاش کنید.');
      setLoadingProvinces(false);
    });
    return () => { current = false; };
  }, [f.country_id, geoRetry]);
  useEffect(() => {
    let current = true;
    setCities([]);
    setLoadingCities(!!f.province_id);
    if (f.province_id) citiesAction(f.province_id).then((r) => {
      if (!current) return;
      if (r.status === 'error') setGeoError(r.message);
      else setCities(r.data);
      setLoadingCities(false);
    }).catch(() => {
      if (!current) return;
      setGeoError('دریافت فهرست شهرها ناموفق بود؛ دوباره تلاش کنید.');
      setLoadingCities(false);
    });
    return () => { current = false; };
  }, [f.province_id, geoRetry]);

  // نوع غیر خریدار/فروشنده ← ارسال گردش خاموش (همان قاعده‌ی backend)
  const setType = (t: PartyType) => setF((p) => ({ ...p, party_type: t, ...(t === 'buyer_seller' ? {} : { send_activity_by_sms: false, send_activity_by_email: false }) }));

  const clientError = (): string | null => {
    if (!f.name.trim()) return 'نام طرف حساب الزامی است';
    if (f.mobile && !mobileRe.test(latin(f.mobile))) return 'شماره موبایل نامعتبر است';
    if (f.email && !emailRe.test(f.email.trim())) return 'آدرس ایمیل نامعتبر است';
    if (f.opening_status !== 'none') {
      if (!(Number(f.opening_amount) > 0)) return `مبلغ ${f.opening_status === 'debtor' ? 'بدهی' : 'بستانکاری'} را وارد کنید`;
      if (!fiscalYear || fiscalYear.status !== 'open') return 'دوره مالی فعالِ باز انتخاب نشده است؛ از سوییچر بالای صفحه یک دوره مالی باز انتخاب کنید.';
    }
    if (f.send_activity_by_sms && !f.mobile.trim()) return 'برای فعال‌سازی ارسال گردش حساب از طریق پیامک، شماره موبایل طرف حساب را وارد کنید.';
    if (f.send_activity_by_email && !f.email.trim()) return 'برای فعال‌سازی ارسال گردش حساب از طریق ایمیل، آدرس ایمیل معتبر طرف حساب را وارد کنید.';
    return null;
  };

  const save = () => start(async () => {
    const ce = clientError();
    if (ce) return setError(ce);
    setError(null);
    const body: PartyInput = { ...f, opening_amount: f.opening_status === 'none' ? '0' : f.opening_amount, fiscal_year_id: fiscalYear?.id };
    const r = existing ? await updatePartyAction(tenantId, existing.id, body) : await createPartyAction(tenantId, body);
    if (r.status === 'error') return setError(r.message);
    router.push(base);
    router.refresh();
  });

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {error && <Alert variant="danger">{error}</Alert>}

      <Section title="اطلاعات اصلی">
        <FormField label="کد" htmlFor="p_code" hint="پیشنهاد خودکار (بیشترین کد + ۱)؛ قابل ویرایش">
          <Input id="p_code" dir="ltr" value={f.code} onChange={(e) => set('code', e.target.value)} maxLength={30} />
        </FormField>
        <FormField label="نام / عنوان" required htmlFor="p_name">
          <Input id="p_name" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </FormField>
        <FormField label="شخصیت" htmlFor="p_legal">
          <select id="p_legal" className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            value={f.legal_kind} onChange={(e) => set('legal_kind', e.target.value as PartyInput['legal_kind'])}>
            <option value="individual">حقیقی</option>
            <option value="legal">حقوقی</option>
          </select>
        </FormField>
        <FormField label={f.legal_kind === 'legal' ? 'شناسه ملی' : 'کد ملی'} htmlFor="p_nid">
          <Input id="p_nid" value={f.national_id} onChange={(e) => set('national_id', e.target.value)} dir="ltr" inputMode="numeric" maxLength={11} />
        </FormField>
        <FormField label="کد اقتصادی" htmlFor="p_eco">
          <Input id="p_eco" value={f.economic_code} onChange={(e) => set('economic_code', e.target.value)} dir="ltr" inputMode="numeric" maxLength={14} />
        </FormField>
        <FormField label="وضعیت" htmlFor="p_active">
          <label className="flex h-10 items-center gap-2 text-sm">
            <input id="p_active" type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> فعال
          </label>
        </FormField>
      </Section>

      <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-5">
        <h2 className="font-semibold">نوع طرف حساب</h2>
        <div role="radiogroup" aria-label="نوع طرف حساب" className="flex flex-wrap gap-2">
          {PARTY_TYPES.map((t) => (
            <label key={t} className={`flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm ${f.party_type === t ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-500)]/10 font-medium' : 'border-[var(--border-primary)]'}`}>
              <input type="radio" name="party_type" value={t} checked={f.party_type === t} onChange={() => setType(t)} />
              {PARTY_TYPE_LABEL[t]}
            </label>
          ))}
        </div>
        <p className="text-xs text-[var(--text-tertiary)]">{retail ? 'با ذخیره، حساب مرتبط با این مشتری یا فروشنده نیز خودکار آماده می‌شود.' : <>با ذخیره، تفصیلی حسابداری همین نوع برای طرف حساب ساخته می‌شود{existing ? ` (کد ${existing.accounting_detail_code})` : ''}.</>}</p>
      </section>

      <Section title="اطلاعات تماس">
        <FormField label="موبایل" htmlFor="p_mobile">
          <Input id="p_mobile" value={f.mobile} onChange={(e) => set('mobile', e.target.value)} dir="ltr" inputMode="tel" placeholder="09121234567" />
        </FormField>
        <FormField label="تلفن" htmlFor="p_phone">
          <Input id="p_phone" value={f.phone} onChange={(e) => set('phone', e.target.value)} dir="ltr" inputMode="tel" />
        </FormField>
        <FormField label="ایمیل" htmlFor="p_email">
          <Input id="p_email" value={f.email} onChange={(e) => set('email', e.target.value)} dir="ltr" inputMode="email" />
        </FormField>
      </Section>

      <Section title="آدرس">
        {geoError && <div className="md:col-span-2 lg:col-span-3">
          <Alert variant="danger">بارگذاری اطلاعات آدرس انجام نشد: {geoError}</Alert>
          <Button type="button" variant="ghost" onClick={() => setGeoRetry((n) => n + 1)}>تلاش مجدد</Button>
        </div>}
        <FormField label="کشور" htmlFor="p_country">
          <SearchableSelect id="p_country" aria-label="کشور" options={toOptions(countries)} value={f.country_id ? String(f.country_id) : null}
            selectedLabel={f.country_id === existing?.country_id ? existing?.country_name : undefined} loading={loadingCountries} disabled={loadingCountries} placeholder="جست‌وجوی کشور"
            onChange={(v) => { if ((v ? Number(v) : null) === f.country_id) return; setProvinces([]); setCities([]); setF((p) => ({ ...p, country_id: v ? Number(v) : null, province_id: null, city_id: null })); }} />
        </FormField>
        <FormField label="استان" htmlFor="p_province">
          <SearchableSelect id="p_province" aria-label="استان" options={toOptions(provinces)} value={f.province_id ? String(f.province_id) : null}
            selectedLabel={f.province_id === existing?.province_id ? existing?.province_name : undefined} loading={loadingProvinces} disabled={!f.country_id || loadingProvinces} placeholder="جست‌وجوی استان"
            onChange={(v) => { if ((v ? Number(v) : null) === f.province_id) return; setCities([]); setF((p) => ({ ...p, province_id: v ? Number(v) : null, city_id: null })); }} />
        </FormField>
        <FormField label="شهر" htmlFor="p_city">
          <SearchableSelect id="p_city" aria-label="شهر" options={toOptions(cities)} value={f.city_id ? String(f.city_id) : null}
            selectedLabel={f.city_id === existing?.city_id ? existing?.city_name : undefined} loading={loadingCities} disabled={!f.province_id || loadingCities} placeholder="جست‌وجوی شهر"
            onChange={(v) => set('city_id', v ? Number(v) : null)} />
        </FormField>
        <div className="md:col-span-2">
          <FormField label="آدرس کامل" htmlFor="p_addr">
            <Input id="p_addr" value={f.address} onChange={(e) => set('address', e.target.value)} />
          </FormField>
        </div>
        <FormField label="کد پستی" htmlFor="p_postal">
          <Input id="p_postal" value={f.postal_code} onChange={(e) => set('postal_code', e.target.value)} dir="ltr" inputMode="numeric" />
        </FormField>
      </Section>

      {buyerSeller && (
        <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-5">
          <h2 className="font-semibold">تنظیمات ارسال گردش حساب</h2>
          <p className="text-sm text-[var(--text-secondary)]">ارسال گردش حساب از طریق</p>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={f.send_activity_by_sms} onChange={(e) => set('send_activity_by_sms', e.target.checked)} /> پیامک
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={f.send_activity_by_email} onChange={(e) => set('send_activity_by_email', e.target.checked)} /> ایمیل
            </label>
          </div>
          {f.send_activity_by_sms && !f.mobile.trim() && <p className="text-xs text-[var(--danger)]">برای فعال‌سازی ارسال گردش حساب از طریق پیامک، شماره موبایل طرف حساب را وارد کنید.</p>}
          {f.send_activity_by_email && !f.email.trim() && <p className="text-xs text-[var(--danger)]">برای فعال‌سازی ارسال گردش حساب از طریق ایمیل، آدرس ایمیل معتبر طرف حساب را وارد کنید.</p>}
        </section>
      )}

      <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-5">
        <h2 className="font-semibold">وضعیت قبلی</h2>
        <div role="radiogroup" aria-label="وضعیت قبلی" className="flex flex-wrap gap-2">
          {(Object.keys(OPENING_LABEL) as OpeningStatus[]).map((o) => (
            <label key={o} className={`flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm ${f.opening_status === o ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-500)]/10 font-medium' : 'border-[var(--border-primary)]'}`}>
              <input type="radio" name="opening_status" value={o} checked={f.opening_status === o} onChange={() => set('opening_status', o)} />
              {OPENING_LABEL[o]}
            </label>
          ))}
        </div>
        {f.opening_status !== 'none' && (
          <div className="max-w-xs">
            <FormField label={f.opening_status === 'debtor' ? 'مبلغ بدهی (ریال)' : 'مبلغ بستانکاری (ریال)'} required htmlFor="p_opening">
              <MoneyInput value={f.opening_amount} onChange={(v) => set('opening_amount', v)} />
            </FormField>
          </div>
        )}
        {f.opening_status !== 'none' && (
          <p className="text-xs text-[var(--text-tertiary)]">
            سند حسابداری این مبلغ در گروه اسناد «فروشگاه»، به تاریخ آغاز دوره مالی فعال{fiscalYear ? ` (${fiscalYear.name})` : ''} ثبت می‌شود.
          </p>
        )}
        {existing?.opening_voucher_id && (
          <Link href={`/tenants/${tenantId}/accounting/journal/${existing.opening_voucher_id}`} className="inline-block text-xs text-[var(--color-brand-600)] hover:underline">
            مشاهده‌ی سند حسابداری مانده‌ی قبلی
          </Link>
        )}
      </section>

      <Section title="توضیحات">
        <div className="md:col-span-3">
          <textarea className="min-h-20 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-3 text-sm"
            value={f.description} onChange={(e) => set('description', e.target.value)} aria-label="توضیحات" />
        </div>
      </Section>

      <div className="flex justify-between gap-2">
        <div>
          {existing && can('store:party:delete') && (
            <Button type="button" variant="ghost" iconStart={<Trash2 size={14} />} disabled={pending}
              onClick={async () => {
                if (!await confirmAction(retail ? `مشتری یا فروشنده «${existing.name}» و حساب مرتبط با او حذف شود؟` : `طرف حساب «${existing.name}» و تفصیلی حسابداری‌اش حذف شود؟`, { danger: true })) return;
                start(async () => {
                  const r = await deletePartyAction(tenantId, existing.id);
                  if (r.status === 'error') return setError(r.message);
                  router.push(base);
                  router.refresh();
                });
              }}>حذف</Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => router.push(base)}>انصراف</Button>
          <Button type="submit" variant="primary" iconStart={<Save size={15} />} loading={pending} disabled={loadingCountries}>ذخیره</Button>
        </div>
      </div>
    </form>
  );
}
