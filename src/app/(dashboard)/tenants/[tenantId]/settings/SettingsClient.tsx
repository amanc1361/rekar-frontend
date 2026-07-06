'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Save, Upload, X, Building2, Settings as SettingsIcon, Image as ImageIcon } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  updateTenantInfoAction,
  updateTenantSettingsAction,
  uploadLogoAction,
} from '@/features/tenant/actions';
import type { Tenant, TenantSettings } from '@/types/api';

type Props = {
  tenantId: string;
  tenant: Tenant;
  settings: TenantSettings;
  isOwner: boolean;
};

export function SettingsClient({ tenantId, tenant, settings, isOwner }: Props) {
  const router = useRouter();

  // Info form state
  const [name, setName] = useState(tenant.name);
  const [legalName, setLegalName] = useState(tenant.legal_name ?? '');
  const [nationalId, setNationalId] = useState(tenant.national_id ?? '');
  const [taxId, setTaxId] = useState(tenant.tax_id ?? '');
  const [infoMsg, setInfoMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [infoPending, startInfoTransition] = useTransition();

  // Settings form state
  const [baseCurrency, setBaseCurrency] = useState(settings.base_currency_code);
  const [fyStart, setFyStart] = useState(String(settings.fiscal_year_start));
  const [dateFormat, setDateFormat] = useState<'jalali' | 'gregorian'>(
    settings.date_format === 'gregorian' ? 'gregorian' : 'jalali'
  );
  const [language, setLanguage] = useState<'fa' | 'en'>(
    settings.language === 'en' ? 'en' : 'fa'
  );
  const [timezone, setTimezone] = useState(settings.timezone);
  const [decimalPlaces, setDecimalPlaces] = useState(String(settings.decimal_places));
  const [setMsg, setSetMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [setPending, startSetTransition] = useTransition();

  // Logo state
  const [logoUrl, setLogoUrl] = useState(tenant.logo_url);
  const [logoMsg, setLogoMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logoPending, startLogoTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement | null>(null);

  function onSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setInfoMsg(null);
    startInfoTransition(async () => {
      const r = await updateTenantInfoAction(tenantId, {
        name: name.trim(),
        legal_name: legalName.trim(),
        national_id: nationalId.trim(),
        tax_id: taxId.trim(),
      });
      if (r.status === 'error') {
        setInfoMsg({ type: 'error', text: r.message });
      } else {
        setInfoMsg({ type: 'success', text: 'اطلاعات شرکت ذخیره شد' });
        router.refresh();
      }
    });
  }

  function onSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSetMsg(null);
    startSetTransition(async () => {
      const r = await updateTenantSettingsAction(tenantId, {
        base_currency_code: baseCurrency,
        fiscal_year_start: Number(fyStart),
        date_format: dateFormat,
        language,
        timezone,
        decimal_places: Number(decimalPlaces),
      });
      if (r.status === 'error') {
        setSetMsg({ type: 'error', text: r.message });
      } else {
        setSetMsg({ type: 'success', text: 'تنظیمات ذخیره شد' });
        router.refresh();
      }
    });
  }

  function onUploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setLogoMsg({ type: 'error', text: 'حجم لوگو نباید بیشتر از ۲ مگابایت باشد' });
      return;
    }
    setLogoMsg(null);
    startLogoTransition(async () => {
      const formData = new FormData();
      formData.append('logo', file);
      const r = await uploadLogoAction(tenantId, formData);
      if (r.status === 'error') {
        setLogoMsg({ type: 'error', text: r.message });
      } else {
        setLogoUrl(r.data.logo_url);
        setLogoMsg({ type: 'success', text: 'لوگو با موفقیت آپلود شد' });
        router.refresh();
      }
    });
  }

  async function onRemoveLogo() {
    if (!await confirmAction('لوگو حذف شود؟')) return;
    setLogoMsg(null);
    startLogoTransition(async () => {
      const r = await updateTenantInfoAction(tenantId, { name: tenant.name });
      // backend has no remove logo endpoint specifically — using set to empty would need backend support
      // For now, we update with no fields (logo_url is still kept). Reload state:
      if (r.status === 'success') {
        // workaround: set logo_url to empty string via PATCH (backend uses COALESCE so empty won't clear...)
        // we'll leave this as a "future improvement"
        setLogoMsg({ type: 'error', text: 'حذف لوگو فعلاً پشتیبانی نمی‌شود؛ لوگوی جدیدی آپلود کنید.' });
      }
    });
  }

  const canEdit = isOwner;

  return (
    <div className="space-y-6">
      {!canEdit && (
        <Alert variant="info">
          فقط صاحب شرکت می‌تواند تنظیمات را ویرایش کند. شما در حالت فقط‌خواندنی هستید.
        </Alert>
      )}

      {/* ─── Logo ─── */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ImageIcon size={16} className="text-[var(--text-muted)]" />
            <h2 className="font-semibold">لوگوی شرکت</h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Preview */}
            <div className="w-24 h-24 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] flex items-center justify-center overflow-hidden shrink-0">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="لوگو" className="w-full h-full object-contain" />
              ) : (
                <Building2 size={28} className="text-[var(--text-tertiary)]" />
              )}
            </div>

            <div className="flex-1 space-y-2">
              <p className="text-sm text-[var(--text-muted)]">
                لوگوی شرکت در فاکتورها، گزارش‌های PDF و صفحات سیستم نمایش داده می‌شود.
              </p>
              <p className="text-xs text-[var(--text-tertiary)]">
                فرمت‌های مجاز: PNG, JPG, SVG, WebP — حداکثر ۲ مگابایت
              </p>
              {canEdit && (
                <div className="flex gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                    onChange={onUploadLogo}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileRef.current?.click()}
                    loading={logoPending}
                    iconStart={<Upload size={14} />}
                  >
                    {logoUrl ? 'تعویض لوگو' : 'انتخاب لوگو'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {logoMsg && (
            <Alert variant={logoMsg.type === 'success' ? 'success' : 'danger'}>
              {logoMsg.text}
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* ─── اطلاعات شرکت ─── */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Building2 size={16} className="text-[var(--text-muted)]" />
            <h2 className="font-semibold">اطلاعات شرکت</h2>
          </div>

          <form onSubmit={onSaveInfo} className="space-y-4">
            <FormField label="نام شرکت" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canEdit}
                required
              />
            </FormField>

            <FormField label="نام رسمی (حقوقی)" hint="اختیاری — برای فاکتورها و اسناد رسمی">
              <Input
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                disabled={!canEdit}
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField label="شناسه ملی" hint="اختیاری">
                <Input
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  disabled={!canEdit}
                  dir="ltr"
                />
              </FormField>
              <FormField label="شناسه مالیاتی" hint="اختیاری">
                <Input
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  disabled={!canEdit}
                  dir="ltr"
                />
              </FormField>
            </div>

            {infoMsg && (
              <Alert variant={infoMsg.type === 'success' ? 'success' : 'danger'}>
                {infoMsg.text}
              </Alert>
            )}

            {canEdit && (
              <div className="flex justify-end pt-2 border-t border-[var(--border-secondary)]">
                <Button type="submit" loading={infoPending} iconStart={<Save size={14} />}>
                  ذخیره اطلاعات
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* ─── تنظیمات حسابداری ─── */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <SettingsIcon size={16} className="text-[var(--text-muted)]" />
            <h2 className="font-semibold">پیکربندی حسابداری</h2>
          </div>

          <form onSubmit={onSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField label="ارز پایه">
                <select
                  value={baseCurrency}
                  onChange={(e) => setBaseCurrency(e.target.value)}
                  disabled={!canEdit}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-60"
                >
                  <option value="IRR">ریال ایران (IRR)</option>
                  <option value="IRT">تومان ایران (IRT)</option>
                  <option value="USD">دلار آمریکا (USD)</option>
                  <option value="EUR">یورو (EUR)</option>
                  <option value="AED">درهم امارات (AED)</option>
                </select>
              </FormField>

              <FormField label="تعداد ارقام اعشار">
                <select
                  value={decimalPlaces}
                  onChange={(e) => setDecimalPlaces(e.target.value)}
                  disabled={!canEdit}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-60"
                >
                  <option value="0">۰ (بدون اعشار)</option>
                  <option value="2">۲</option>
                  <option value="3">۳</option>
                  <option value="4">۴</option>
                </select>
              </FormField>

              <FormField label="نوع تقویم">
                <select
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value as 'jalali' | 'gregorian')}
                  disabled={!canEdit}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-60"
                >
                  <option value="jalali">شمسی (جلالی)</option>
                  <option value="gregorian">میلادی</option>
                </select>
              </FormField>

              <FormField label="زبان">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'fa' | 'en')}
                  disabled={!canEdit}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-60"
                >
                  <option value="fa">فارسی</option>
                  <option value="en">English</option>
                </select>
              </FormField>

              <FormField label="ماه شروع دوره مالی" hint="شمسی: ۱ = فروردین">
                <select
                  value={fyStart}
                  onChange={(e) => setFyStart(e.target.value)}
                  disabled={!canEdit}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-60"
                >
                  <option value="1">۱ - فروردین</option>
                  <option value="2">۲ - اردیبهشت</option>
                  <option value="3">۳ - خرداد</option>
                  <option value="4">۴ - تیر</option>
                  <option value="5">۵ - مرداد</option>
                  <option value="6">۶ - شهریور</option>
                  <option value="7">۷ - مهر</option>
                  <option value="8">۸ - آبان</option>
                  <option value="9">۹ - آذر</option>
                  <option value="10">۱۰ - دی</option>
                  <option value="11">۱۱ - بهمن</option>
                  <option value="12">۱۲ - اسفند</option>
                </select>
              </FormField>

              <FormField label="منطقه زمانی">
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  disabled={!canEdit}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-60"
                >
                  <option value="Asia/Tehran">تهران (UTC+3:30)</option>
                  <option value="Asia/Dubai">دبی (UTC+4)</option>
                  <option value="Europe/London">لندن (UTC+0)</option>
                  <option value="America/New_York">نیویورک (UTC-5)</option>
                  <option value="UTC">UTC</option>
                </select>
              </FormField>
            </div>

            {setMsg && (
              <Alert variant={setMsg.type === 'success' ? 'success' : 'danger'}>
                {setMsg.text}
              </Alert>
            )}

            {canEdit && (
              <div className="flex justify-end pt-2 border-t border-[var(--border-secondary)]">
                <Button type="submit" loading={setPending} iconStart={<Save size={14} />}>
                  ذخیره تنظیمات
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
