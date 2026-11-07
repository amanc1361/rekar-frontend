'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Code2, Eye, LayoutTemplate, Puzzle, Smartphone, Monitor } from 'lucide-react';
import { Button, FormField, Input } from '@/components/ui';
import { TemplatePreview } from '@/features/shop/TemplateManager';
import type { ModulePackage, TemplatePackage } from '@/features/shop/actions';

type Kind = 'templates' | 'modules';
type TemplateSection = TemplatePackage['sections'][number];

const newTemplate = (): TemplatePackage => ({
  schema_version: 1,
  key: 'new-template',
  name: 'قالب جدید',
  description: 'قالب اختصاصی کتابخانه ریکار',
  version: 1,
  design: { layout: 'classic', density: 'comfortable', radius: 'lg', header: 'glass', card: 'bordered', image_ratio: 'square', accent_color: '#15803d' },
  sections: [
    { id: 'hero', enabled: true, order: 1 },
    { id: 'search', enabled: true, order: 2 },
    { id: 'products', enabled: true, order: 3 },
  ],
});

const newModule = (): ModulePackage => ({
  schema_version: 1,
  key: 'new-announcement',
  name: 'نوار اعلان جدید',
  description: 'ماژول اختصاصی کتابخانه ریکار',
  version: 1,
  slot: 'before_catalog',
  kind: 'announcement',
  config: { text: 'ارسال رایگان برای خریدهای منتخب', link: '/', background_color: '#111827', text_color: '#ffffff' },
});

export function CatalogPackageBuilder({ kind, value, onChange }: { kind: Kind; value: string; onChange: (value: string) => void }) {
  const [advanced, setAdvanced] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const parsed = useMemo(() => {
    if (!value.trim()) return null;
    try { return JSON.parse(value) as Record<string, unknown>; } catch { return null; }
  }, [value]);
  const write = (next: unknown) => onChange(JSON.stringify(next, null, 2));
  const template = kind === 'templates' && parsed ? parsed as unknown as TemplatePackage : null;
  const module = kind === 'modules' && parsed ? parsed as unknown as ModulePackage : null;

  if (!parsed) return <div className="space-y-3 rounded-lg border border-dashed border-[var(--border-primary)] p-6 text-center">
    <p className="text-sm text-[var(--text-secondary)]">یک بسته جدید بسازید یا فایل JSON موجود را انتخاب کنید.</p>
    <Button type="button" onClick={() => write(kind === 'templates' ? newTemplate() : newModule())} iconStart={kind === 'templates' ? <LayoutTemplate size={16} /> : <Puzzle size={16} />}>
      ساخت {kind === 'templates' ? 'قالب' : 'ماژول'} جدید
    </Button>
    {value.trim() && <p className="text-xs text-[var(--brand-danger)]">متن JSON فعلی معتبر نیست؛ از ویرایشگر پیشرفته آن را اصلاح کنید.</p>}
    {value.trim() && <textarea dir="ltr" rows={8} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] p-3 font-mono text-xs" />}
  </div>;

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-sm font-medium"><Eye size={16} /> ویرایش بصری بسته</div>
      <Button type="button" size="sm" variant="ghost" onClick={() => setAdvanced((current) => !current)} iconStart={<Code2 size={14} />}>{advanced ? 'بستن JSON' : 'ویرایش JSON'}</Button>
    </div>
    {template && <TemplateBuilder value={template} onChange={write} mode={previewMode} onModeChange={setPreviewMode} />}
    {module && <ModuleBuilder value={module} onChange={write} />}
    {advanced && <FormField label="JSON پیشرفته" hint="تغییرات این بخش نیز پیش از ذخیره در سرور اعتبارسنجی می‌شود.">
      <textarea dir="ltr" rows={14} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] p-3 font-mono text-xs" />
    </FormField>}
  </div>;
}

