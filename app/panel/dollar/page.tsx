import React from 'react';
import DollarSettingsClient from '@/app/components/panel/admins/DollarSettingsClient';

export const metadata = {
  title: 'مدیریت نرخ دلار ',
};

export default function DollarSettingsPage() {
  return (
    <div className="flex h-full flex-col p-6 overflow-y-auto">
      <header className="flex flex-col gap-1 border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          مدیریت نرخ دلار
        </h1>
        <p className="text-gray-500 text-sm">
          تنظیمات مربوط به نرخ دلار و نحوه به‌روزرسانی قیمت‌ها
        </p>
      </header>
      
      <div className="flex-1">
        <DollarSettingsClient />
      </div>
    </div>
  );
}