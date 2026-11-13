'use client';

import { useState, useTransition } from 'react';
import { Download, KeyRound } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { downloadMoadianKeyMaterialAction, generateMoadianKeyMaterialAction } from './actions';
import type { GeneratedKeyMaterial, MoadianSettings } from './types';

type Props = {
  tenantId: string;
  settings: MoadianSettings;
  onSettingsChanged: (settings: MoadianSettings) => void;
};

function downloadPEM(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/x-pem-file;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function MoadianKeyGenerator({ tenantId, settings, onSettingsChanged }: Props) {
  const saved = settings.key_material_profile;
  const [commonName, setCommonName] = useState(saved?.common_name ?? '');
  const [organization, setOrganization] = useState(saved?.organization ?? settings.csr_defaults.organization);
  const [unit, setUnit] = useState(saved?.organizational_unit ?? '');
  const [province, setProvince] = useState(saved?.province ?? '');
  const [locality, setLocality] = useState(saved?.locality ?? '');
  const [nationalId, setNationalId] = useState(saved?.national_id ?? settings.csr_defaults.national_id);
  const [email, setEmail] = useState(saved?.email ?? '');
  const [savePrivateKey, setSavePrivateKey] = useState(true);
  const [result, setResult] = useState<GeneratedKeyMaterial | null>(null);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  const generate = () => start(async () => {
    setError('');
    setResult(null);
    const response = await generateMoadianKeyMaterialAction(tenantId, {
      common_name: commonName, organization, organizational_unit: unit, province, locality,
      national_id: nationalId, email, save_private_key: savePrivateKey,
    });
    if (response.status === 'error') return setError(response.message);
    setResult(response.data);
    if (response.data.settings) onSettingsChanged(response.data.settings);
  });

  const downloadSaved = (kind: 'private' | 'public' | 'csr') => start(async () => {
    setError('');
    const response = await downloadMoadianKeyMaterialAction(tenantId);
    if (response.status === 'error') return setError(response.message);
    const files = {
      private: [response.data.private_key_pem, 'moadian-private-key.pem'],
      public: [response.data.public_key_pem, 'moadian-public-key.pem'],
      csr: [response.data.csr_pem, 'moadian-organizational-seal.csr'],
    } as const;
    downloadPEM(files[kind][0], files[kind][1]);
  });

  return (
    <form className="max-w-3xl space-y-4 rounded-xl border border-[var(--border-primary)] p-5" onSubmit={(event) => { event.preventDefault(); generate(); }}>
      <div className="flex items-center gap-2">
        <KeyRound size={18} />
        <h2 className="font-semibold">ساخت کلید و CSR مهر سازمانی</h2>
      </div>
      <p className="text-xs leading-6 text-[var(--text-secondary)]">
        یک جفت‌کلید RSA ۲۰۴۸ بیتی و درخواست PKCS#10 با امضای SHA-256 ساخته می‌شود. نام رسمی و شناسه ملی را دقیقاً مطابق مدارک ثبتی وارد کنید.
      </p>
      {settings.key_material_available && (
        <Alert variant="info">
          <div className="space-y-2">
            <div>مشخصات و فایل‌های تولیدشده قبلی این شرکت ذخیره هستند و می‌توانید دوباره دانلودشان کنید.</div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" loading={pending} iconStart={<Download size={14} />} onClick={() => downloadSaved('private')}>دانلود مجدد کلید خصوصی</Button>
              <Button type="button" size="sm" variant="secondary" loading={pending} iconStart={<Download size={14} />} onClick={() => downloadSaved('public')}>دانلود مجدد کلید عمومی</Button>
              <Button type="button" size="sm" variant="secondary" loading={pending} iconStart={<Download size={14} />} onClick={() => downloadSaved('csr')}>دانلود مجدد CSR</Button>
            </div>
          </div>
        </Alert>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="نام لاتین بدون فاصله (CN)" htmlFor="csr_cn" hint="با حرف انگلیسی شروع شود؛ نمونه: RekarCompany">
          <Input id="csr_cn" dir="ltr" required value={commonName} onChange={(e) => setCommonName(e.target.value)} maxLength={64} />
        </FormField>
        <FormField label="نام رسمی شرکت (O)" htmlFor="csr_o" hint="دقیقاً مطابق آگهی تأسیس/آخرین تغییرات">
          <Input id="csr_o" required value={organization} onChange={(e) => setOrganization(e.target.value)} maxLength={200} />
        </FormField>
        <FormField label="شناسه ملی (serialNumber)" htmlFor="csr_serial">
          <Input id="csr_serial" dir="ltr" required inputMode="numeric" value={nationalId} onChange={(e) => setNationalId(e.target.value)} maxLength={11} />
        </FormField>
        <FormField label="واحد سازمانی (OU، اختیاری)" htmlFor="csr_ou">
          <Input id="csr_ou" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={100} />
        </FormField>
        <FormField label="استان (ST)" htmlFor="csr_st">
          <Input id="csr_st" required value={province} onChange={(e) => setProvince(e.target.value)} maxLength={100} />
        </FormField>
        <FormField label="شهر (L)" htmlFor="csr_l">
          <Input id="csr_l" required value={locality} onChange={(e) => setLocality(e.target.value)} maxLength={100} />
        </FormField>
        <FormField label="پست الکترونیکی" htmlFor="csr_email">
          <Input id="csr_email" dir="ltr" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} />
        </FormField>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={savePrivateKey} onChange={(e) => setSavePrivateKey(e.target.checked)} />
        <span>کلید خصوصی تولیدشده برای همین شرکت در ریکار به‌صورت رمزنگاری‌شده ثبت شود</span>
      </label>
      {savePrivateKey && settings.key_configured && (
        <Alert variant="warning">با تولید کلید جدید، کلید خصوصی فعلی این شرکت جایگزین می‌شود. پیش از جایگزینی از هماهنگی کلید عمومی ثبت‌شده در کارپوشه مطمئن شوید.</Alert>
      )}
      <Button type="submit" variant="primary" loading={pending}>تولید کلیدها و CSR</Button>
      {result && (
        <Alert variant="success">
          <div className="space-y-3">
            <div>{result.private_key_saved ? 'کلید خصوصی و فایل‌های این شرکت به‌صورت امن ثبت شدند و بعداً نیز قابل دانلود هستند.' : 'کلید خصوصی در ریکار ثبت نشد و امکان دانلود مجدد آن وجود ندارد.'}</div>
            <div dir="ltr" className="break-all font-mono text-xs">SHA-256: {result.fingerprint}</div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" iconStart={<Download size={14} />} onClick={() => downloadPEM(result.private_key_pem, 'moadian-private-key.pem')}>دانلود کلید خصوصی</Button>
              <Button type="button" size="sm" variant="secondary" iconStart={<Download size={14} />} onClick={() => downloadPEM(result.public_key_pem, 'moadian-public-key.pem')}>دانلود کلید عمومی</Button>
              <Button type="button" size="sm" variant="secondary" iconStart={<Download size={14} />} onClick={() => downloadPEM(result.csr_pem, 'moadian-organizational-seal.csr')}>دانلود CSR</Button>
            </div>
            <div className="text-xs">کلید خصوصی را در محل امن نگهداری کنید. تا زمانی که کلید از تنظیمات حذف یا با کلید جدید جایگزین نشده باشد، کاربران دارای دسترسی تنظیمات می‌توانند دوباره آن را دانلود کنند. گواهی قبلی در صورت وجود، چون با کلید تازه تطابق ندارد حذف شده است.</div>
          </div>
        </Alert>
      )}
    </form>
  );
}