function TemplateBuilder({ value, onChange, mode, onModeChange }: { value: TemplatePackage; onChange: (value: TemplatePackage) => void; mode: 'desktop' | 'mobile'; onModeChange: (mode: 'desktop' | 'mobile') => void }) {
  const design = <K extends keyof TemplatePackage['design']>(key: K, next: TemplatePackage['design'][K]) => onChange({ ...value, design: { ...value.design, [key]: next } });
  const move = (index: number, direction: -1 | 1) => {
    const sections = [...value.sections].sort((a, b) => a.order - b.order);
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    [sections[index], sections[target]] = [sections[target], sections[index]];
    onChange({ ...value, sections: sections.map((section, order) => ({ ...section, order: order + 1 })) });
  };
  const patchSection = (id: TemplateSection['id'], patch: Partial<TemplateSection>) => onChange({ ...value, sections: value.sections.map((section) => section.id === id ? { ...section, ...patch } : section) });
  const addSection = (id: TemplateSection['id']) => {
    if (value.sections.some((section) => section.id === id)) return;
    onChange({ ...value, sections: [...value.sections, { id, enabled: true, order: value.sections.length + 1, settings: { title: id === 'featured' ? 'محصولات ویژه' : 'عنوان بخش', subtitle: 'توضیح کوتاه این بخش' } }] });
  };
  const removeSection = (id: TemplateSection['id']) => onChange({ ...value, sections: value.sections.filter((section) => section.id !== id).map((section, order) => ({ ...section, order: order + 1 })) });

  return <div className="space-y-5">
    <div className="flex justify-end gap-1"><Button type="button" size="sm" variant={mode === 'desktop' ? 'secondary' : 'ghost'} onClick={() => onModeChange('desktop')} iconStart={<Monitor size={14} />}>دسکتاپ</Button><Button type="button" size="sm" variant={mode === 'mobile' ? 'secondary' : 'ghost'} onClick={() => onModeChange('mobile')} iconStart={<Smartphone size={14} />}>موبایل</Button></div>
    <TemplatePreview pkg={value} mode={mode} />
    <div className="grid gap-3 md:grid-cols-3">
      <FormField label="کلید انگلیسی"><Input aria-label="کلید انگلیسی" dir="ltr" value={value.key} onChange={(event) => onChange({ ...value, key: event.target.value.toLowerCase() })} /></FormField>
      <FormField label="نام قالب"><Input aria-label="نام قالب" value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} /></FormField>
      <FormField label="نسخه"><Input aria-label="نسخه" type="number" min={1} value={value.version} onChange={(event) => onChange({ ...value, version: Math.max(1, Number(event.target.value) || 1) })} /></FormField>
    </div>
    <FormField label="توضیحات"><Input aria-label="توضیحات" value={value.description} onChange={(event) => onChange({ ...value, description: event.target.value })} /></FormField>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Select label="چیدمان" value={value.design.layout} options={['classic','minimal','showcase','sonora','stride','raivaan','taropood','partov','roshan','chaarchob']} onChange={(next) => design('layout', next as TemplatePackage['design']['layout'])} />
      <Select label="فاصله" value={value.design.density} options={['compact','comfortable','spacious']} onChange={(next) => design('density', next as TemplatePackage['design']['density'])} />
      <Select label="گردی" value={value.design.radius} options={['none','sm','md','lg','xl']} onChange={(next) => design('radius', next as TemplatePackage['design']['radius'])} />
      <Select label="هدر" value={value.design.header} options={['solid','glass']} onChange={(next) => design('header', next as TemplatePackage['design']['header'])} />
      <Select label="کارت" value={value.design.card} options={['bordered','flat','elevated']} onChange={(next) => design('card', next as TemplatePackage['design']['card'])} />
      <Select label="نسبت تصویر" value={value.design.image_ratio} options={['square','portrait','landscape']} onChange={(next) => design('image_ratio', next as TemplatePackage['design']['image_ratio'])} />
      <FormField label="رنگ اصلی"><Input aria-label="رنگ اصلی" type="color" value={value.design.accent_color} onChange={(event) => design('accent_color', event.target.value)} /></FormField>
    </div>
    <div className="space-y-2"><h4 className="text-sm font-medium">بخش‌های صفحه</h4>{[...value.sections].sort((a,b) => a.order - b.order).map((section, index) => <div key={section.id} className="space-y-3 rounded-lg border border-[var(--border-primary)] p-3">
      <div className="flex items-center gap-2"><input type="checkbox" checked={section.enabled} disabled={section.id === 'products'} onChange={(event) => patchSection(section.id, { enabled: event.target.checked })} /><strong className="flex-1 text-sm">{sectionLabel(section.id)}</strong><Button type="button" size="sm" variant="ghost" aria-label="انتقال به بالا" disabled={index === 0} onClick={() => move(index, -1)}><ChevronUp size={14} /></Button><Button type="button" size="sm" variant="ghost" aria-label="انتقال به پایین" disabled={index === value.sections.length - 1} onClick={() => move(index, 1)}><ChevronDown size={14} /></Button>{!['hero','search','products'].includes(section.id) && <Button type="button" size="sm" variant="danger" onClick={() => removeSection(section.id)}>حذف</Button>}</div>
      {['hero','featured','content','banner'].includes(section.id) && <div className="grid gap-2 md:grid-cols-2"><Input placeholder="عنوان" value={section.settings?.title ?? ''} onChange={(event) => patchSection(section.id, { settings: { ...section.settings, title: event.target.value } })} /><Input placeholder="زیرعنوان" value={section.settings?.subtitle ?? ''} onChange={(event) => patchSection(section.id, { settings: { ...section.settings, subtitle: event.target.value } })} />{section.id !== 'featured' && <><Input placeholder="متن دکمه" value={section.settings?.cta_label ?? ''} onChange={(event) => patchSection(section.id, { settings: { ...section.settings, cta_label: event.target.value } })} /><Input dir="ltr" placeholder="/products" value={section.settings?.cta_url ?? ''} onChange={(event) => patchSection(section.id, { settings: { ...section.settings, cta_url: event.target.value } })} /></>}{section.id === 'banner' && <Input dir="ltr" placeholder="https://..." value={section.settings?.image_url ?? ''} onChange={(event) => patchSection(section.id, { settings: { ...section.settings, image_url: event.target.value } })} />}</div>}
    </div>)}</div>
    <div className="flex flex-wrap gap-2"><span className="w-full text-xs font-medium">افزودن بخش</span>{(['featured','content','banner'] as TemplateSection['id'][]).map((id) => <Button key={id} type="button" size="sm" variant="outline" disabled={value.sections.some((section) => section.id === id)} onClick={() => addSection(id)}>+ {sectionLabel(id)}</Button>)}</div>
  </div>;
}

