/**
 * پیش‌نمایش محاسبات فاکتور خرید — آینه‌ی قواعد سرور (internal/store/purchase/calc.go).
 * فقط برای نمایش آنی؛ مبالغ ذخیره‌شده را همیشه سرور دوباره محاسبه می‌کند.
 * محاسبه با BigInt روی ریال کامل (بدون اعشار ممیز شناور).
 */
import type { ChargeInput, LineInput } from './types';

const SCALE = 10_000n; // ۴ رقم اعشار برای مقدار و درصد
const PRICE_SCALE = 100_000_000n; // فی در سامانه مالیاتی تا ۸ رقم اعشار دارد

function toScaled(v: string): bigint {
  const s = (v || '0').replace(/,/g, '').trim();
  if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '-' || s === '.') return 0n;
  const neg = s.startsWith('-');
  const [i, f = ''] = s.replace('-', '').split('.');
  const r = BigInt(i || '0') * SCALE + BigInt((f + '0000').slice(0, 4));
  return neg ? -r : r;
}
function toPriceScaled(v: string): bigint {
  const s = (v || '0').replace(/,/g, '').trim();
  if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '-' || s === '.') return 0n;
  const neg = s.startsWith('-');
  const [i, f = ''] = s.replace('-', '').split('.');
  const r = BigInt(i || '0') * PRICE_SCALE + BigInt((f + '00000000').slice(0, 8));
  return neg ? -r : r;
}
/** گرد کردن (نیم به بالا، مانند shopspring Round) */
function roundDiv(n: bigint, d: bigint): bigint {
  const neg = (n < 0n) !== (d < 0n);
  const a = n < 0n ? -n : n, b = d < 0n ? -d : d;
  const q = (a * 2n + b) / (2n * b);
  return neg ? -q : q;
}

export type LinePreview = { gross: bigint; discountAmount: bigint; discountPercent: string; net: bigint; allocated: bigint; vat: bigint };
export type Preview = {
  lines: LinePreview[]; charges: bigint[];
  gross: bigint; discount: bigint; linesNet: bigint; additions: bigint; deductions: bigint; vat: bigint; final: bigint;
};

export function preview(lines: (LineInput & { vat_rate: string })[], charges: ChargeInput[], vatEnabled: boolean, fractionalMoney = false): Preview {
  const amount = (v: string) => fractionalMoney ? toScaled(v) : roundDiv(toScaled(v), SCALE);
  const calcMoney = (n: bigint, d: bigint) => fractionalMoney ? n / d : roundDiv(n, d);
  const out: Preview = { lines: [], charges: [], gross: 0n, discount: 0n, linesNet: 0n, additions: 0n, deductions: 0n, vat: 0n, final: 0n };
  for (const l of lines) {
    const gross = fractionalMoney
      ? calcMoney(toScaled(l.quantity) * toPriceScaled(l.unit_price), PRICE_SCALE)
      : roundDiv(toScaled(l.quantity) * toScaled(l.unit_price), SCALE * SCALE);
    let disc: bigint;
    let pct = '0';
    if (l.discount_mode === 'percent') {
      disc = calcMoney(gross * toScaled(l.discount_percent), 100n * SCALE);
      pct = l.discount_percent || '0';
    } else {
      disc = amount(l.discount_amount);
      pct = gross > 0n ? (Number((disc * 1_000_000n) / gross) / 10_000).toString() : '0';
    }
    const net = gross - disc;
    out.lines.push({ gross, discountAmount: disc, discountPercent: pct, net, allocated: 0n, vat: 0n });
    out.gross += gross; out.discount += disc; out.linesNet += net;
  }
  for (const c of charges) {
    const amt = c.calc_type === 'percentage' ? calcMoney(out.linesNet * toScaled(c.percent), 100n * SCALE) : amount(c.amount);
    out.charges.push(amt);
    if (c.kind === 'addition') out.additions += amt; else out.deductions += amt;
  }
  const netCharge = out.additions - out.deductions;
  if (netCharge !== 0n && out.lines.length) {
    let remaining = netCharge;
    out.lines.forEach((l, i) => {
      const share = i === out.lines.length - 1 ? remaining
        : out.linesNet === 0n ? calcMoney(netCharge, BigInt(out.lines.length)) : calcMoney(netCharge * l.net, out.linesNet);
      l.allocated = share;
      remaining -= share;
    });
  }
  out.lines.forEach((l, i) => {
    if (vatEnabled) l.vat = calcMoney((l.net + l.allocated) * toScaled(lines[i].vat_rate), 100n * SCALE);
    out.vat += l.vat;
  });
  out.final = out.linesNet + out.additions - out.deductions + out.vat;
  return out;
}

export const fmt = (n: bigint, fractionalMoney = false) => {
  if (!fractionalMoney) return Number(n).toLocaleString('fa-IR');
  const magnitude = n < 0n ? -n : n;
  const whole = magnitude / SCALE;
  const fraction = magnitude % SCALE;
  const decimals = fraction.toString().padStart(4, '0').replace(/0+$/, '');
  return `${n < 0n ? '−' : ''}${whole.toLocaleString('fa-IR')}${decimals ? `٫${decimals}` : ''}`;
};
