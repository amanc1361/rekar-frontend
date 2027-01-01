'use client';

import { useEffect } from 'react';
import { isLocallyClaimed } from './localShortcuts';

type ShortcutRule = {
  key: string;
  shortcut: string;
  labels: string[];
  action?: 'create' | 'default';
};

const SHORTCUT_RULES: ShortcutRule[] = [
  { key: 'F1', shortcut: 'F1', labels: ['چاپ', 'پرینت', 'print'] },
  {
    key: 'F2',
    shortcut: 'F2',
    action: 'create',
    labels: [
      '+افزودن ردیف',
      'افزودن ردیف',
      'افزودن',
      'جدید',
      'ثبت',
      'ایجاد',
      'تعریف',
      'ساخت',
      'new',
      'create',
      'add',
    ],
  },
  { key: 'F3', shortcut: 'F3', labels: ['ذخیره'] },
  { key: 'F4', shortcut: 'F4', labels: ['حذف'] },
  { key: 'F5', shortcut: 'F5', labels: ['کپی', 'رونوشت', 'تکثیر', 'duplicate', 'copy'] },
  { key: 'F6', shortcut: 'F6', labels: ['ویرایش', 'edit'] },
  { key: 'Escape', shortcut: 'Esc', labels: ['انصراف', 'خروج', 'بازگشت'] },
];

const CLICKABLE_SELECTOR = [
  'button',
  'a[href]',
  '[role="button"]',
].join(',');

const CONTEXT_SELECTOR = [
  '[role="dialog"]',
  'form',
  'tr',
  'li',
  'section',
  'article',
  '[data-shortcut-scope]',
].join(',');

function getShortcutLabel(element: Element) {
  return [
    element.textContent,
    element.getAttribute('aria-label'),
    element.getAttribute('title'),
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fa-IR');
}

function matchesRule(element: Element, rule: ShortcutRule) {
  const label = getShortcutLabel(element);
  if (!label) return false;

  if (rule.action === 'create') {
    if (element.closest('aside, nav')) return false;

    return (
      /(^|\s|\+)افزودن(\s|$)/u.test(label) ||
      /(^|\s)جدید(\s|$)/u.test(label) ||
      /(^|\s)ثبت(\s|$)/u.test(label) ||
      /(^|\s)ایجاد(\s|$)/u.test(label) ||
      /(^|\s)تعریف(\s|$)/u.test(label) ||
      /(^|\s)ساخت(\s|$)/u.test(label) ||
      /\b(new|create|add)\b/.test(label)
    );
  }

  return rule.labels.some((item) => label.includes(item.toLocaleLowerCase('fa-IR')));
}

function isElementVisible(element: HTMLElement) {
  if (element.hidden || element.getAttribute('aria-hidden') === 'true') return false;

  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return false;

  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function isActionable(element: HTMLElement) {
  if (!isElementVisible(element)) return false;
  if (element.getAttribute('aria-disabled') === 'true') return false;
  if (element instanceof HTMLButtonElement && element.disabled) return false;
  if (element instanceof HTMLInputElement && element.disabled) return false;

  return true;
}

function getCandidates(container: ParentNode, rule: ShortcutRule) {
  return Array.from(container.querySelectorAll<HTMLElement>(CLICKABLE_SELECTOR)).filter(
    (element) => isActionable(element) && matchesRule(element, rule)
  );
}

function findClosestCandidate(target: EventTarget | null, rule: ShortcutRule) {
  if (!(target instanceof HTMLElement)) return null;

  const directMatch = target.closest<HTMLElement>(CLICKABLE_SELECTOR);
  if (directMatch && isActionable(directMatch) && matchesRule(directMatch, rule)) {
    return directMatch;
  }

  let scope = target.closest<HTMLElement>(CONTEXT_SELECTOR);
  while (scope) {
    const [candidate] = getCandidates(scope, rule);
    if (candidate) return candidate;
    scope = scope.parentElement?.closest<HTMLElement>(CONTEXT_SELECTOR) ?? null;
  }

  return null;
}

function findPageCandidate(target: EventTarget | null, rule: ShortcutRule) {
  return findClosestCandidate(target, rule) ?? getCandidates(document, rule)[0] ?? null;
}

export function GlobalButtonShortcuts() {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey) return;
      // کلیدی که فرم/صفحه‌ی فعلی برای خودش ادعا کرده (میان‌بر محلی روی
      // window) نباید اینجا هم عمل کند: این هندلر روی document است و در
      // مسیر حباب قبل از window اجرا می‌شود؛ بدون این چک، F4 در فرم سند و
      // صندوق به‌جای تراز خودکار/مشتری، دکمه‌ی «حذف» را کلیک می‌کرد.
      if (isLocallyClaimed(event.key)) return;
      // Ctrl+S (⌘S) ← همان دکمه‌ی «ذخیره» میان‌بر F3؛ با کلید فیزیکی (چیدمان فارسی هم)؛ ذخیره‌ی صفحه‌ی مرورگر مهار می‌شود
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyS' && !event.shiftKey) {
        if (isLocallyClaimed('Control+S')) return;
        const save = SHORTCUT_RULES.find((item) => item.key === 'F3');
        const candidate = save && findPageCandidate(event.target, save);
        if (candidate) {
          event.preventDefault();
          candidate.setAttribute('aria-keyshortcuts', 'Control+S');
          candidate.click();
        }
        return;
      }
      if (event.metaKey || event.ctrlKey) return;

      const rule = SHORTCUT_RULES.find((item) => item.key === event.key);
      if (!rule) return;
      // Esc وقتی فهرست بازشونده‌ای باز است فقط همان را می‌بندد، نه صفحه را
      if (rule.key === 'Escape' && event.target instanceof Element && event.target.closest('[aria-expanded="true"]')) return;

      const candidate = findPageCandidate(event.target, rule);
      if (!candidate) return;

      event.preventDefault();
      candidate.setAttribute('aria-keyshortcuts', rule.shortcut);
      candidate.click();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return null;
}