function ModuleBuilder({ value, onChange }: { value: ModulePackage; onChange: (value: ModulePackage) => void }) {
  const changeKind = (kind: ModulePackage['kind']) => onChange({ ...newModule(), key: value.key, version: value.version, kind, name: kind === 'benefits' ? 'مزیت‌های فروشگاه' : kind === 'contact' ? 'دکمه تماس' : 'نوار اعلان', slot: kind === 'contact' ? 'floating' : 'before_catalog', config: kind === 'benefits' ? { items: [{ title: 'ارسال سریع', text: 'ارسال مطمئن سفارش‌ها', icon: 'truck' }] } : kind === 'contact' ? { label: 'تماس با ما', url: 'tel:02100000000', icon: 'phone' } : newModule().config });
  const config = (patch: Record<string, unknown>) => onChange({ ...value, config: { ...value.config, ...patch } });
  return <div className="space-y-4">
    <div className="grid gap-3 md:grid-cols-3"><FormField label="کلید انگلیسی"><Input aria-label="کلید انگلیسی" dir="ltr" value={value.key} onChange={(event) => onChange({ ...value, key: event.target.value.toLowerCase() })} /></FormField><FormField label="نام ماژول"><Input aria-label="نام ماژول" value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} /></FormField><FormField label="نسخه"><Input aria-label="نسخه" type="number" min={1} value={value.version} onChange={(event) => onChange({ ...value, version: Math.max(1, Number(event.target.value) || 1) })} /></FormField></div>
    <FormField label="توضیحات"><Input aria-label="توضیحات" value={value.description} onChange={(event) => onChange({ ...value, description: event.target.value })} /></FormField>
    <div className="grid gap-3 md:grid-cols-2"><Select label="نوع" value={value.kind} options={['announcement','benefits','contact']} onChange={(next) => changeKind(next as ModulePackage['kind'])} /><Select label="محل نمایش" value={value.slot} options={value.kind === 'contact' ? ['floating'] : ['before_catalog','after_catalog']} onChange={(next) => onChange({ ...value, slot: next as ModulePackage['slot'] })} /></div>
    {value.kind === 'announcement' && <div className="grid gap-3 md:grid-cols-2"><FormField label="متن اعلان"><Input aria-label="متن اعلان" value={String(value.config.text ?? '')} onChange={(event) => config({ text: event.target.value })} /></FormField><FormField label="پیوند"><Input aria-label="پیوند" dir="ltr" value={String(value.config.link ?? '')} onChange={(event) => config({ link: event.target.value })} /></FormField><FormField label="رنگ پس‌زمینه"><Input aria-label="رنگ پس‌زمینه" type="color" value={String(value.config.background_color ?? '#111827')} onChange={(event) => config({ background_color: event.target.value })} /></FormField><FormField label="رنگ متن"><Input aria-label="رنگ متن" type="color" value={String(value.config.text_color ?? '#ffffff')} onChange={(event) => config({ text_color: event.target.value })} /></FormField></div>}
    {value.kind === 'contact' && <div className="grid gap-3 md:grid-cols-2"><FormField label="عنوان دکمه"><Input aria-label="عنوان دکمه" value={String(value.config.label ?? '')} onChange={(event) => config({ label: event.target.value })} /></FormField><FormField label="نشانی تماس"><Input aria-label="نشانی تماس" dir="ltr" value={String(value.config.url ?? '')} onChange={(event) => config({ url: event.target.value })} /></FormField><Select label="آیکن" value={String(value.config.icon ?? 'phone')} options={['phone','message']} onChange={(next) => config({ icon: next })} /></div>}
    {value.kind === 'benefits' && <BenefitsEditor value={value} onChange={onChange} />}
  </div>;
}

