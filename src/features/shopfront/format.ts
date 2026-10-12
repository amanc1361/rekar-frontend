/** عدد ریالی با رقم فارسی (سرور و کلاینت) */
export const fa = (v: string | number) => Math.round(Number(v || 0)).toLocaleString('fa-IR');
