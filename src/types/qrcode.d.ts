declare module 'qrcode' {
  export function toCanvas(
    canvas: HTMLCanvasElement,
    text: string,
    options?: { width?: number; margin?: number; [k: string]: unknown },
    callback?: (error?: Error | null) => void
  ): void;

  export function toDataURL(
    text: string,
    options?: { width?: number; margin?: number; [k: string]: unknown }
  ): Promise<string>;

  const _default: {
    toCanvas: typeof toCanvas;
    toDataURL: typeof toDataURL;
  };
  export default _default;
}