function BenefitsEditor({ value, onChange }: { value: ModulePackage; onChange: (value: ModulePackage) => void }) {
  const items = Array.isArray(value.config.items) ? value.config.items as Array<{ title: string; text: string; icon: string }> : [];
  const setItems = (next: typeof items) => onChange({ ...value, config: { ...value.config, items: next } });
  return <div className="space-y-2"><h4 className="text-sm font-medium">مزیت‌ها</h4>{items.map((item, index) => <div key={index} className="grid gap-2 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-3"><Input placeholder="عنوان" value={item.title} onChange={(event) => setItems(items.map((current, at) => at === index ? { ...current, title: event.target.value } : current))} /><Input placeholder="توضیح" value={item.text} onChange={(event) => setItems(items.map((current, at) => at === index ? { ...current, text: event.target.value } : current))} /><Select label="آیکن" value={item.icon} options={['truck','shield','headphones','refresh','star']} onChange={(next) => setItems(items.map((current, at) => at === index ? { ...current, icon: next } : current))} /></div>)}<Button type="button" size="sm" variant="outline" disabled={items.length >= 4} onClick={() => setItems([...items, { title: 'مزیت جدید', text: 'توضیح مزیت', icon: 'star' }])}>+ افزودن مزیت</Button></div>;
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return <label className="space-y-1 text-xs"><span>{label}</span><select dir="ltr" value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] px-3 py-2.5 text-sm">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}

function sectionLabel(id: TemplateSection['id']) {
  return { hero: 'بنر اصلی', search: 'جست‌وجو', products: 'محصولات', featured: 'محصولات ویژه', content: 'محتوای متنی', banner: 'بنر تصویری' }[id] ?? id;
}
