'use client';

import Link from 'next/link';
import { Tag, ToggleLeft } from 'lucide-react';
import { BillingManager } from './BillingManager';
import { GlobalModulesManager } from './GlobalModulesManager';
import type { AdminModule, ModuleFeature, ModulePrice, BillingPeriodItem, VATSettings } from '@/features/platform-admin/types';

type Props = {
  activeTab: 'pricing' | 'availability';
  modules: AdminModule[];
  features: ModuleFeature[];
  priceModules: ModulePrice[];
  periods: BillingPeriodItem[];
  vat: VATSettings;
};

const TABS = [
  { key: 'pricing', label: 'قیمت‌گذاری', icon: Tag, hint: 'قیمت هر ماژول و ضریب دوره‌ها' },
  { key: 'availability', label: 'فعال‌سازی سراسری', icon: ToggleLeft, hint: 'روشن/خاموش برای همه‌ی شرکت‌ها' },
] as const;

/**
 * ModulesWorkspace — دو کار مرتبط زیر یک سقف.
 *
 * قبلاً دو صفحه‌ی جدا بودند («کنترل سراسری» و «قیمت‌گذاری») و کاربر
 * نمی‌دانست برای تغییر یک ماژول کدام را باز کند. حالا یک صفحه با دو
 * تب است: قیمت چقدر است، و آیا اصلاً در دسترس باشد.
 */
export function ModulesWorkspace({ activeTab, modules, features, priceModules, periods, vat }: Props) {
  return (
    <div className="space-y-5">
      <div className="flex gap-1 border-b border-[var(--border-primary)]">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <Link
              key={t.key}
              href={`/platform-admin/modules?tab=${t.key}`}
              scroll={false}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm transition-colors ${
                active
                  ? 'border-[var(--color-brand-600)] text-[var(--color-brand-600)] font-medium'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={15} />
              {t.label}
            </Link>
          );
        })}
      </div>

      <p className="text-xs text-[var(--text-tertiary)]">
        {TABS.find((t) => t.key === activeTab)?.hint}
      </p>

      {activeTab === 'pricing' ? (
        <BillingManager modules={priceModules} periods={periods} vat={vat} />
      ) : (
        <GlobalModulesManager initialModules={modules} initialFeatures={features} />
      )}
    </div>
  );
}
