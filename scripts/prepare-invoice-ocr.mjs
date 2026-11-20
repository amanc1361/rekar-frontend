import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const destination = 'public/invoice-ocr-v1';
await mkdir(destination, { recursive: true });
const assets = [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  ...['fas', 'eng'].map(lang => `@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`),
];
await Promise.all(assets.map(asset => copyFile(join('node_modules', asset), join(destination, asset.split('/').pop()))));
