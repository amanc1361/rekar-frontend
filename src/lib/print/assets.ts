/** Measure after fonts and images settle, including cached and failed images. */
export async function waitForPrintAssets(root: HTMLElement): Promise<void> {
  const doc = root.ownerDocument;
  const waits: Promise<unknown>[] = [];
  if (doc.fonts?.ready) waits.push(doc.fonts.ready.catch(() => {}));
  for (const img of root.querySelectorAll('img')) {
    if (img.complete) continue;
    waits.push(new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timeout);
        img.removeEventListener('load', finish);
        img.removeEventListener('error', finish);
        resolve();
      };
      const timeout = setTimeout(finish, 5000);
      img.addEventListener('load', finish, { once: true });
      img.addEventListener('error', finish, { once: true });
    }));
  }
  await Promise.all(waits);
}
