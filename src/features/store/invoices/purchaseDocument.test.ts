import { expect, it } from 'vitest';
import { numeric, parsePage, type Word } from './purchaseDocument';

const word = (text: string, x: number, y: number): Word => ({ text, x, y, width: 20, height: 10 });
const columns = ['شرح', 'تعداد', 'فی', 'شناسه کالا', 'مبلغ کل'];
const row = (cells: string[], y: number) => cells.map((s, i) => word(s, 600 - i * 100, y));

it('keeps a tax identifier with its physical row and uses labeled numeric columns', () => {
  const { rows } = parsePage(
    [
      ...row(columns, 10),
      ...row(['کاغذ', '۲', '۳۵٬۰۰۰', '۱۲۳۴۵۶۷۸۹۰۱۲۳', '۷۰۰۰۰'], 30),
      ...row(['جوهر', '۱', '۱۲۰۰۰', '', '۱۲۰۰۰'], 50),
      ...row(['جمع کل', '۸۲۰۰۰'], 80),
    ].reverse(),
    2,
  );
  expect(
    rows.map(({ name, quantity, price, taxCode, page, selected }) => [
      name,
      quantity,
      price,
      taxCode,
      page,
      selected,
    ]),
  ).toEqual([
    ['کاغذ', '2', '35000', '1234567890123', 2, true],
    ['جوهر', '1', '12000', '', 2, true],
  ]);
});

it('leaves ambiguous numbers and rows without column labels for manual review', () => {
  expect(numeric('۳۵,۰۰')).toBe('');
  expect(numeric('۲٫۵')).toBe('2.5');
  expect(parsePage(row(['کاغذ', '۲', '۳۰۰', '1234567890123'], 20), 1).rows[0]).toMatchObject({
    selected: false,
    price: '',
    taxCode: '',
  });
});

it('keeps separate amount and discount columns distinct even when their headings form a valid phrase', () => {
  const head = row(['شرح کالا / خدمات', 'تعداد', 'فی', 'مبلغ', 'تخفیف', 'جمع کل'], 10);
  const body = row(['پسته اکبری', '2', '3500', '7000', '100', '6900'], 30);
  expect(parsePage([...head, ...body], 1).rows[0]).toMatchObject({
    name: 'پسته اکبری',
    quantity: '2',
    price: '3500',
    discount: '100',
    selected: true,
  });
});

it('marks divergent OCR readings for review and withholds competing 13-digit codes', () => {
  const data = row(['کاغذ', '1', '3500', '1234567890123', '3500'], 30);
  data[3].secondReading = '1234567890124';
  const parsed = parsePage([...row(columns, 10), ...data], 1).rows[0];
  expect(parsed.taxCode).toBe('');
  expect(parsed.warning).toContain('دو خوانش');
});
