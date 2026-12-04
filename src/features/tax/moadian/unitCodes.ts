/** Item-specific official unit code, falling back to the existing company default. */
export function resolveTaxUnitCode(codes: Record<string, string>, itemType: string, itemId: string, unit: string): string {
  return codes[`${itemType}:${itemId}:${unit}`] ?? codes[unit] ?? '';
}
