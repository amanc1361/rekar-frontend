'use client';

import { createContext, useContext, type ReactNode } from 'react';

const CalendarContext = createContext<'jalali' | 'gregorian'>('jalali');

export function CalendarPreference({ format, children }: { format?: string; children: ReactNode }) {
  return <CalendarContext.Provider value={format === 'gregorian' ? format : 'jalali'}>{children}</CalendarContext.Provider>;
}

export function useCalendarFormat() {
  return useContext(CalendarContext);
}
