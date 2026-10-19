import { notFound } from 'next/navigation';
import type { ReturnKind } from './types';

/** بخش مسیر برگشت → نوع (مسیر نامعتبر ← ۴۰۴) */
export function returnKind(segment: string): ReturnKind {
  if (segment === 'purchase-return') return 'purchase';
  if (segment === 'sale-return') return 'sale';
  notFound();
}
