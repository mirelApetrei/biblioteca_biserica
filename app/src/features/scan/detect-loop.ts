// Barcode detection: the browser's native BarcodeDetector when present (Android),
// otherwise the zxing WebAssembly ponyfill (iOS), loaded lazily and served from our own site.
import { toIsbn13 } from '@librarie/shared';

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

/** Creates a detector for EAN-13 barcodes (which is what ISBNs are printed as). */
export async function createDetector(): Promise<Detector> {
  const Native = (globalThis as { BarcodeDetector?: new (o: { formats: string[] }) => Detector })
    .BarcodeDetector;
  if (Native) return new Native({ formats: ['ean_13'] });
  const [{ BarcodeDetector, setZXingModuleOverrides }, wasm] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]);
  setZXingModuleOverrides({
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasm.default : prefix + path,
  });
  return new BarcodeDetector({ formats: ['ean_13'] });
}

/** How long a barcode must be out of view before the same one counts again. */
export const REPEAT_GAP_MS = 1500;

/** Filters repeats: holding one book in front of the camera must count it only once. */
export function createRepeatGuard(gapMs = REPEAT_GAP_MS) {
  let last = '';
  let seenAt = Number.NEGATIVE_INFINITY;
  return (isbn: string, now: number): boolean => {
    const fresh = isbn !== last || now - seenAt > gapMs;
    last = isbn;
    seenAt = now;
    return fresh;
  };
}

/** Checks the video ~4 times a second and reports each newly shown ISBN-13. Returns stop(). */
export function startDetectLoop(
  video: HTMLVideoElement,
  detector: Detector,
  onIsbn: (isbn: string) => void,
) {
  let stopped = false;
  const isNew = createRepeatGuard();
  const tick = async () => {
    if (stopped) return;
    try {
      for (const code of await detector.detect(video)) {
        const isbn = toIsbn13(code.rawValue);
        if (isbn && !stopped && isNew(isbn, Date.now())) onIsbn(isbn);
      }
    } catch {
      // A failed frame is not an error; try the next one.
    }
    setTimeout(tick, 250);
  };
  void tick();
  return () => {
    stopped = true;
  };
}
