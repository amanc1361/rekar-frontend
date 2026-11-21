// A missing ToUnicode entry in an Identity-H PDF can surface as the glyph
// index itself. Recover only indices independently identified by the same
// embedded font's Persian shaping tables. Never substitute by appearance.
import fontkit from '@pdf-lib/fontkit';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

const name = PDFName.of;
const maxFontBytes = 16 * 1024 * 1024;
const alphabet = 'اآأإؤئبپتثجچحخدذرزژسشصضطظعغفقکكگلمنوهیيۀةء۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩';
const samples = [
  alphabet,
  ...Array.from(alphabet, (c) => c + ' ' + c + 'ب ب' + c + ' ب' + c + 'ب'),
  'لا بلا لأ بلأ لإ بلإ لآ بلآ',
];

export async function embeddedPersianFonts(data: ArrayBuffer) {
  const pdf = await PDFDocument.load(data, { updateMetadata: false });
  const fonts = new Map<string, PDFRawStream | null>();
  for (const [, obj] of pdf.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFDict) || obj.get(name('Encoding')) !== name('Identity-H')) continue;
    const base = obj.lookupMaybe(name('BaseFont'), PDFName)?.decodeText();
    const child = obj.lookupMaybe(name('DescendantFonts'), PDFArray)?.lookupMaybe(0, PDFDict);
    if (!base || !child || child.get(name('Subtype')) !== name('CIDFontType2')) continue;
    const gidMap = child.get(name('CIDToGIDMap'));
    if (gidMap && gidMap !== name('Identity')) continue;
    const stream = child.lookupMaybe(name('FontDescriptor'), PDFDict)?.lookup(name('FontFile2'));
    if (stream instanceof PDFRawStream)
      fonts.set(base, fonts.has(base) && fonts.get(base) !== stream ? null : stream);
  }
  const cache = new Map<string, Map<number, string>>();
  return (base: string) => {
    if (cache.has(base)) return cache.get(base)!;
    const glyphs = new Map<number, string>();
    const stream = fonts.get(base);
    if (stream) {
      const bytes = decodePDFRawStream(stream).getBytes(maxFontBytes + 1);
      if (bytes.length <= maxFontBytes) {
        const font = fontkit.create(new Uint8Array(bytes));
        for (const sample of samples) {
          for (const glyph of font.layout(sample).glyphs) {
            if (!glyph.id || !glyph.codePoints.length) continue;
            const value = String.fromCodePoint(...glyph.codePoints);
            if (value.trim())
              glyphs.set(glyph.id, glyphs.has(glyph.id) && glyphs.get(glyph.id) !== value ? '' : value);
          }
        }
      }
    }
    cache.set(base, glyphs);
    return glyphs;
  };
}
