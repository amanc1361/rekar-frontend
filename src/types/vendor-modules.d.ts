declare module 'xlsx' {
  export interface WorkSheet { [key: string]: unknown; }
  export interface WorkBook {
    SheetNames: string[];
    Sheets: { [name: string]: WorkSheet };
  }
  export function read(data: ArrayBuffer | Uint8Array, opts?: { type?: string; [k: string]: unknown }): WorkBook;
  export const utils: {
    sheet_to_json<T = unknown>(ws: WorkSheet, opts?: { header?: 1 | string[]; raw?: boolean; defval?: unknown; [k: string]: unknown }): T[];
    [k: string]: unknown;
  };
}

declare module 'jsbarcode' {
  interface Options {
    format?: string;
    height?: number;
    width?: number;
    displayValue?: boolean;
    fontSize?: number;
    margin?: number;
    lineColor?: string;
    background?: string;
    [k: string]: unknown;
  }
  function JsBarcode(element: SVGElement | HTMLElement | string, value: string, options?: Options): void;
  export default JsBarcode;
}
