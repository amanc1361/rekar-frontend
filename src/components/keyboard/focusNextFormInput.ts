/** Advance between editable controls, skipping auxiliary buttons and hidden fields. */
export function focusNextFormInput(input: HTMLElement) {
  const form = input.closest('form');
  if (!form) return;
  const fields = Array.from(form.querySelectorAll<HTMLElement>(
    'input:not([type="hidden"]):not([type="file"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
  )).filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);
  const next = fields[fields.indexOf(input) + 1];
  next?.focus();
  if (next instanceof HTMLInputElement && next.type === 'text') next.select();
}
